-- عقود منفذ: دورة حياة الصفقة (بدون غرفة صفقة)
-- ============================================================================
-- شغّليه مرة واحدة على القاعدة الحية: SQL Editor ثم New query ثم Run. آمن للتكرار.
--
-- القرارات المعتمدة:
--  1) انتهاء تلقائي بعد 48 ساعة: المشتري الذي لم يوقّع، والبائع الذي لم يوقّع.
--  2) انسحاب المشتري قبل توقيع البائع فقط. بعد توقيع الطرفين لا انسحاب.
--  3) البائع يرفض المشتري بزر واحد بدون سبب.
--  4) حذف غرفة الصفقة. بعد توقيع الطرفين تتولى الإدارة الصفقة (قيد المتابعة).
--  5) الإدارة وحدها تنهي الصفقة: تمّت (يُغلق العرض) أو ملغاة (يرجع العرض متاحًا).
--
-- الحالات الجديدة للصفقة (deals.status):
--   interest · pending_approval · seller_pending · in_progress   (نشطة: تقفل العرض)
--   rejected · seller_declined · withdrawn · expired · completed · cancelled   (منتهية)
-- ملاحظة: room_open القديمة تتحول تلقائيًا إلى in_progress.
-- ============================================================================
begin;

-- ---------- 1) الحالات الجديدة ----------
drop index if exists public.deals_one_active_per_listing;
alter table public.deals drop constraint if exists deals_status_check;
update public.deals set status = 'in_progress' where status = 'room_open';
alter table public.deals add constraint deals_status_check check (status in (
  'interest','pending_approval','seller_pending','in_progress',
  'rejected','seller_declined','withdrawn','expired','completed','cancelled'));

-- وقت آخر تغيير في الحالة (أساس مهلة 48 ساعة)
alter table public.deals add column if not exists status_changed_at timestamptz not null default now();

create or replace function public.touch_deal_status() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.status is distinct from old.status then new.status_changed_at := now(); end if;
  return new;
end $$;
revoke execute on function public.touch_deal_status() from public, anon, authenticated;
drop trigger if exists deals_touch_status on public.deals;
create trigger deals_touch_status before update on public.deals
  for each row execute function public.touch_deal_status();

-- مشترٍ نشط واحد لكل عرض (يمنع التسابق)
do $$
begin
  create unique index if not exists deals_one_active_per_listing on public.deals(listing_id)
    where status in ('interest','pending_approval','seller_pending','in_progress');
exception when unique_violation then
  raise notice 'تعذّر إنشاء القيد: يوجد عرض عليه أكثر من صفقة نشطة. راجعي جدول deals يدويًا.';
end $$;
create index if not exists deals_status_changed_idx on public.deals(status, status_changed_at);

-- ---------- 2) مزامنة علامة «عليه مهتم» ----------
create or replace function public.refresh_interest(p_listing uuid) returns void
language sql security definer set search_path = public as $$
  update public.listings set has_interest = exists(select 1 from public.deals
    where listing_id = p_listing and status in ('interest','pending_approval','seller_pending','in_progress'))
  where id = p_listing $$;
revoke execute on function public.refresh_interest(uuid) from public, anon, authenticated;

-- ---------- 3) انتهاء المهلة (48 ساعة) ----------
-- تُستدعى من الواجهة عند تحميل العروض ومن register_interest. آمنة للتكرار.
create or replace function public.expire_stale_deals() returns integer
language plpgsql security definer set search_path = public as $$
declare r record; n integer := 0;
begin
  for r in
    update public.deals set status = 'expired'
    where status in ('interest','seller_pending') and status_changed_at < now() - interval '48 hours'
    returning id, listing_id, status
  loop
    n := n + 1;
    perform public.refresh_interest(r.listing_id);
    insert into public.audit_log(actor, action, entity, entity_id, detail)
    values (null, 'deal_expired', 'deal', r.id, '{}'::jsonb);
  end loop;
  return n;
end $$;
revoke execute on function public.expire_stale_deals() from public;
grant  execute on function public.expire_stale_deals() to anon, authenticated;

-- ---------- 4) تسجيل الاهتمام (مع إعادة المحاولة بعد الانسحاب/الانتهاء) ----------
create or replace function public.register_interest(p_listing uuid) returns uuid
language plpgsql security definer set search_path = public as $$
declare v_owner uuid; v_id uuid; v_st text; v_buyer text; v_seller text;
begin
  if auth.uid() is null then raise exception 'login required'; end if;
  perform public.expire_stale_deals();
  select owner_id into v_owner from public.listings where id = p_listing and status = 'approved';
  if v_owner is null then raise exception 'listing not available'; end if;
  if v_owner = auth.uid() then raise exception 'own listing'; end if;
  select id, status into v_id, v_st from public.deals where listing_id = p_listing and buyer_id = auth.uid();
  if v_id is not null and v_st not in ('withdrawn','expired') then return v_id; end if;
  if exists(select 1 from public.deals where listing_id = p_listing
      and status in ('interest','pending_approval','seller_pending','in_progress')) then
    raise exception 'listing has active interest'; end if;
  if not public.profile_ok() then raise exception 'profile incomplete'; end if;
  select split_part(trim(full_name), ' ', 1) into v_buyer from public.profiles where id = auth.uid();
  select split_part(trim(full_name), ' ', 1) into v_seller from public.profiles where id = v_owner;
  if v_id is not null then
    update public.deals set status = 'interest', review_note = null, buyer_first = v_buyer, seller_first = v_seller
    where id = v_id;
  else
    insert into public.deals(listing_id, buyer_id, buyer_first, seller_first)
    values (p_listing, auth.uid(), v_buyer, v_seller) returning id into v_id;
  end if;
  perform public.refresh_interest(p_listing);
  return v_id;
