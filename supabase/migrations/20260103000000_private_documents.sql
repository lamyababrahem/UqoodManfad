-- عقود منفذ: صور التوثيق وجدول الأقساط تُقرأ من الإدارة فقط
-- ============================================================================
-- شغّليه مرة واحدة على القاعدة الحية: SQL Editor ثم New query ثم Run. آمن للتكرار.
-- قبله: كان صاحب العرض يقرأ ملفاته من مخزن inspections. الآن الإدارة فقط.
-- صاحب العرض يقدر يرفع ويحذف ملفاته كما قبل، لكنه لا يقدر يعرضها.
-- ============================================================================
drop policy if exists insp_read on storage.objects;
create policy insp_read on storage.objects for select to authenticated
  using (bucket_id = 'inspections' and public.is_staff());
