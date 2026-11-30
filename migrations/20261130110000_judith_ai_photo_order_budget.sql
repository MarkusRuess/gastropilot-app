-- Isolated paid AI budget for Judith AI photo order extraction only.
-- Keeps enterprise_knowledge.budget_policy.paid_enabled unchanged (false).
create table if not exists enterprise_knowledge.ai_feature_budget_policy (
  feature_key text primary key,
  enabled boolean not null default false,
  monthly_limit_cents integer not null check (monthly_limit_cents between 2 and 1500)
);

alter table enterprise_knowledge.ai_feature_budget_policy enable row level security;
revoke all on table enterprise_knowledge.ai_feature_budget_policy from public, anon, authenticated, service_role;

insert into enterprise_knowledge.ai_feature_budget_policy(feature_key, enabled, monthly_limit_cents)
values ('judith-ai-photo-order', true, 1500)
on conflict (feature_key) do update
set enabled = excluded.enabled,
    monthly_limit_cents = excluded.monthly_limit_cents;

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
  month_start date;
  accepted integer;
begin
  -- Each provider attempt reserves a fixed €0.02. The endpoint fixes the
  -- model, image detail and maximum output so this is a conservative ceiling.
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

  month_start := date_trunc('month', now() at time zone 'Europe/Vienna')::date;
  insert into enterprise_knowledge.ai_monthly_budget as b(month_start, reserved_cents)
  values (month_start, 2)
  on conflict (month_start) do update
     set reserved_cents = b.reserved_cents + excluded.reserved_cents
   where b.reserved_cents + excluded.reserved_cents <= effective_limit
  returning reserved_cents into accepted;

  return accepted is not null;
end
$function$;

revoke all on function public.reserve_judith_ai_photo_order_budget() from public, anon, authenticated;
grant execute on function public.reserve_judith_ai_photo_order_budget() to service_role;
