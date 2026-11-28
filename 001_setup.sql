-- عقار منفذ: إعداد قاعدة البيانات والأمان
-- شغّليه مرة واحدة من Supabase: SQL Editor ثم New query ثم الصقي الملف ثم Run
create extension if not exists pgcrypto;

create table public.profiles(
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text check (char_length(display_name) <= 60),
  role text not null default 'user' check (role in ('user','moderator','admin')),
  created_at timestamptz not null default now());

create table public.listings(
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  category text not null check (category in ('unit','car','equip','shop')),
  title text not null check (char_length(title) between 3 and 120),
  city text not null check (char_length(city) between 2 and 60),
  ask numeric not null check (ask > 0 and ask < 1e10),
  details jsonb not null check (pg_column_size(details) < 8000),
  status text not null default 'pending' check (status in ('pending','approved','rejected','closed')),
  created_at timestamptz not null default now());
create index on public.listings(status, created_at desc);
create index on public.listings(owner_id);

create table public.negotiations(
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null references public.listings(id) on delete cascade,
  buyer_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  status text not null default 'open' check (status in ('open','agreed','closed')),
  created_at timestamptz not null default now(),
  unique(listing_id, buyer_id));

create table public.messages(
  id uuid primary key default gen_random_uuid(),
  negotiation_id uuid not null references public.negotiations(id) on delete cascade,
  sender_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  amount numeric check (amount is null or (amount > 0 and amount < 1e10)),
  body text check (body is null or char_length(body) <= 1000),
  created_at timestamptz not null default now(),
  check (amount is not null or body is not null));
create index on public.messages(negotiation_id, created_at);

create table public.audit_log(
  id bigint generated always as identity primary key,
  actor uuid, action text not null, entity text, entity_id uuid, detail jsonb,
  at timestamptz not null default now());

-- دوال مساعدة (تُنفَّذ بصلاحيات المالك لتجنب التكرار في السياسات)
create or replace function public.is_staff() returns boolean
language sql stable security definer set search_path = public as $$
  select exists(select 1 from public.profiles where id = auth.uid() and role in ('admin','moderator')) $$;

create or replace function public.is_party(nid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists(select 1 from public.negotiations n join public.listings l on l.id = n.listing_id
    where n.id = nid and (n.buyer_id = auth.uid() or l.owner_id = auth.uid())) $$;

-- إنشاء ملف تعريف تلقائي لكل مستخدم جديد بدور user فقط
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin insert into public.profiles(id) values (new.id); return new; end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- قرار الإدارة على العرض: للإدارة فقط، ويُسجَّل في سجل التدقيق
create or replace function public.moderate_listing(p_id uuid, p_status text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_staff() then raise exception 'not allowed'; end if;
  if p_status not in ('approved','rejected','closed') then raise exception 'bad status'; end if;
  update public.listings set status = p_status where id = p_id;
  insert into public.audit_log(actor, action, entity, entity_id, detail)
  values (auth.uid(), 'moderate', 'listing', p_id, jsonb_build_object('status', p_status));
end $$;
revoke all on function public.moderate_listing(uuid, text) from public, anon;
grant execute on function public.moderate_listing(uuid, text) to authenticated;

-- تفعيل حماية الصفوف على كل الجداول
alter table public.profiles enable row level security;
alter table public.listings enable row level security;
alter table public.negotiations enable row level security;
alter table public.messages enable row level security;
alter table public.audit_log enable row level security;

-- إزالة الصلاحيات الافتراضية ثم منح الأدنى المطلوب فقط
revoke all on public.profiles, public.listings, public.negotiations, public.messages, public.audit_log from anon, authenticated;
grant select on public.listings to anon, authenticated;
grant insert on public.listings to authenticated;
grant update (title, city, ask, details) on public.listings to authenticated;
grant select on public.profiles to authenticated;
grant update (display_name) on public.profiles to authenticated;
grant select, insert on public.negotiations to authenticated;
grant select, insert on public.messages to authenticated;
grant select on public.audit_log to authenticated;

-- السياسات
create policy profile_read on public.profiles for select to authenticated
  using (id = auth.uid() or public.is_staff());
create policy profile_update on public.profiles for update to authenticated
  using (id = auth.uid()) with check (id = auth.uid());

create policy listings_read on public.listings for select
  using (status = 'approved' or owner_id = auth.uid() or public.is_staff());
create policy listings_insert on public.listings for insert to authenticated
  with check (owner_id = auth.uid() and status = 'pending');
create policy listings_update_own on public.listings for update to authenticated
  using (owner_id = auth.uid() and status in ('pending','rejected'))
  with check (owner_id = auth.uid() and status in ('pending','rejected'));

create policy neg_read on public.negotiations for select to authenticated
  using (buyer_id = auth.uid() or exists(select 1 from public.listings l where l.id = listing_id and l.owner_id = auth.uid()));
create policy neg_insert on public.negotiations for insert to authenticated
  with check (buyer_id = auth.uid() and exists(select 1 from public.listings l
    where l.id = listing_id and l.status = 'approved' and l.owner_id <> auth.uid()));

create policy msg_read on public.messages for select to authenticated
  using (public.is_party(negotiation_id));
create policy msg_insert on public.messages for insert to authenticated
  with check (sender_id = auth.uid() and public.is_party(negotiation_id));

create policy audit_read on public.audit_log for select to authenticated
  using (public.is_staff());

-- بعد تسجيل حسابك في الموقع وتأكيد بريدك، شغّلي هذا السطر مرة واحدة (غيّري البريد):
-- update public.profiles set role = 'admin' where id = (select id from auth.users where email = 'YOUR_EMAIL@example.com');
