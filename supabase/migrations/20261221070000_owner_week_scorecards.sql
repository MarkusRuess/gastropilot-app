begin;

create schema if not exists gastropilot_scorecard_private;
revoke all on schema gastropilot_scorecard_private from public, anon, authenticated;
grant usage on schema gastropilot_scorecard_private to authenticated;

-- Read-only weekly cohort from Judith AI. Keep archived records in historical
-- counts; archive is reversible and does not erase the order's outcome.
create or replace function gastropilot_scorecard_private.judith_week_scorecard(p_start date)
returns table (inquiries bigint, confirmed bigint)
language plpgsql stable security definer set search_path = ''
as $function$
declare
  v_user uuid := auth.uid();
  v_start timestamptz;
  v_end timestamptz;
begin
  if v_user is null or not exists (
    select 1
    from public.business_members as m
    join public.judith_ai_access as a on a.user_id = m.user_id
    where m.user_id = v_user
      and m.business_id = '87889eaf-f865-4e3a-8f9a-cd01db483e0e'::uuid
      and m.role = 'owner' and a.active is true and a.role = 'owner'
  ) then
    raise exception 'Chef-Zugriff erforderlich' using errcode = '42501';
  end if;
  if p_start is null or not pg_catalog.isfinite(p_start)
    or p_start < date '2000-01-01' or p_start >= date '2100-01-01'
    or extract(isodow from p_start) <> 1 then
    raise exception 'Ungültige Kalenderwoche' using errcode = '22023';
  end if;
  v_start := p_start::timestamp at time zone 'Europe/Vienna';
  v_end := (p_start + 7)::timestamp at time zone 'Europe/Vienna';
  return query
    select pg_catalog.count(*), pg_catalog.count(*) filter (where i.status in ('confirmed', 'picked_up'))
    from public.judith_ai_inquiries as i
    where i.created_at >= v_start and i.created_at < v_end;
end;
$function$;
revoke all on function gastropilot_scorecard_private.judith_week_scorecard(date) from public, anon, authenticated;
grant execute on function gastropilot_scorecard_private.judith_week_scorecard(date) to authenticated;

-- Only the invoker wrapper is exposed to PostgREST. Its private implementation
-- performs the owner checks before it reads the Judith AI table.
create or replace function public.judith_week_scorecard(p_start date)
returns table (inquiries bigint, confirmed bigint)
language sql stable security invoker set search_path = ''
as $wrapper$
  select * from gastropilot_scorecard_private.judith_week_scorecard(p_start);
$wrapper$;
revoke all on function public.judith_week_scorecard(date) from public, anon, authenticated;
grant execute on function public.judith_week_scorecard(date) to authenticated;

-- Preserve existing BONit access rules: this new aggregate is owner-only and
-- adds no table grants. Only valid Z closures enter the weighted average.
create or replace function public.friedrich_week_scorecard(p_start date, p_end date)
returns table (
  gross_revenue numeric,
  receipt_count bigint,
  average_receipt numeric,
  recorded_days integer,
  closing_count integer,
  incomplete_amount_count integer,
  incomplete_receipt_count integer
)
language plpgsql stable security invoker set search_path = ''
as $function$
declare
  v_friedrich constant uuid := '6a5484d1-daf6-4263-897d-24cdf536aa29';
  v_user uuid := auth.uid();
begin
  if v_user is null or not exists (
    select 1 from public.business_members as m
    where m.user_id = v_user and m.business_id = v_friedrich and m.role = 'owner'
  ) then
    raise exception 'Chef-Zugriff erforderlich' using errcode = '42501';
  end if;
  if p_start is null or p_end is null or not pg_catalog.isfinite(p_start) or not pg_catalog.isfinite(p_end)
    or p_start < date '2000-01-01' or p_end >= date '2100-01-01'
    or extract(isodow from p_start) <> 1 or p_end - p_start <> 7 then
    raise exception 'Ungültige Kalenderwoche' using errcode = '22023';
  end if;
  return query
    with valid_z as (
      select distinct on (b.closing_date, b.z_number)
        b.closing_date,
        case when b.gross_amount::text not in ('NaN', 'Infinity', '-Infinity') then b.gross_amount end as gross_amount,
        case when b.receipt_count >= 0 then b.receipt_count end as receipt_count
      from public.bonit_daily_closings as b
      where b.business_id = v_friedrich and b.closing_date >= p_start and b.closing_date < p_end
        and b.z_number ~ '^[0-9]{3,8}$'
      order by b.closing_date, b.z_number, b.id
    ), totals as (
      select count(*) as n, count(distinct z.closing_date) as days,
        count(z.gross_amount) as ga, count(z.receipt_count) as rc,
        sum(z.gross_amount) as gross_total, sum(z.receipt_count) as receipt_total
      from valid_z as z
    )
    select case when t.n > 0 and t.n = t.ga then t.gross_total end,
      case when t.n > 0 and t.n = t.rc then t.receipt_total end,
      case when t.n = t.ga and t.n = t.rc and t.receipt_total > 0
        then round(t.gross_total / t.receipt_total, 2) end,
      t.days::integer, t.n::integer, (t.n - t.ga)::integer, (t.n - t.rc)::integer
    from totals as t;
end;
$function$;
revoke all on function public.friedrich_week_scorecard(date,date) from public, anon, authenticated;
grant execute on function public.friedrich_week_scorecard(date,date) to authenticated;

commit;
