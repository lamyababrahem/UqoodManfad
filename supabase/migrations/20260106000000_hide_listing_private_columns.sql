-- عقود منفذ: إخفاء owner_id و review_note عن الزوار (anon)
-- شغّليه مرة واحدة في SQL Editor. آمن لإعادة التشغيل. لا يحذف بيانات.
-- الزائر غير المسجّل يقرأ أعمدة العرض العامة فقط.
-- المستخدم المسجّل والإدارة يبقون كما هم (صاحب العرض يحتاج review_note، والإدارة تحتاج owner_id).
begin;
revoke select on public.listings from anon;
grant select (id, category, title, city, ask, details, status, created_at, has_interest)
  on public.listings to anon;
commit;
