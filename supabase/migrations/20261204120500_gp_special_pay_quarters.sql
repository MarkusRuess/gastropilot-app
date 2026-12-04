begin;
create table public.gp_special_pay_quarters (
  business_id uuid not null references public.businesses(id),
  calendar_year integer not null check (calendar_year between 2020 and 2099),
  quarter integer not null check (quarter between 1 and 4),
  cost_cents integer check (cost_cents between 0 and 99999999),
  planned_cents integer check (planned_cents between 0 and 99999999),
  planned_date date,
  actual_cents integer check (actual_cents between 0 and 99999999),
  actual_date date,
  primary key (business_id, calendar_year, quarter),
  check (planned_date is null or (planned_cents is not null and extract(year from planned_date) = calendar_year and extract(quarter from planned_date) = quarter)),
  check ((actual_cents is null and actual_date is null) or (actual_cents is not null and actual_date is not null and extract(year from actual_date) = calendar_year and extract(quarter from actual_date) = quarter))
);
comment on table public.gp_special_pay_quarters is 'Owner-only planning and manual actual totals per business. Never posts to payroll or bank ledgers.';
alter table public.gp_special_pay_quarters enable row level security;
revoke all on table public.gp_special_pay_quarters from public, anon, authenticated;
grant select, insert, update on table public.gp_special_pay_quarters to authenticated;
create policy gp_special_pay_owner_access on public.gp_special_pay_quarters
  for all to authenticated
  using (exists (select 1 from public.business_members m where m.business_id = gp_special_pay_quarters.business_id and m.user_id = (select auth.uid()) and m.role = 'owner'))
  with check (exists (select 1 from public.business_members m where m.business_id = gp_special_pay_quarters.business_id and m.user_id = (select auth.uid()) and m.role = 'owner'));
commit;
