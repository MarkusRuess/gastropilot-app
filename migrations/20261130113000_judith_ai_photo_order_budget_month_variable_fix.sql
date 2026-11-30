-- Correct the PL/pgSQL variable/column ambiguity found by the rollback-only smoke test.
create or replace function public.reserve_judith_ai_photo_order_budget()
returns boolean
language plpgsql
security definer
set search_path = ''
as $function$
declare
  feature_enabled boolean;
  feature_limit integer;
  shared_limit integer;
  effective_limit integer;
  v_month_start date;
  accepted integer;
begin
  select p.enabled, p.monthly_limit_cents
    into feature_enabled, feature_limit
    from enterprise_knowledge.ai_feature_budget_policy p
   where p.feature_key = 'judith-ai-photo-order'
   for share;

  select p.limit_cents
    into shared_limit
    from enterprise_knowledge.budget_policy p
   where p.id = true
   for share;

  if feature_enabled is distinct from true
     or feature_limit is null
     or shared_limit is null then
    return false;
  end if;

  effective_limit := least(feature_limit, shared_limit, 1500);
  if effective_limit < 2 then return false; end if;

  v_month_start := date_trunc('month', now() at time zone 'Europe/Vienna')::date;
  insert into enterprise_knowledge.ai_monthly_budget as b(month_start, reserved_cents)
  values (v_month_start, 2)
  on conflict (month_start) do update
     set reserved_cents = b.reserved_cents + excluded.reserved_cents
   where b.reserved_cents + excluded.reserved_cents <= effective_limit
  returning b.reserved_cents into accepted;

  return accepted is not null;
end
$function$;

revoke all on function public.reserve_judith_ai_photo_order_budget() from public, anon, authenticated;
grant execute on function public.reserve_judith_ai_photo_order_budget() to service_role;
