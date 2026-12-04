-- عقود منفذ: صندوق إشعارات واتساب (Outbox)
-- ============================================================================
-- شغّليه مرة واحدة في SQL Editor. آمن لإعادة التشغيل. لا يحذف بيانات.
-- ما يفعله: عند تغيّر حالة عرض أو صفقة يُسجَّل صف في notification_outbox.
-- الإرسال الفعلي تتولاه دالة Edge Function اسمها send-whatsapp (انظر supabase/functions).
-- فشل تسجيل الإشعار لا يعطّل أي صفقة أبدًا (كل شيء داخل exception).
-- ============================================================================
begin;

create table if not exists public.notification_outbox(
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  to_phone text not null,
  template text not null,
  params jsonb not null default '[]'::jsonb,
  status text not null default 'pending' check (status in ('pending','sent','failed')),
  attempts int not null default 0,
  error text,
  sent_at timestamptz);
create index if not exists notification_outbox_pending_idx on public.notification_outbox(status, created_at);
alter table public.notification_outbox enable row level security;
revoke all on public.notification_outbox from anon, authenticated;

-- تحويل الجوال إلى صيغة دولية بلا + (الافتراضي السعودية)
create or replace function public.norm_phone(p text) returns text
language sql immutable as $$
  select case
    when p is null then null
    when regexp_replace(p,'^\+','') ~ '^00' then substr(regexp_replace(p,'^\+',''),3)
    when regexp_replace(p,'^\+','') ~ '^05[0-9]{8}$' then '966' || substr(regexp_replace(p,'^\+',''),2)
    when regexp_replace(p,'^\+','') ~ '^5[0-9]{8}$' then '966' || regexp_replace(p,'^\+','')
    else regexp_replace(p,'^\+','') end $$;

create or replace function public.queue_wa(p_user uuid, p_template text, p_params jsonb) returns void
language plpgsql security definer set search_path = public as $$
declare v_phone text;
begin
  select public.norm_phone(phone) into v_phone from public.profiles where id = p_user;
  if v_phone is not null then
    insert into public.notification_outbox(to_phone, template, params) values (v_phone, p_template, p_params);
  end if;
exception when others then null;
end $$;

create or replace function public.queue_wa_admins(p_template text, p_params jsonb) returns void
language plpgsql security definer set search_path = public as $$
declare r record;
begin
  for r in select id from public.profiles where role in ('admin','moderator') and phone is not null loop
    perform public.queue_wa(r.id, p_template, p_params);
  end loop;
exception when others then null;
end $$;

-- عرض جديد أو أُعيد إرساله للمراجعة -> الإدارة
create or replace function public.wa_on_listing() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.status = 'pending' and (tg_op = 'INSERT' or old.status is distinct from 'pending') then
    perform public.queue_wa_admins('uqood_admin_new_listing', jsonb_build_array(left(new.title, 60)));
  end if;
  return new;
exception when others then return new;
end $$;

-- تغيّر حالة صفقة
create or replace function public.wa_on_deal() returns trigger
language plpgsql security definer set search_path = public as $$
declare v_owner uuid;
begin
  if tg_op = 'UPDATE' and new.status is not distinct from old.status then return new; end if;
  select owner_id into v_owner from public.listings where id = new.listing_id;
  if new.status = 'pending_approval' then
    perform public.queue_wa_admins('uqood_admin_new_buyer', jsonb_build_array(new.ref_no));
  elsif new.status = 'seller_pending' then
    perform public.queue_wa(new.buyer_id, 'uqood_buyer_approved', jsonb_build_array(new.ref_no));
    perform public.queue_wa(v_owner, 'uqood_seller_sign', jsonb_build_array(new.ref_no));
  elsif new.status = 'rejected' then
    perform public.queue_wa(new.buyer_id, 'uqood_buyer_rejected', jsonb_build_array(new.ref_no));
  elsif new.status = 'expired' then
    perform public.queue_wa(new.buyer_id, 'uqood_deal_expired', jsonb_build_array(new.ref_no));
    if tg_op = 'UPDATE' and old.status = 'seller_pending' then
      perform public.queue_wa(v_owner, 'uqood_deal_expired', jsonb_build_array(new.ref_no));
    end if;
  elsif new.status = 'completed' then
    perform public.queue_wa(new.buyer_id, 'uqood_deal_completed', jsonb_build_array(new.ref_no));
    perform public.queue_wa(v_owner, 'uqood_deal_completed', jsonb_build_array(new.ref_no));
  elsif new.status = 'cancelled' then
    perform public.queue_wa(new.buyer_id, 'uqood_deal_cancelled', jsonb_build_array(new.ref_no));
    perform public.queue_wa(v_owner, 'uqood_deal_cancelled', jsonb_build_array(new.ref_no));
  end if;
  return new;
exception when others then return new;
end $$;

revoke execute on function public.queue_wa(uuid,text,jsonb), public.queue_wa_admins(text,jsonb),
  public.wa_on_listing(), public.wa_on_deal() from public, anon, authenticated;

drop trigger if exists wa_listing_trg on public.listings;
create trigger wa_listing_trg after insert or update of status on public.listings
  for each row execute function public.wa_on_listing();
drop trigger if exists wa_deal_trg on public.deals;
create trigger wa_deal_trg after insert or update of status on public.deals
  for each row execute function public.wa_on_deal();

commit;
