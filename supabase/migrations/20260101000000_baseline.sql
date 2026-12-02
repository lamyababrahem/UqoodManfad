-- عقود منفذ: الأساس (Baseline)
-- ============================================================================
-- هذا الملف إعادة بناء لحالة قاعدة البيانات الحية كما صُدّرت من Supabase.
-- الغرض: أن يمكن بناء مشروع جديد (تطوير/اختبار) من المستودع.
-- لا تشغّليه على القاعدة الحية، فهي تحتوي هذا كله أصلًا.
-- الصلاحيات (grants) غير مذكورة هنا عمدًا، وتُضبط كلها في ملف التحصين التالي.
-- الفهارس غير المرتبطة بقيود لم تُصدَّر، وتُضاف في ملف التحصين.
-- ============================================================================

create extension if not exists pgcrypto;

-- ---------- الجداول ----------
create table public.profiles(
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text check (char_length(display_name) <= 60),
  role text not null default 'user' check (role in ('user','moderator','admin')),
  created_at timestamptz not null default now(),
  email text,
  full_name text check (full_name is null or (char_length(full_name) between 3 and 80)),
  phone text check (phone is null or phone ~ '^\+?[0-9]{8,14}$'),
  city text check (city is null or (char_length(city) between 2 and 60)));

create table public.listings(
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  category text not null check (category in ('unit','car','equip','shop')),
  title text not null check (char_length(title) between 3 and 120),
  city text not null check (char_length(city) between 2 and 60),
  ask numeric not null check (ask > 0 and ask < 1e10),
  details jsonb not null check (pg_column_size(details) < 8000),
  status text not null default 'pending'
    check (status in ('pending','needs_info','ready','approved','rejected','closed')),
  created_at timestamptz not null default now(),
  review_note text check (review_note is null or char_length(review_note) <= 300),
  has_interest boolean not null default false);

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
  by_staff boolean not null default false,
  check (amount is not null or body is not null));

create table public.audit_log(
  id bigint generated always as identity primary key,
  actor uuid, action text not null, entity text, entity_id uuid, detail jsonb,
  at timestamptz not null default now());

create sequence public.deal_seq;

create table public.deals(
  id uuid primary key default gen_random_uuid(),
  ref_no text not null unique default ('AQ-' || nextval('public.deal_seq')::text),
  listing_id uuid not null references public.listings(id) on delete cascade,
  buyer_id uuid not null references auth.users(id) on delete cascade,
  status text not null default 'interest'
    check (status in ('interest','pending_approval','seller_pending','room_open','rejected')),
  review_note text check (review_note is null or char_length(review_note) <= 300),
  room_id uuid references public.negotiations(id),
  created_at timestamptz not null default now(),
  buyer_first text,
  seller_first text,
  unique(listing_id, buyer_id));

create table public.agreement_templates(
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('seller','buyer')),
  version text not null,
  body text not null,
  active boolean not null default false,
  created_at timestamptz not null default now(),
  unique(kind, version));

create table public.agreements(
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('seller','buyer')),
  user_id uuid not null references auth.users(id),
  listing_id uuid references public.listings(id),
  deal_id uuid references public.deals(id),
  version text not null,
  body_snapshot text not null,
  signed_at timestamptz not null default now(),
  signer jsonb);

-- ---------- الدوال ----------
create or replace function public.is_staff() returns boolean
language sql stable security definer set search_path = public as $$
  select exists(select 1 from public.profiles where id = auth.uid() and role in ('admin','moderator')) $$;

