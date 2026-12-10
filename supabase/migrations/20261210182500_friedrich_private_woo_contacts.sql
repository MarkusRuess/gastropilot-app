create table friedrich_team_private.woo_contacts (
  order_id bigint primary key references friedrich_team_private.woo_intake(order_id) on delete cascade,
  source_modified timestamptz not null,
  customer_name text,
  customer_phone text,
  check(customer_name is null or char_length(customer_name) between 1 and 150),
  check(customer_phone is null or char_length(customer_phone) between 1 and 40)
);
alter table friedrich_team_private.woo_contacts enable row level security;
revoke all on friedrich_team_private.woo_contacts from public, anon, authenticated;

create function public.friedrich_team_store_woo_contact(p_order_id bigint,p_number text,p_source_modified timestamptz,p_customer_name text,p_customer_phone text)
returns boolean language plpgsql security definer set search_path='' as $$
declare v_name text;v_phone text;
begin
  perform pg_advisory_xact_lock(hashtextextended('friedrich-woo:'||p_order_id::text,0));
  if not exists (select 1 from friedrich_team_private.woo_intake w where w.order_id=p_order_id and w.order_number=p_number
      and w.source_modified=p_source_modified and w.managed_task is not null and w.outcome='order') then return false; end if;
  v_name:=nullif(btrim(p_customer_name),'');
  v_phone:=nullif(btrim(p_customer_phone),'');
  if char_length(v_name)>150 or v_name~'[[:cntrl:]<>]' then v_name:=null; end if;
  if char_length(v_phone)>40 or v_phone !~ '^[+0-9(). /-]+$' or length(regexp_replace(v_phone,'[^0-9]','','g')) not between 5 and 20 then v_phone:=null; end if;
  insert into friedrich_team_private.woo_contacts(order_id,source_modified,customer_name,customer_phone)
    values(p_order_id,p_source_modified,v_name,v_phone)
    on conflict(order_id) do update set source_modified=excluded.source_modified,customer_name=excluded.customer_name,customer_phone=excluded.customer_phone
    where friedrich_team_private.woo_contacts.source_modified<=excluded.source_modified;
  return true;
end $$;

create function public.friedrich_team_pilot_contacts(p_ids uuid[])
returns jsonb language plpgsql security definer set search_path='' as $$
begin
  if not friedrich_team_private.is_owner() then raise insufficient_privilege; end if;
  if coalesce(cardinality(p_ids),0)>100 then raise invalid_parameter_value; end if;
  return coalesce((select jsonb_object_agg(w.managed_task,jsonb_build_object('name',c.customer_name,'phone',c.customer_phone))
    from friedrich_team_private.woo_contacts c
    join friedrich_team_private.woo_intake w on w.order_id=c.order_id
    join friedrich_team_private.tasks t on t.id=w.managed_task
    where w.managed_task=any(p_ids) and w.outcome='order'
      and t.event_at>=now()-interval '7 days' and t.event_at<=now()+interval '180 days'),'{}'::jsonb);
end $$;
revoke all on function public.friedrich_team_store_woo_contact(bigint,text,timestamptz,text,text),public.friedrich_team_pilot_contacts(uuid[]) from public,anon,authenticated;
grant execute on function public.friedrich_team_store_woo_contact(bigint,text,timestamptz,text,text) to service_role;
grant execute on function public.friedrich_team_pilot_contacts(uuid[]) to authenticated;
