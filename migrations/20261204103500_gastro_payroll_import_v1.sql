-- Only the existing owner role may transfer a confirmed payroll preview.
-- No data migration. Keep existing amounts and payment status unchanged.
create or replace function public.gastro_import_payroll_v1(
  p_business_id uuid, p_month date, p_rows jsonb
) returns integer
language plpgsql
security invoker
set search_path = ''
as $payroll$
declare
  item record;
  existing_count integer;
  identical_count integer;
  inserted_count integer := 0;
begin
  if auth.uid() is null or not exists (
    select 1 from public.business_members m
    join public.businesses b on b.id = m.business_id
    where m.user_id = auth.uid() and m.role = 'owner' and m.business_id = p_business_id
      and b.name in ('Judith und die Torten – J.W. GmbH', 'Das Friedrich – Brot & Wasser RA GmbH')
  ) then
    raise exception 'Kein Inhaberzugriff auf diesen Betrieb.' using errcode = '42501';
  end if;
  if p_month is null or extract(day from p_month) <> 1
     or p_month < date '2000-01-01' or p_month > date '2099-12-01'
     or p_rows is null or jsonb_typeof(p_rows) is distinct from 'array' then
    raise exception 'Ungültiger Abrechnungsmonat oder fehlende Lohnabrechnungen.';
  end if;
  if jsonb_array_length(p_rows) not between 1 and 60 then
    raise exception 'Erlaubt sind 1 bis 60 Lohnabrechnungen je Datei.';
  end if;
  -- Same business and month serialize; all rows of one document commit together.
  perform pg_advisory_xact_lock(hashtextextended('gastro-payroll:' || p_business_id::text || ':' || p_month::text,0));
  if exists (
    select 1 from jsonb_to_recordset(p_rows) r(name text, gross integer, net integer, employer integer, total integer)
    where r.name is null or r.name <> btrim(r.name) or length(r.name) not between 3 and 90
      or r.name ~ '[[:cntrl:]]' or r.name !~ '[[:alpha:]]'
      or r.gross is null or r.net is null or r.employer is null or r.total is null
      or r.gross not between 0 and 99999999 or r.net not between 0 and 99999999
      or r.employer not between 0 and 99999999 or r.total not between 0 and 99999999
      or r.gross::bigint + r.employer::bigint <> r.total
  ) or (select count(distinct lower(regexp_replace(btrim(r.name), '\s+', ' ', 'g')))
        from jsonb_to_recordset(p_rows) r(name text)) <> jsonb_array_length(p_rows) then
    raise exception 'Lohnabrechnungen sind unvollständig, doppelt oder widersprüchlich.';
  end if;

  for item in select * from jsonb_to_recordset(p_rows) r(name text, gross integer, net integer, employer integer, total integer) loop
    select count(*), count(*) filter (where gross_salary * 100 = item.gross and net_payable * 100 = item.net
        and employer_costs * 100 = item.employer and total_costs * 100 = item.total)
    into existing_count, identical_count
    from public.personnel_costs
    where business_id = p_business_id and accounting_month = p_month
      and lower(regexp_replace(btrim(employee_name), '\s+', ' ', 'g')) = lower(regexp_replace(item.name, '\s+', ' ', 'g'));
    if existing_count = 1 and identical_count = 1 then continue; end if;
    if existing_count > 0 then
      raise exception 'Vorhandene Lohnabrechnung weicht ab. Keine bestehende Abrechnung wurde verändert.';
    end if;
    insert into public.personnel_costs
      (business_id,accounting_month,employee_name,gross_salary,net_payable,employer_costs,total_costs,payment_status,paid_at)
    values (p_business_id,p_month,item.name,item.gross/100.0,item.net/100.0,item.employer/100.0,item.total/100.0,'open',null);
    inserted_count := inserted_count + 1;
  end loop;
  return inserted_count;
end
$payroll$;

revoke all on function public.gastro_import_payroll_v1(uuid,date,jsonb) from public, anon, service_role;
grant execute on function public.gastro_import_payroll_v1(uuid,date,jsonb) to authenticated;