create or replace function public.is_party(nid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists(select 1 from public.negotiations n join public.listings l on l.id = n.listing_id
    where n.id = nid and (n.buyer_id = auth.uid() or l.owner_id = auth.uid())) $$;

create or replace function public.profile_ok() returns boolean
language sql stable security definer set search_path = public as $$
  select exists(select 1 from public.profiles where id = auth.uid()
    and full_name is not null and phone is not null and city is not null) $$;

create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin insert into public.profiles(id, email) values (new.id, new.email); return new; end $$;

create or replace function public.set_by_staff() returns trigger
language plpgsql security definer set search_path = public as $$
begin new.by_staff := public.is_staff(); return new; end $$;

create or replace function public.refresh_interest(p_listing uuid) returns void
language sql security definer set search_path = public as $$
  update public.listings set has_interest = exists(select 1 from public.deals
    where listing_id = p_listing and status in ('interest','pending_approval','seller_pending','room_open'))
  where id = p_listing $$;

create or replace function public.set_user_role(p_user uuid, p_role text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not exists(select 1 from public.profiles where id = auth.uid() and role = 'admin') then
    raise exception 'not allowed'; end if;
  if p_role not in ('user','moderator','admin') then raise exception 'bad role'; end if;
  if p_user = auth.uid() and p_role <> 'admin' then raise exception 'cannot demote yourself'; end if;
  update public.profiles set role = p_role where id = p_user;
  insert into public.audit_log(actor, action, entity, entity_id, detail)
  values (auth.uid(), 'set_role', 'profile', p_user, jsonb_build_object('role', p_role));
end $$;

-- مراجعة الإدارة للعرض: اعتماد (ready) / استكمال / رفض / إغلاق
create or replace function public.review_listing(p_id uuid, p_action text, p_note text) returns void
language plpgsql security definer set search_path = public as $$
declare v_status text;
begin
  if not public.is_staff() then raise exception 'not allowed'; end if;
  v_status := case p_action when 'approve' then 'ready' when 'needs_info' then 'needs_info'
                            when 'reject' then 'rejected' when 'close' then 'closed' end;
  if v_status is null then raise exception 'bad action'; end if;
  if p_action = 'approve' and not exists(select 1 from public.listings where id = p_id and status = 'pending') then
    raise exception 'listing is not pending'; end if;
  update public.listings set status = v_status,
    review_note = case when p_action in ('needs_info','reject') then left(p_note, 300) else null end
  where id = p_id;
  insert into public.audit_log(actor, action, entity, entity_id, detail)
  values (auth.uid(), 'review_listing', 'listing', p_id, jsonb_build_object('action', p_action));
end $$;

-- قديمة وغير مستخدمة من الواجهة (حلّ محلّها review_listing)
create or replace function public.moderate_listing(p_id uuid, p_status text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_staff() then raise exception 'not allowed'; end if;
  if p_status not in ('rejected','closed') then raise exception 'bad status'; end if;
  update public.listings set status = p_status where id = p_id;
  insert into public.audit_log(actor, action, entity, entity_id, detail)
  values (auth.uid(), 'moderate', 'listing', p_id, jsonb_build_object('status', p_status));
end $$;

create or replace function public.publish_listing(p_id uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  update public.listings set status = 'approved' where id = p_id and owner_id = auth.uid() and status = 'ready';
  if not found then raise exception 'not allowed'; end if;
  insert into public.audit_log(actor, action, entity, entity_id, detail)
  values (auth.uid(), 'publish_listing', 'listing', p_id, '{}'::jsonb);
end $$;

create or replace function public.resubmit_listing(p_id uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  update public.listings set status = 'pending', review_note = null
  where id = p_id and owner_id = auth.uid() and status = 'needs_info';
  if not found then raise exception 'not allowed'; end if;
end $$;

create or replace function public.register_interest(p_listing uuid) returns uuid
language plpgsql security definer set search_path = public as $$
declare v_owner uuid; v_id uuid; v_buyer text; v_seller text;
begin
  if auth.uid() is null then raise exception 'login required'; end if;
  select owner_id into v_owner from public.listings where id = p_listing and status = 'approved';
  if v_owner is null then raise exception 'listing not available'; end if;
  if v_owner = auth.uid() then raise exception 'own listing'; end if;
  select id into v_id from public.deals where listing_id = p_listing and buyer_id = auth.uid();
  if v_id is not null then return v_id; end if;
  if exists(select 1 from public.deals where listing_id = p_listing
      and status in ('interest','pending_approval','seller_pending','room_open')) then
    raise exception 'listing has active interest'; end if;
  if not public.profile_ok() then raise exception 'profile incomplete'; end if;
  select split_part(trim(full_name), ' ', 1) into v_buyer from public.profiles where id = auth.uid();
  select split_part(trim(full_name), ' ', 1) into v_seller from public.profiles where id = v_owner;
  insert into public.deals(listing_id, buyer_id, buyer_first, seller_first)
  values (p_listing, auth.uid(), v_buyer, v_seller) returning id into v_id;
  perform public.refresh_interest(p_listing);
  return v_id;
end $$;

create or replace function public.sign_buyer_agreement(p_deal uuid) returns void
language plpgsql security definer set search_path = public as $$
declare t record; s jsonb;
begin
  if not exists(select 1 from public.deals where id = p_deal and buyer_id = auth.uid() and status = 'interest') then
    raise exception 'not allowed'; end if;
  if not public.profile_ok() then raise exception 'profile incomplete'; end if;
  select version, body into t from public.agreement_templates where kind = 'buyer' and active order by created_at desc limit 1;
  if not found then raise exception 'no template'; end if;
  select jsonb_build_object('name', full_name, 'phone', phone, 'city', city, 'email', email) into s
  from public.profiles where id = auth.uid();
  insert into public.agreements(kind, user_id, deal_id, version, body_snapshot, signer)
  values ('buyer', auth.uid(), p_deal, t.version, t.body, s);
  update public.deals set status = 'pending_approval' where id = p_deal;
  insert into public.audit_log(actor, action, entity, entity_id, detail)
  values (auth.uid(), 'buyer_signed', 'deal', p_deal, jsonb_build_object('version', t.version));
end $$;

create or replace function public.decide_buyer(p_deal uuid, p_approve boolean, p_note text) returns void
language plpgsql security definer set search_path = public as $$
declare d record;
begin
  if not public.is_staff() then raise exception 'not allowed'; end if;
  select * into d from public.deals where id = p_deal and status = 'pending_approval';
  if not found then raise exception 'deal is not pending'; end if;
  if p_approve then
    update public.deals set status = 'seller_pending', review_note = null where id = p_deal;
  else
    update public.deals set status = 'rejected', review_note = left(p_note, 300) where id = p_deal;
  end if;
  perform public.refresh_interest(d.listing_id);
  insert into public.audit_log(actor, action, entity, entity_id, detail)
  values (auth.uid(), 'decide_buyer', 'deal', p_deal, jsonb_build_object('approve', p_approve));
end $$;

create or replace function public.sign_seller_agreement(p_deal uuid) returns void
language plpgsql security definer set search_path = public as $$
declare t record; s jsonb; d record; v_room uuid;
begin
  select dl.id, dl.listing_id, dl.buyer_id into d from public.deals dl
  join public.listings l on l.id = dl.listing_id
  where dl.id = p_deal and l.owner_id = auth.uid() and dl.status = 'seller_pending';
  if not found then raise exception 'not allowed'; end if;
  if not public.profile_ok() then raise exception 'profile incomplete'; end if;
  select version, body into t from public.agreement_templates where kind = 'seller' and active order by created_at desc limit 1;
  if not found then raise exception 'no template'; end if;
  select jsonb_build_object('name', full_name, 'phone', phone, 'city', city, 'email', email) into s
  from public.profiles where id = auth.uid();
  insert into public.agreements(kind, user_id, listing_id, deal_id, version, body_snapshot, signer)
  values ('seller', auth.uid(), d.listing_id, p_deal, t.version, t.body, s);
  insert into public.negotiations(listing_id, buyer_id) values (d.listing_id, d.buyer_id)
  on conflict (listing_id, buyer_id) do nothing;
  select id into v_room from public.negotiations where listing_id = d.listing_id and buyer_id = d.buyer_id;
  update public.deals set status = 'room_open', room_id = v_room where id = p_deal;
  insert into public.audit_log(actor, action, entity, entity_id, detail)
  values (auth.uid(), 'seller_signed', 'deal', p_deal, jsonb_build_object('version', t.version));
end $$;

-- ---------- المشغّلات ----------
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();
create trigger messages_by_staff before insert on public.messages
  for each row execute function public.set_by_staff();

-- ---------- حماية الصفوف (RLS) ----------
alter table public.profiles enable row level security;
alter table public.listings enable row level security;
alter table public.negotiations enable row level security;
alter table public.messages enable row level security;
alter table public.audit_log enable row level security;
alter table public.deals enable row level security;
alter table public.agreement_templates enable row level security;
alter table public.agreements enable row level security;

create policy profile_read on public.profiles for select to authenticated
  using (id = auth.uid() or public.is_staff());
create policy profile_update on public.profiles for update to authenticated
  using (id = auth.uid()) with check (id = auth.uid());

create policy listings_read on public.listings for select
  using (status = 'approved' or owner_id = auth.uid() or public.is_staff());
create policy listings_insert on public.listings for insert to authenticated
  with check (owner_id = auth.uid() and status = 'pending' and public.profile_ok());
create policy listings_update_own on public.listings for update to authenticated
  using (owner_id = auth.uid() and status in ('pending','needs_info','rejected'))
  with check (owner_id = auth.uid() and status in ('pending','needs_info','rejected'));

create policy neg_read on public.negotiations for select to authenticated
  using (buyer_id = auth.uid() or public.is_staff()
    or exists(select 1 from public.listings l where l.id = listing_id and l.owner_id = auth.uid()));

create policy msg_read on public.messages for select to authenticated
  using (public.is_party(negotiation_id) or public.is_staff());
create policy msg_insert on public.messages for insert to authenticated
  with check (sender_id = auth.uid() and (public.is_party(negotiation_id) or public.is_staff()));

create policy audit_read on public.audit_log for select to authenticated
  using (public.is_staff());

create policy tpl_read on public.agreement_templates for select to authenticated
  using (active or public.is_staff());
create policy deals_read on public.deals for select to authenticated
  using (buyer_id = auth.uid() or public.is_staff()
    or exists(select 1 from public.listings l where l.id = deals.listing_id and l.owner_id = auth.uid()));
create policy agr_read on public.agreements for select to authenticated
  using (user_id = auth.uid() or public.is_staff());

-- ---------- التخزين ----------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
 ('inspections','inspections', false, 3145728, array['image/jpeg','image/png','image/webp']),
 ('photos','photos', true, 3145728, array['image/jpeg','image/png','image/webp'])
on conflict (id) do nothing;

create policy insp_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'inspections' and (storage.foldername(name))[1] = auth.uid()::text);
create policy insp_read on storage.objects for select to authenticated
  using (bucket_id = 'inspections' and ((storage.foldername(name))[1] = auth.uid()::text or public.is_staff()));
create policy insp_delete on storage.objects for delete to authenticated
  using (bucket_id = 'inspections' and (storage.foldername(name))[1] = auth.uid()::text);
create policy photos_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'photos' and (storage.foldername(name))[1] = auth.uid()::text);
create policy photos_delete on storage.objects for delete to authenticated
  using (bucket_id = 'photos' and (storage.foldername(name))[1] = auth.uid()::text);
