-- عقود منفذ: تحديث قاعدة البيانات (لوحة الإدارة + صور الفحص)
-- شغّليه بعد supabase_setup.sql، من SQL Editor ثم New query ثم Run. يمكن تشغيله أكثر من مرة.

-- 1) بريد المستخدم في ملف التعريف (يراه صاحبه والإدارة فقط)
alter table public.profiles add column if not exists email text;
update public.profiles p set email = u.email from auth.users u where u.id = p.id and p.email is null;

create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin insert into public.profiles(id, email) values (new.id, new.email); return new; end $$;

-- 2) تغيير دور مستخدم: للأدمن فقط، ويُسجَّل في سجل التدقيق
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
revoke all on function public.set_user_role(uuid, text) from public, anon;
grant execute on function public.set_user_role(uuid, text) to authenticated;

-- 3) مخزن صور الفحص: خاص، صور فقط، حتى 3 ميجا للصورة
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('inspections', 'inspections', false, 3145728, array['image/jpeg','image/png','image/webp'])
on conflict (id) do update set public = false, file_size_limit = 3145728,
  allowed_mime_types = array['image/jpeg','image/png','image/webp'];

drop policy if exists insp_insert on storage.objects;
drop policy if exists insp_read on storage.objects;
drop policy if exists insp_delete on storage.objects;
create policy insp_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'inspections' and (storage.foldername(name))[1] = auth.uid()::text);
create policy insp_read on storage.objects for select to authenticated
  using (bucket_id = 'inspections');
create policy insp_delete on storage.objects for delete to authenticated
  using (bucket_id = 'inspections' and (storage.foldername(name))[1] = auth.uid()::text);