end $$;

-- ---------- 5) انسحاب المشتري (قبل توقيع البائع فقط) ----------
create or replace function public.withdraw_interest(p_deal uuid) returns void
language plpgsql security definer set search_path = public as $$
declare v_listing uuid;
begin
  update public.deals set status = 'withdrawn'
  where id = p_deal and buyer_id = auth.uid() and status in ('interest','pending_approval','seller_pending')
  returning listing_id into v_listing;
  if v_listing is null then raise exception 'not allowed'; end if;
  perform public.refresh_interest(v_listing);
  insert into public.audit_log(actor, action, entity, entity_id, detail)
  values (auth.uid(), 'buyer_withdrew', 'deal', p_deal, '{}'::jsonb);
end $$;
revoke execute on function public.withdraw_interest(uuid) from public, anon;
grant  execute on function public.withdraw_interest(uuid) to authenticated;

-- ---------- 6) رفض البائع للمشتري (بدون سبب) ----------
create or replace function public.decline_buyer(p_deal uuid) returns void
language plpgsql security definer set search_path = public as $$
declare v_listing uuid;
begin
  update public.deals d set status = 'seller_declined'
  from public.listings l
  where d.id = p_deal and l.id = d.listing_id and l.owner_id = auth.uid() and d.status = 'seller_pending'
  returning d.listing_id into v_listing;
  if v_listing is null then raise exception 'not allowed'; end if;
  perform public.refresh_interest(v_listing);
  insert into public.audit_log(actor, action, entity, entity_id, detail)
  values (auth.uid(), 'seller_declined', 'deal', p_deal, '{}'::jsonb);
end $$;
revoke execute on function public.decline_buyer(uuid) from public, anon;
grant  execute on function public.decline_buyer(uuid) to authenticated;

-- ---------- 7) توقيع البائع: بلا غرفة، الصفقة تصبح «قيد المتابعة» ----------
create or replace function public.sign_seller_agreement(p_deal uuid) returns void
language plpgsql security definer set search_path = public as $$
declare t record; s jsonb; d record;
begin
  select dl.id, dl.listing_id into d from public.deals dl
  join public.listings l on l.id = dl.listing_id
  where dl.id = p_deal and l.owner_id = auth.uid() and dl.status = 'seller_pending' and l.status = 'approved';
  if not found then raise exception 'not allowed'; end if;
  if not public.profile_ok() then raise exception 'profile incomplete'; end if;
  select version, body into t from public.agreement_templates where kind = 'seller' and active order by created_at desc limit 1;
  if not found then raise exception 'no template'; end if;
  select jsonb_build_object('name', full_name, 'phone', phone, 'city', city, 'email', email) into s
  from public.profiles where id = auth.uid();
  insert into public.agreements(kind, user_id, listing_id, deal_id, version, body_snapshot, signer)
  values ('seller', auth.uid(), d.listing_id, p_deal, t.version, t.body, s);
  update public.deals set status = 'in_progress' where id = p_deal;
  insert into public.audit_log(actor, action, entity, entity_id, detail)
  values (auth.uid(), 'seller_signed', 'deal', p_deal, jsonb_build_object('version', t.version));
end $$;

-- ---------- 8) إنهاء الصفقة (الإدارة فقط) ----------
-- p_outcome: 'completed' => يُغلق العرض | 'cancelled' => يرجع العرض متاحًا
create or replace function public.complete_deal(p_deal uuid, p_outcome text) returns void
language plpgsql security definer set search_path = public as $$
declare v_listing uuid;
begin
  if not public.is_staff() then raise exception 'not allowed'; end if;
  if p_outcome not in ('completed','cancelled') then raise exception 'bad outcome'; end if;
  update public.deals set status = p_outcome where id = p_deal and status = 'in_progress'
  returning listing_id into v_listing;
  if v_listing is null then raise exception 'deal is not in progress'; end if;
  if p_outcome = 'completed' then
    update public.listings set status = 'closed' where id = v_listing;
  end if;
  perform public.refresh_interest(v_listing);
  insert into public.audit_log(actor, action, entity, entity_id, detail)
  values (auth.uid(), 'deal_' || p_outcome, 'deal', p_deal, '{}'::jsonb);
end $$;
revoke execute on function public.complete_deal(uuid,text) from public, anon;
grant  execute on function public.complete_deal(uuid,text) to authenticated;

-- ---------- 9) إغلاق بوابة غرفة الصفقة ----------
-- الجدولان messages و negotiations يبقيان (فيهما بيانات قديمة) لكن لا وصول لهما من المتصفح.
-- يمكن حذفهما لاحقًا بعد التأكد.
revoke all on public.messages, public.negotiations from anon, authenticated;

-- ---------- 10) مزامنة نهائية ----------
update public.listings l set has_interest = exists(
  select 1 from public.deals d where d.listing_id = l.id
    and d.status in ('interest','pending_approval','seller_pending','in_progress'))
where has_interest is distinct from exists(
  select 1 from public.deals d where d.listing_id = l.id
    and d.status in ('interest','pending_approval','seller_pending','in_progress'));

commit;
