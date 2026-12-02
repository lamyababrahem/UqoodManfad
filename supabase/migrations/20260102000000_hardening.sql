-- عقود منفذ: تحصين الصلاحيات (Hardening)
-- ============================================================================
-- شغّليه مرة واحدة على القاعدة الحية: SQL Editor ثم New query ثم Run.
-- آمن لإعادة التشغيل أكثر من مرة. لا يحذف أي بيانات ولا يغيّر هيكل الجداول.
--
-- ماذا يفعل؟
--  1) يعيد ضبط صلاحيات الجداول إلى الحد الأدنى الذي تحتاجه الواجهة فقط،
--     ويحصر الكتابة بأعمدة محددة (لا يستطيع مستخدم تعديل role أو status أو has_interest).
--  2) يمنع استدعاء دوال داخلية/قديمة من المتصفح، ويمنع الزائر (anon) من استدعاء دوال الصفقات.
--  3) يجعل الإدارة مراقبة فقط في غرف الصفقات (قراءة بلا كتابة).
--  4) يمنع تسابق مشتريَين على نفس العرض بقيد فريد في القاعدة.
--  5) يضيف فهارس للأداء، ويعيد مزامنة علامة has_interest.
-- ============================================================================
begin;

-- ---------- 1) صلاحيات الجداول ----------
revoke all on all tables in schema public from anon, authenticated;

-- قراءة
grant select on public.listings to anon, authenticated;
grant select on public.profiles, public.negotiations, public.messages, public.audit_log,
                public.deals, public.agreements, public.agreement_templates to authenticated;

-- كتابة محصورة بأعمدة محددة (الباقي يُملأ بالقيم الافتراضية أو بدوال الصفقات)
grant insert (category, title, city, ask, details) on public.listings to authenticated;
grant update (title, city, ask, details)           on public.listings to authenticated;
grant update (full_name, phone, city)              on public.profiles to authenticated;
grant insert (negotiation_id, amount, body)        on public.messages to authenticated;

-- ---------- 2) صلاحيات الدوال ----------
-- دوال داخلية أو قديمة: لا تُستدعى من المتصفح إطلاقًا
revoke execute on function public.refresh_interest(uuid)      from public, anon, authenticated;
revoke execute on function public.set_by_staff()              from public, anon, authenticated;
revoke execute on function public.handle_new_user()           from public, anon, authenticated;
revoke execute on function public.moderate_listing(uuid,text) from public, anon, authenticated;

-- دوال تستدعيها الواجهة: للمستخدم المسجّل فقط (فيها فحوصات داخلية إضافية)
revoke execute on function public.register_interest(uuid)             from public, anon;
revoke execute on function public.sign_buyer_agreement(uuid)          from public, anon;
revoke execute on function public.sign_seller_agreement(uuid)         from public, anon;
revoke execute on function public.review_listing(uuid,text,text)      from public, anon;
revoke execute on function public.decide_buyer(uuid,boolean,text)     from public, anon;
revoke execute on function public.publish_listing(uuid)               from public, anon;
revoke execute on function public.resubmit_listing(uuid)              from public, anon;
revoke execute on function public.set_user_role(uuid,text)            from public, anon;
grant  execute on function public.register_interest(uuid)             to authenticated;
grant  execute on function public.sign_buyer_agreement(uuid)          to authenticated;
grant  execute on function public.sign_seller_agreement(uuid)         to authenticated;
grant  execute on function public.review_listing(uuid,text,text)      to authenticated;
grant  execute on function public.decide_buyer(uuid,boolean,text)     to authenticated;
grant  execute on function public.publish_listing(uuid)               to authenticated;
grant  execute on function public.resubmit_listing(uuid)              to authenticated;
grant  execute on function public.set_user_role(uuid,text)            to authenticated;
-- ملاحظة: is_staff و is_party و profile_ok تبقى كما هي لأن سياسات RLS تستدعيها.

-- ---------- 3) الإدارة تراقب الغرفة فقط ----------
drop policy if exists msg_insert on public.messages;
create policy msg_insert on public.messages for insert to authenticated
  with check (sender_id = auth.uid() and public.is_party(negotiation_id));

-- ---------- 4) مشترٍ نشط واحد لكل عرض (يمنع التسابق) ----------
do $$
begin
  create unique index if not exists deals_one_active_per_listing on public.deals(listing_id)
    where status in ('interest','pending_approval','seller_pending','room_open');
exception when unique_violation then
  raise notice 'تعذّر إنشاء القيد: يوجد عرض عليه أكثر من صفقة نشطة. راجعي جدول deals يدويًا.';
end $$;

-- ---------- 5) فهارس الأداء ومزامنة has_interest ----------
create index if not exists listings_status_created_idx on public.listings(status, created_at desc);
create index if not exists listings_owner_idx          on public.listings(owner_id);
create index if not exists deals_buyer_idx             on public.deals(buyer_id);
create index if not exists deals_listing_status_idx    on public.deals(listing_id, status);
create index if not exists messages_negotiation_idx    on public.messages(negotiation_id, created_at);
create index if not exists agreements_deal_idx         on public.agreements(deal_id);

update public.listings l set has_interest = exists(
  select 1 from public.deals d where d.listing_id = l.id
    and d.status in ('interest','pending_approval','seller_pending','room_open'))
where has_interest is distinct from exists(
  select 1 from public.deals d where d.listing_id = l.id
    and d.status in ('interest','pending_approval','seller_pending','room_open'));

commit;

-- ============================================================================
-- تحقق بعد التشغيل (شغّليه وأرسلي لي النتيجة):
-- select grantee, table_name, column_name, privilege_type
--   from information_schema.column_privileges
--  where table_schema='public' and grantee in ('anon','authenticated')
--    and privilege_type in ('INSERT','UPDATE') order by 2,3,4;
-- select kind, version, active from public.agreement_templates;
-- ============================================================================
