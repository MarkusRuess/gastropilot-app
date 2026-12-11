-- A read-only seven-item planning hint for staff; overrides belong only to Friedrich's owners.
-- This deliberately does not access Woo/booking records or change order status.
create table friedrich_team_private.prep_overrides (
  plan_day date primary key,
  quantities jsonb not null check (jsonb_typeof(quantities)='object' and octet_length(quantities::text)<=256),
  updated_at timestamptz not null default now()
);
alter table friedrich_team_private.prep_overrides enable row level security;
revoke all on friedrich_team_private.prep_overrides from public,anon,authenticated;

create function public.friedrich_team_prep_overview(p_token text default null)
returns jsonb language plpgsql stable security definer set search_path='' as $$
declare
  tenant constant uuid := '6a5484d1-daf6-4263-897d-24cdf536aa29';
  local_day date := (now() at time zone 'Europe/Vienna')::date;
  next_day date := local_day+1;
  owner_view boolean := p_token is null;
  response jsonb;
  manual jsonb;
begin
  if owner_view then
    if friedrich_team_private.is_owner() is not true then raise insufficient_privilege; end if;
  elsif friedrich_team_private.auth_device(p_token) is null then raise insufficient_privilege;
  end if;
  select quantities into manual from friedrich_team_private.prep_overrides where plan_day=next_day;
  manual:=coalesce(manual,'{}'::jsonb);
  with closings as materialized (
    select closing_date,max(gross_amount) as gross
    from public.bonit_daily_closings
    where business_id=tenant and closing_date between local_day-62 and local_day
      and extract(isodow from closing_date)=extract(isodow from next_day)
    group by closing_date having count(*)=1 and max(gross_amount)>0 and max(gross_amount)<'Infinity'::numeric
  ), daily as (
    select c.closing_date,
      case when c.closing_date>=local_day-28 then 2 else 1 end as weight,
      coalesce(sum(a.quantity) filter(where btrim(a.article_number) in ('204','205','206','207','212','287')),0)
        +10*coalesce(sum(a.quantity) filter(where btrim(a.article_number)='275'),0) as rolls,
      coalesce(sum(a.quantity) filter(where btrim(a.article_number) in ('215','279','292','293','294','316','318')),0) as baguettes,
      coalesce(sum(a.quantity) filter(where btrim(a.article_number)='309'),0) as toast,
      coalesce(sum(a.quantity) filter(where btrim(a.article_number)='310'),0) as bauerntoast,
      coalesce(sum(a.quantity) filter(where btrim(a.article_number)='216'),0) as sacher,
      coalesce(sum(a.quantity) filter(where btrim(a.article_number)='291'),0) as kaese,
      coalesce(sum(a.quantity) filter(where btrim(a.article_number)='277'),0) as prosciutto
    from closings c join public.bonit_article_sales a
      on a.business_id=tenant and a.closing_date=c.closing_date
    group by c.closing_date,c.gross
    having bool_and(a.quantity is not null and a.quantity>'-Infinity'::numeric and a.quantity<'Infinity'::numeric
       and a.gross_amount is not null and a.gross_amount>'-Infinity'::numeric and a.gross_amount<'Infinity'::numeric)
      and abs(sum(a.gross_amount)-c.gross)<=0.03
  ), totals as (
    select count(*) as samples, max(closing_date) as through,
      sum(rolls*weight)/nullif(sum(weight),0) as rolls,
      sum(baguettes*weight)/nullif(sum(weight),0) as baguettes,
      sum(toast*weight)/nullif(sum(weight),0) as toast,
      sum(bauerntoast*weight)/nullif(sum(weight),0) as bauerntoast,
      sum(sacher*weight)/nullif(sum(weight),0) as sacher,
      sum(kaese*weight)/nullif(sum(weight),0) as kaese,
      sum(prosciutto*weight)/nullif(sum(weight),0) as prosciutto
    from daily
  ), items as (
    select item.*,case when t.samples>=3 and raw is not null then greatest(0,round(raw)) end as auto_quantity
    from totals t cross join lateral (values
      (1,'rolls','Brötchen inkl. Boxen','Stück',t.rolls),
      (2,'baguettes','Baguettes','Stück',t.baguettes),
      (3,'toast','Schinken-Käse-Toast','Stück',t.toast),
      (4,'bauerntoast','Bauerntoast','Stück',t.bauerntoast),
      (5,'sacher','Sacherwürstel','Paar',t.sacher),
      (6,'kaese','Käsefeuerl','Paar',t.kaese),
      (7,'prosciutto','Prosciutto-Teller','Portionen',t.prosciutto)
    ) item(sort,key,label,unit,raw)
  )
  select jsonb_build_object('day',next_day,'items',(
    select jsonb_agg(jsonb_build_object('key',key,'label',label,'unit',unit,
      'quantity',coalesce(manual->key,to_jsonb(auto_quantity)),'adjusted',manual ? key)
      || case when owner_view then jsonb_build_object('auto_quantity',auto_quantity) else '{}'::jsonb end
      order by sort) from items
  )) || case when owner_view then jsonb_build_object('through',totals.through,'sample_days',totals.samples)
      else '{}'::jsonb end into response from totals;
  return response;
end $$;

create function public.friedrich_team_prep_save(p_day date,p_values jsonb)
returns jsonb language plpgsql volatile security definer set search_path='' as $$
begin
  if friedrich_team_private.is_owner() is not true then raise insufficient_privilege; end if;
  if p_day is distinct from ((now() at time zone 'Europe/Vienna')::date+1)
     or jsonb_typeof(p_values) is distinct from 'object' or octet_length(p_values::text)>256
  then raise exception 'Ungültiger Tag oder ungültige Richtmenge.' using errcode='22023'; end if;
  if exists (
    select 1 from jsonb_each(p_values) j
    where j.key not in ('rolls','baguettes','toast','bauerntoast','sacher','kaese','prosciutto')
       or case when jsonb_typeof(j.value)='number' and j.value::text ~ '^[0-9]{1,4}$'
               then j.value::text::integer>1000 else true end
  ) then raise exception 'Nur ganze Richtmengen von 0 bis 1000 sind erlaubt.' using errcode='22023'; end if;
  insert into friedrich_team_private.prep_overrides (plan_day,quantities,updated_at)
  values (p_day,p_values,now())
  on conflict (plan_day) do update set quantities=excluded.quantities,updated_at=excluded.updated_at;
  return public.friedrich_team_prep_overview(null);
end $$;

revoke all on function public.friedrich_team_prep_overview(text) from public,anon,authenticated;
grant execute on function public.friedrich_team_prep_overview(text) to anon,authenticated;
revoke all on function public.friedrich_team_prep_save(date,jsonb) from public,anon,authenticated;
grant execute on function public.friedrich_team_prep_save(date,jsonb) to authenticated;
