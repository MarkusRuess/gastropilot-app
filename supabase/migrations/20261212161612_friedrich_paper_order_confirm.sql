-- Only an existing Friedrich team device may confirm a paper order. No image is transmitted.
begin;
create function public.friedrich_team_confirm_paper_order(
  p_token text, p_pickup text, p_name text, p_phone text, p_positions jsonb
) returns uuid
language plpgsql security definer set search_path='' as $$
declare
  v_device uuid; v_local timestamp; v_event timestamptz;
  v_name text:=btrim(p_name); v_phone text; v_items jsonb:='[]'; v_line jsonb;
  v_product text; v_qty text; v_note text; v_key text; v_task uuid;
begin
  v_device:=friedrich_team_private.auth_device(p_token);
  if v_device is null then raise insufficient_privilege; end if;
  perform 1 from friedrich_team_private.devices
    where id=v_device and revoked_at is null and token_until>now() for update;
  if not found then raise insufficient_privilege; end if;

  if coalesce(p_pickup,'') !~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}T([01][0-9]|2[0-3]):[0-5][0-9]$'
    or coalesce(char_length(v_name),0) not between 2 and 100 or v_name~'[[:cntrl:]<>]'
    or coalesce(char_length(p_phone),0)>32 or coalesce(p_phone,'') !~ '^[+0-9(). /-]+$'
    or jsonb_typeof(p_positions) is distinct from 'array' or octet_length(p_positions::text)>10000
  then raise exception using errcode='22023', message='Bestelldaten bitte prüfen'; end if;
  if jsonb_array_length(p_positions) not between 1 and 30 then
    raise exception using errcode='22023', message='Mindestens einen Artikel bestätigen'; end if;

  v_phone:=regexp_replace(p_phone,'[^+0-9]','','g');
  if v_phone !~ '^[+]?[0-9]{5,20}$' then
    raise exception using errcode='22023', message='Telefonnummer bitte prüfen'; end if;
  v_local:=p_pickup::timestamp;
  v_event:=v_local at time zone 'Europe/Vienna';
  if v_local is distinct from (v_event at time zone 'Europe/Vienna')
    or v_local=(v_event-interval '1 hour') at time zone 'Europe/Vienna'
    or v_local=(v_event+interval '1 hour') at time zone 'Europe/Vienna'
    or v_event<now()-interval '10 minutes' or v_event>now()+interval '180 days'
  then raise exception using errcode='22023', message='Abholtermin bitte prüfen'; end if;

  for v_line in select value from jsonb_array_elements(p_positions) loop
    v_product:=btrim(v_line->>'product'); v_qty:=v_line->>'quantity';
    if jsonb_typeof(v_line) is distinct from 'object' or (v_line-array['product','quantity'])<>'{}'::jsonb
      or jsonb_typeof(v_line->'product') is distinct from 'string' or coalesce(char_length(v_product),0) not between 2 and 120
      or v_product~'[[:cntrl:]<>]' or jsonb_typeof(v_line->'quantity') is distinct from 'number'
      or coalesce(v_qty,'') !~ '^[1-9][0-9]{0,2}$'
    then raise exception using errcode='22023', message='Artikel oder Menge bitte prüfen'; end if;
    if exists(select from jsonb_array_elements(v_items) i where lower(i->>'product')=lower(v_product)) then
      raise exception using errcode='22023', message='Artikel steht zweimal auf der Liste'; end if;
    v_items:=v_items||jsonb_build_array(jsonb_build_object('product',v_product,'quantity',v_qty::integer));
  end loop;
  select jsonb_agg(i order by lower(i->>'product') collate "C") into v_items from jsonb_array_elements(v_items) i;
  v_key:='order:paper:confirmed:'||encode(sha256(convert_to(jsonb_build_array(
    to_char(v_event at time zone 'UTC','YYYY-MM-DD"T"HH24:MI'),lower(v_name),v_phone,v_items
  )::text,'UTF8')),'hex');
  v_note:='Bestellschein · '||v_name||' · Tel. '||v_phone;
  -- Compatibility with the existing owner's manual paper entry and exact retries.
  perform pg_advisory_xact_lock(hashtextextended(v_key,0));
  select id into v_task from friedrich_team_private.tasks
    where external_key=v_key or
      (external_key like 'order:paper:%' and kind='order' and event_at=v_event
      and details->'positions' @> jsonb_build_array((v_items->0)||jsonb_build_object('note',v_note))
      and (select jsonb_agg(i-'note' order by lower(i->>'product') collate "C")
        from jsonb_array_elements(details->'positions') i)=v_items)
    order by updated_at limit 1;
  if v_task is not null then return v_task; end if;
  v_items:=jsonb_set(v_items,'{0,note}',to_jsonb(v_note),true);
  insert into friedrich_team_private.tasks(external_key,kind,event_at,details,touched_by)
    values(v_key,'order',v_event,jsonb_build_object('orderNumber','Ladenbestellung','positions',v_items),v_device)
    returning id into v_task;
  return v_task;
end $$;
revoke all on function public.friedrich_team_confirm_paper_order(text,text,text,text,jsonb) from public,anon,authenticated;
grant execute on function public.friedrich_team_confirm_paper_order(text,text,text,text,jsonb) to anon;
commit;
