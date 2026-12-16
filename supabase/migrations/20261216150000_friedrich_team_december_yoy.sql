-- Only a rounded change and the common cutoff may leave the team RPC.
create or replace function friedrich_team_private.december_yoy(p_local_day date)
returns jsonb language sql stable set search_path='' as $$
  with daily as (
    select closing_date, sum(cash_amount + card_amount) as paid
    from public.bonit_daily_closings
    where business_id='6a5484d1-daf6-4263-897d-24cdf536aa29'::uuid
      and closing_date between date '2026-12-01' and least(p_local_day,date '2026-12-31')
    group by closing_date
    having count(*)=1 and bool_and(cash_amount is not null and card_amount is not null
      and cash_amount>=0 and cash_amount<'Infinity'::numeric
      and card_amount>=0 and card_amount<'Infinity'::numeric)
  ), cutoff as (
    select coalesce(min(date '2026-12-01'+d) filter(where paid is null)-1,p_local_day) as through_day
    from generate_series(0,p_local_day-date '2026-12-01') as days(d)
    left join daily on closing_date=date '2026-12-01'+d
    where p_local_day between date '2026-12-01' and date '2026-12-31'
  ), baseline as (
    select count(*) as n, sum(cash_amount+card_amount)
      filter(where sales_date<=(c.through_day-interval '1 year')::date) as prior
    from public.handcash_daily_sales h cross join cutoff c
    where business_id='6a5484d1-daf6-4263-897d-24cdf536aa29'::uuid
      and sales_date between date '2025-12-01' and date '2025-12-31'
      and p_local_day between date '2026-12-01' and date '2026-12-31'
  )
  select case when b.n=28 and b.prior>0 and c.through_day>=date '2026-12-01'
    then jsonb_build_object('through',c.through_day,'change_percent',
      round(100*((select sum(paid) from daily where closing_date<=c.through_day)/b.prior-1),1))
    else null end
  from cutoff c cross join baseline b
$$;
revoke all on function friedrich_team_private.december_yoy(date) from public,anon,authenticated;

-- Only the two authorized BONit KPIs and product names are shared with Friedrich staff.
-- No client-selected tenant, interval, IDs, total revenue, costs, unit prices or quantities.
create or replace function public.friedrich_team_sales_overview(p_token text default null)
returns jsonb language plpgsql stable security definer set search_path='' as $$
declare
  tenant constant uuid := '6a5484d1-daf6-4263-897d-24cdf536aa29';
  local_day date := (now() at time zone 'Europe/Vienna')::date;
  -- Initialize with the approved 11 December list, then roll on Mondays.
  article_through date := least(local_day,greatest(date '2026-12-11',
    date_trunc('week',local_day::timestamp)::date - 1));
  result jsonb;
begin
  if p_token is null then
    if friedrich_team_private.is_owner() is not true then raise insufficient_privilege; end if;
  elsif friedrich_team_private.auth_device(p_token) is null then
    raise insufficient_privilege;
  end if;

  with closings as materialized (
    select closing_date, max(gross_amount) as gross, max(receipt_count) as receipts
    from public.bonit_daily_closings
    where business_id=tenant
      and closing_date between (date_trunc('month',local_day::timestamp)-interval '2 months')::date and local_day
    group by closing_date having count(*)=1
  ), valid_receipts as (
    select * from closings
    where gross>=0 and gross<'Infinity'::numeric and receipts>0
  ), latest_receipts as (
    select max(closing_date) as through_day from valid_receipts
  ), metrics as (
    select l.through_day, round(avg(v.receipts)) as receipt_average_per_day,
      round(sum(round(v.gross,2))/nullif(sum(v.receipts),0),2) as average_receipt
    from latest_receipts l left join valid_receipts v
      on v.closing_date>=date_trunc('month',l.through_day::timestamp)::date
      and v.closing_date<=l.through_day
    group by l.through_day
  ), rows_by_day as materialized (
    select a.closing_date, btrim(coalesce(a.article_number,'')) as article_number,
      btrim(regexp_replace(coalesce(a.article_name,''),'[[:space:]]+',' ','g')) as label,
      a.quantity, a.gross_amount
    from public.bonit_article_sales a
    where a.business_id=tenant and a.closing_date between
      (date_trunc('month',article_through::timestamp)-interval '1 month')::date and article_through
  ), reconciled as (
    select a.closing_date from rows_by_day a join closings c using (closing_date)
    group by a.closing_date,c.gross
    having c.gross>=0 and c.gross<'Infinity'::numeric
      and bool_and(a.quantity is not null and a.quantity>'-Infinity'::numeric and a.quantity<'Infinity'::numeric
        and a.gross_amount is not null and a.gross_amount>'-Infinity'::numeric and a.gross_amount<'Infinity'::numeric)
      and abs(sum(a.gross_amount)-c.gross)<=0.03
  ), article_month as (
    select date_trunc('month',max(closing_date)::timestamp)::date as first_day from reconciled
  ), candidates as (
    select a.closing_date, a.gross_amount, a.quantity,
      coalesce(nullif(a.article_number,''),lower(a.label)) as product_key,
      case when a.label ~* '(gisp(er)?g|gisprg)' and a.label ~* 'chard'
        then case when a.label ~ '1[[:space:]]*/[[:space:]]*8' then '1/8 Gisperg Chardonnay'
          when a.label ~ '0[,.]75' then 'Gisperg Chardonnay 0,75 l' else 'Gisperg Chardonnay' end
        else btrim(regexp_replace(a.label,'[[:space:]]*1[[:space:]]*St(ü|u)ck[[:space:]]*$','','i')) end as display_name
    from rows_by_day a join reconciled r using (closing_date) cross join article_month m
    where a.closing_date>=m.first_day and a.article_number not ilike 'ABGLEICH%'
      and length(a.label) between 2 and 120
      and a.label !~* '(weihnacht|silvester|neujahr|glücksfisch|nougatkeks|osterhase|osterei|trinkgeld|gutschein|abgleich|divers|unbenannt|rabatt|^storno|^pfand)'
      and position('€' in a.label)=0
  ), ranked_products as (
    select product_key,
      (array_agg(display_name order by closing_date desc, display_name) filter(where length(display_name)>1))[1] as display_name,
      sum(gross_amount) as gross
    from candidates group by product_key having sum(gross_amount)>0 and sum(quantity)>0
  ), unique_names as (
    select min(display_name) as display_name,sum(gross) as gross from ranked_products
    where display_name is not null group by lower(display_name)
    order by sum(gross) desc, lower(display_name) limit 30
  )
  select jsonb_build_object(
    'receipt_average_per_day',m.receipt_average_per_day,
    'average_receipt',m.average_receipt,
    'sales_through',m.through_day,
    'december_yoy',friedrich_team_private.december_yoy(local_day),
    'articles',coalesce((select jsonb_agg(display_name order by gross desc,lower(display_name)) from unique_names),'[]'::jsonb)
  ) into result from metrics m;
  return result;
end $$;

revoke all on function public.friedrich_team_sales_overview(text) from public,anon,authenticated;
grant execute on function public.friedrich_team_sales_overview(text) to anon,authenticated;
