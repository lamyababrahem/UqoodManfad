-- عقود منفذ: أدوات الإدارة للصفقات (ملاحظات داخلية + تسجيل العمولة)
-- ============================================================================
-- شغّليه مرة واحدة على القاعدة الحية بعد ملف deal_lifecycle. آمن للتكرار.
--
--  1) deal_notes: ملاحظات داخلية على الصفقة. تقرأها وتكتبها الإدارة فقط، ولا تُعدَّل ولا تُحذف.
--  2) deal_finance: السعر النهائي والعمولة. للإدارة فقط (لا يراها البائع ولا المشتري).
--  3) complete_deal: عند «تمّت» يلزم السعر النهائي، وتُحسب العمولة 2.5٪ وتُسجَّل.
-- ============================================================================
begin;

-- ---------- 1) الملاحظات الداخلية ----------
create table if not exists public.deal_notes(
  id uuid primary key default gen_random_uuid(),
  deal_id uuid not null references public.deals(id) on delete cascade,
  author uuid not null default auth.uid() references auth.users(id),
  body text not null check (char_length(body) between 1 and 1000),
  created_at timestamptz not null default now());
create index if not exists deal_notes_deal_idx on public.deal_notes(deal_id, created_at);

-- ---------- 2) المالية ----------
create table if not exists public.deal_finance(
  deal_id uuid primary key references public.deals(id) on delete cascade,
  final_price numeric not null check (final_price > 0 and final_price < 1e10),
  commission_rate numeric not null check (commission_rate >= 0 and commission_rate <= 100),
  commission_amount numeric not null check (commission_amount >= 0),
  recorded_by uuid default auth.uid() references auth.users(id),
  recorded_at timestamptz not null default now());

alter table public.deal_notes enable row level security;
alter table public.deal_finance enable row level security;

revoke all on public.deal_notes, public.deal_finance from anon, authenticated;
grant select on public.deal_notes, public.deal_finance to authenticated;
grant insert (deal_id, body) on public.deal_notes to authenticated;

drop policy if exists notes_read on public.deal_notes;
drop policy if exists notes_insert on public.deal_notes;
drop policy if exists fin_read on public.deal_finance;
create policy notes_read   on public.deal_notes   for select to authenticated using (public.is_staff());
create policy notes_insert on public.deal_notes   for insert to authenticated
  with check (public.is_staff() and author = auth.uid());
create policy fin_read     on public.deal_finance for select to authenticated using (public.is_staff());

-- ---------- 3) إنهاء الصفقة مع تسجيل العمولة ----------
-- p_outcome: 'completed' (يلزم p_final_price، ويُغلق العرض) | 'cancelled' (يرجع العرض متاحًا)
drop function if exists public.complete_deal(uuid, text);
create or replace function public.complete_deal(p_deal uuid, p_outcome text, p_final_price numeric default null)
returns void language plpgsql security definer set search_path = public as $$
declare v_listing uuid; v_rate constant numeric := 2.5;
begin
  if not public.is_staff() then raise exception 'not allowed'; end if;
  if p_outcome not in ('completed','cancelled') then raise exception 'bad outcome'; end if;
  if p_outcome = 'completed' and (p_final_price is null or p_final_price <= 0 or p_final_price >= 1e10) then
    raise exception 'final price required'; end if;
  update public.deals set status = p_outcome where id = p_deal and status = 'in_progress'
  returning listing_id into v_listing;
  if v_listing is null then raise exception 'deal is not in progress'; end if;
  if p_outcome = 'completed' then
    update public.listings set status = 'closed' where id = v_listing;
    insert into public.deal_finance(deal_id, final_price, commission_rate, commission_amount)
    values (p_deal, p_final_price, v_rate, round(p_final_price * v_rate / 100, 2));
  end if;
  perform public.refresh_interest(v_listing);
  insert into public.audit_log(actor, action, entity, entity_id, detail)
  values (auth.uid(), 'deal_' || p_outcome, 'deal', p_deal,
          case when p_outcome = 'completed' then jsonb_build_object('final_price', p_final_price) else '{}'::jsonb end);
end $$;
revoke execute on function public.complete_deal(uuid, text, numeric) from public, anon;
grant  execute on function public.complete_deal(uuid, text, numeric) to authenticated;

commit;
