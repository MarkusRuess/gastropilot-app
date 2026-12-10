create table friedrich_team_private.woo_order_display (
  order_id bigint primary key references friedrich_team_private.woo_intake(order_id) on delete cascade,
  source_modified timestamptz not null,
  details jsonb not null
);
alter table friedrich_team_private.woo_order_display enable row level security;
revoke all on friedrich_team_private.woo_order_display from public,anon,authenticated;

create function public.friedrich_team_store_woo_display(p_order_id bigint,p_number text,p_source_modified timestamptz,p_details jsonb)
returns boolean language plpgsql security definer set search_path='' as $$
declare v_pos jsonb; v_lines jsonb:='[]'; v_address text; v_line jsonb; v_item jsonb; v_idx int:=0; v_sku text; v_img text;
begin
  if jsonb_typeof(p_details) is distinct from 'object' or octet_length(p_details::text)>75000
    or p_details->>'currency' is distinct from 'EUR' or coalesce(p_details->>'total','') !~ '^[0-9]{1,9}$'
    or jsonb_typeof(p_details->'items') is distinct from 'array' then return false; end if;
  perform pg_advisory_xact_lock(hashtextextended('friedrich-woo:'||p_order_id::text,0));
  select t.details->'positions' into v_pos from friedrich_team_private.woo_intake w
    join friedrich_team_private.tasks t on t.id=w.managed_task
    where w.order_id=p_order_id and w.order_number=p_number and w.source_modified=p_source_modified and w.outcome='order';
  if v_pos is null or jsonb_array_length(v_pos)<>jsonb_array_length(p_details->'items') then return false; end if;
  for v_line in select value from jsonb_array_elements(p_details->'items') loop
    v_item:=v_pos->v_idx; v_idx:=v_idx+1;
    if v_line->>'p' is distinct from v_item->>'product' or v_line->>'q' is distinct from v_item->>'quantity'
       or coalesce(v_line->>'price','') !~ '^[0-9]{1,9}$' then return false; end if;
    v_sku:=nullif(btrim(v_line->>'sku'),''); v_img:=nullif(btrim(v_line->>'image'),'');
    if char_length(v_sku)>100 or v_sku~'[[:cntrl:]<>]' then v_sku:=null; end if;
    if char_length(v_img)>640 or v_img !~ '^https://(www\.)?dasfriedrich\.at/wp-content/uploads/[^?#[:space:][:cntrl:]<>]+$' then v_img:=null; end if;
    v_lines:=v_lines||jsonb_build_array(jsonb_strip_nulls(jsonb_build_object('price',(v_line->>'price')::integer,'sku',v_sku,'image',v_img)));
  end loop;
  v_address:=nullif(btrim(p_details->>'address'),'');
  if char_length(v_address)>240 or v_address~'[[:cntrl:]<>]' then v_address:=null; end if;
  insert into friedrich_team_private.woo_order_display(order_id,source_modified,details)
  values(p_order_id,p_source_modified,jsonb_strip_nulls(jsonb_build_object(
    'total',(p_details->>'total')::integer,'currency','EUR','atPickup',p_details->>'method'='cod','address',v_address,'items',v_lines)))
  on conflict(order_id) do update set source_modified=excluded.source_modified,details=excluded.details
    where friedrich_team_private.woo_order_display.source_modified<=excluded.source_modified;
  return true;
end $$;
revoke all on function public.friedrich_team_store_woo_display(bigint,text,timestamptz,jsonb) from public,anon,authenticated;
grant execute on function public.friedrich_team_store_woo_display(bigint,text,timestamptz,jsonb) to service_role;

-- Only the existing activated, non-revoked Friedrich team devices can read this feed.
create or replace function public.friedrich_team_feed(p_token text) returns jsonb
language plpgsql security definer set search_path='' as $$
begin
  if friedrich_team_private.auth_device(p_token) is null then raise insufficient_privilege; end if;
  return coalesce((
    select jsonb_agg(q.row ||
      jsonb_strip_nulls(jsonb_build_object('contact',case when c.order_id is not null then
        jsonb_build_object('name',c.customer_name,'phone',c.customer_phone) end,'shop',d.details))
      order by q.ord)
    from jsonb_array_elements(friedrich_team_private.queue_for_team()) with ordinality as q(row,ord)
    left join friedrich_team_private.woo_intake w on w.managed_task=(q.row->>'id')::uuid and w.outcome='order'
      and q.row->>'kind'='order' and q.row->>'woo_attention' is null
    left join friedrich_team_private.woo_contacts c on c.order_id=w.order_id
    left join friedrich_team_private.woo_order_display d on d.order_id=w.order_id and d.source_modified=w.source_modified
  ),'[]'::jsonb);
end $$;
