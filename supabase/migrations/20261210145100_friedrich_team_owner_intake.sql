alter table friedrich_team_private.tasks
  add column reservation_name text
  check (reservation_name is null or (kind='reservation_request' and length(reservation_name) between 2 and 80));
create or replace function public.friedrich_team_feed(p_token text)
returns jsonb language plpgsql security definer set search_path='' as $$
begin
  if friedrich_team_private.auth_device(p_token) is null then raise insufficient_privilege; end if;
  return coalesce((select jsonb_agg(to_jsonb(t)) from
    (select id,kind,event_at,details || case when reservation_name is not null
     then jsonb_build_object('name',reservation_name) else '{}'::jsonb end as details,status,version
     from friedrich_team_private.tasks
     where event_at>=now()-interval '7 days' and event_at<=now()+interval '180 days'
     order by event_at,id limit 100) t),'[]'::jsonb);
end $$;

-- Only the Friedrich owner can release a manually verified card. The staff
-- endpoint never receives order values, email content, or financial data.
create function public.friedrich_team_owner_add(p_kind text,p_ref text,p_day date,p_time time,p_details jsonb)
returns text language plpgsql security definer set search_path='' as $$
declare
  v_ref text:=btrim(p_ref);
  v_at timestamptz;
  v_item jsonb;
  v_id uuid;
  v_name text;
begin
  if not friedrich_team_private.is_owner() then raise insufficient_privilege; end if;
  if p_day is null or p_time is null or p_time >= time '24:00' or
     p_kind is null or p_kind not in ('order','reservation_request') or
     jsonb_typeof(p_details) is distinct from 'object' or octet_length(p_details::text)>24000
    then raise exception 'Ungültige Angaben' using errcode='22023'; end if;
  v_at:=(p_day+p_time) at time zone 'Europe/Vienna';
  if v_at at time zone 'Europe/Vienna' <> p_day+p_time
     or v_at<now()-interval '1 day' or v_at>now()+interval '180 days' then
    raise exception 'Zeitpunkt liegt außerhalb des gültigen Zeitraums' using errcode='22023'; end if;
  if p_kind='order' then
    if v_ref is null or v_ref !~ '^[0-9]{1,12}$' or
       (p_details - 'positions') <> '{}'::jsonb or
       jsonb_typeof(p_details->'positions') is distinct from 'array' then
      raise exception 'Bestellnummer oder Produkte fehlen' using errcode='22023'; end if;
    if jsonb_array_length(p_details->'positions') not between 1 and 100 then
      raise exception 'Ungültige Zahl der Positionen' using errcode='22023'; end if;
    for v_item in select value from jsonb_array_elements(p_details->'positions') loop
      if jsonb_typeof(v_item) is distinct from 'object' or
         jsonb_typeof(v_item->'product') is distinct from 'string' or
         length(btrim(v_item->>'product')) not between 1 and 160 or v_item->>'product' ~ '[<>[:cntrl:]]' or
         jsonb_typeof(v_item->'quantity') is distinct from 'number' or v_item->>'quantity' !~ '^[1-9][0-9]{0,2}$|^1000$' or
         (v_item - array['product','quantity']) <> '{}'::jsonb then
        raise exception 'Ungültige Position' using errcode='22023'; end if;
    end loop;
    p_details:=p_details||jsonb_build_object('orderNumber',v_ref);
  else
    if v_ref is not null or (p_details - array['guests','name']) <> '{}'::jsonb or
       jsonb_typeof(p_details->'guests') is distinct from 'number' or
       p_details->>'guests' !~ '^[1-9][0-9]{0,2}$' or
       jsonb_typeof(p_details->'name') is distinct from 'string' or
       length(btrim(p_details->>'name')) not between 2 and 80 or
       p_details->>'name' ~ '[<>[:cntrl:]]' then
      raise exception 'Personenzahl fehlt' using errcode='22023'; end if;
    if (p_details->>'guests')::integer>150 then
      raise exception 'Ungültige Personenzahl' using errcode='22023'; end if;
    v_name:=btrim(p_details->>'name');
    v_ref:=encode(sha256(convert_to(jsonb_build_array(extract(epoch from v_at),lower(v_name))::text,'UTF8')),'hex');
    p_details:=p_details-'name';
  end if;
  insert into friedrich_team_private.tasks(external_key,kind,event_at,details,reservation_name)
    values (p_kind||':'||v_ref,p_kind,v_at,p_details,v_name)
    on conflict(external_key) do nothing returning id into v_id;
  return case when v_id is null then 'duplicate' else 'added' end;
end $$;
revoke all on function public.friedrich_team_owner_add(text,text,date,time,jsonb) from public,anon,authenticated;
grant execute on function public.friedrich_team_owner_add(text,text,date,time,jsonb) to authenticated;
