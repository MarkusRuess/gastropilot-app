-- Team shares only the current-month percentage, never the gross or target amount.
-- Same source selection as the Friedrich business overview; no input month or tenant.
create function public.friedrich_team_goal_progress(p_token text default null)
returns jsonb language plpgsql stable security definer set search_path='' as $$
declare
  tenant constant uuid := '6a5484d1-daf6-4263-897d-24cdf536aa29';
  month_start date := date_trunc('month',now() at time zone 'Europe/Vienna')::date;
  month_end date := (month_start + interval '1 month')::date;
  as_of date := (now() at time zone 'Europe/Vienna')::date;
  result numeric;
begin
  if p_token is null then
    if friedrich_team_private.is_owner() is not true then raise insufficient_privilege; end if;
  elsif friedrich_team_private.auth_device(p_token) is null then
    raise insufficient_privilege;
  end if;
  with doc as (
    select distinct on (document_date) document_date,
      case when (extracted_data->>'gross_total') ~ '^-?[0-9]{1,14}(\.[0-9]{1,10})?$'
        then (extracted_data->>'gross_total')::numeric end as gross
    from public.documents
    where business_id=tenant and document_type='cash_report' and status in ('reviewed','auto_imported')
      and document_date>=month_start and document_date<=as_of
    order by document_date,created_at desc,id desc
  ), pos as (
    select closing_date, case when count(*)=1 then max(gross_amount) end as gross
    from public.bonit_daily_closings
    where business_id=tenant and closing_date>=month_start and closing_date<=as_of group by closing_date
  ), totals as (
    select case when count(*)=count(coalesce(pos.gross,doc.gross)) then sum(coalesce(pos.gross,doc.gross)) end as gross
    from pos full join doc on doc.document_date=pos.closing_date
  ), invoices as (
    select case when count(*)=count(gross_total) then sum(gross_total) end as gross,count(*) as n
    from public.sales_invoices
    where business_id=tenant and service_date>=month_start and service_date<=as_of
  ), goal as (
    select max(target_monthly_gross) as gross
    from public.gp_revenue_targets where business_id=tenant
    having count(*)=1 and max(target_monthly_gross)>0
  )
  select case when (totals.gross is not null or invoices.n>0)
      and (invoices.n=0 or invoices.gross is not null)
    then greatest(0,round(100*(coalesce(totals.gross,0)+coalesce(invoices.gross,0))/goal.gross,1))
    end into result from totals cross join invoices cross join goal;
  return jsonb_build_object('percent',result,'days_left',(month_end-1)-as_of,'day',as_of);
end $$;

revoke all on function public.friedrich_team_goal_progress(text) from public,anon,authenticated;
grant execute on function public.friedrich_team_goal_progress(text) to anon,authenticated;
