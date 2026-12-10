alter table friedrich_team_private.tasks
  add column woo_attention text check (woo_attention is null or woo_attention in ('review','withdrawn','closed')),
  add column woo_pickup_until time;
create table friedrich_team_private.woo_intake (
  order_id bigint primary key,
  order_number text unique not null,
  source_modified timestamptz not null,
  fingerprint bytea not null,
  outcome text not null check(outcome in ('order','review','withdraw','complete')),
  reason text,
  managed_task uuid references friedrich_team_private.tasks(id),
  updated_at timestamptz not null default now()
);
alter table friedrich_team_private.woo_intake enable row level security;
revoke all on friedrich_team_private.woo_intake from public,anon,authenticated;

create function public.friedrich_team_ingest_woo(p_event jsonb)
returns text language plpgsql security definer set search_path='' as $$
declare
  v_order bigint; v_number text; v_action text; v_modified timestamptz;
  v_day date; v_time time; v_until time; v_at timestamptz;
  v_task uuid; v_previous friedrich_team_private.woo_intake%rowtype;
  v_hash bytea; v_positions jsonb; v_reason text; v_row jsonb; v_details jsonb;
begin
  if jsonb_typeof(p_event) is distinct from 'object' or octet_length(p_event::text)>26000
     or coalesce(p_event->>'order_id','') !~ '^[1-9][0-9]{0,15}$'
     or coalesce(p_event->>'modified','') !~ '^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$' then
    raise exception 'invalid Woo event' using errcode='22023';
  end if;
  v_order:=(p_event->>'order_id')::bigint; v_number:=p_event->>'number';
  v_action:=p_event->>'kind'; v_modified:=(p_event->>'modified')::timestamptz;
  if v_action is null or v_action not in ('order','review','withdraw','complete')
     or v_modified>now()+interval '10 minutes' then raise exception 'invalid Woo event' using errcode='22023'; end if;
  perform pg_advisory_xact_lock(hashtextextended('friedrich-woo:'||v_order::text,0));
  select * into v_previous from friedrich_team_private.woo_intake where order_id=v_order;
  v_number:=coalesce(v_number,v_previous.order_number,v_order::text);
  if v_number !~ '^[0-9]{1,16}$' then raise exception 'invalid Woo order number' using errcode='22023'; end if;
  if v_previous.order_id is not null and v_previous.order_number<>v_number then
    return 'identity_conflict'; end if;
  -- Only fingerprint the whitelisted facts selected by the Edge function. Raw orders are never sent to or stored in PostgreSQL.
  v_hash:=sha256(convert_to(p_event::text,'UTF8'));
  if v_previous.source_modified>v_modified then return 'stale'; end if;
  if v_previous.source_modified=v_modified and v_previous.fingerprint=v_hash then return 'duplicate'; end if;
  if v_previous.source_modified=v_modified and v_action not in ('withdraw','complete') then
    if v_previous.outcome in ('withdraw','complete') then return 'stale'; end if;
    v_action:='review';v_reason:='Zeitgleiche Shop-Änderungen bitte prüfen';
  end if;
  v_task:=v_previous.managed_task;
  if v_action='order' then
    v_day:=(p_event->>'day')::date;v_time:=(p_event->>'start')::time;
    v_until:=(p_event->>'end')::time;v_positions:=p_event->'positions';
    v_at:=(v_day+v_time) at time zone 'Europe/Vienna';
    if v_day is null or v_time is null or v_time>=time '24:00' or (v_until is not null and (v_until<=v_time or v_until>=time '24:00'))
       or v_at at time zone 'Europe/Vienna' <> v_day+v_time
       or v_at<now()-interval '1 day' or v_at>now()+interval '180 days' then
      v_action:='review';v_reason:='Abholtermin bitte prüfen';
    elsif v_day in (date '2026-12-24',date '2026-12-31') then
      v_action:='review';v_reason:='Feiertags-Abholung telefonisch abstimmen';
    elsif jsonb_typeof(v_positions) is distinct from 'array' then
      v_action:='review';v_reason:='Bestellpositionen fehlen';
    elsif jsonb_array_length(v_positions) not between 1 and 100 then
      v_action:='review';v_reason:='Bestellpositionen fehlen';
    else
      for v_row in select value from jsonb_array_elements(v_positions) loop
        if jsonb_typeof(v_row) is distinct from 'object' or
           jsonb_typeof(v_row->'product') is distinct from 'string' or
           length(btrim(v_row->>'product')) not between 1 and 160 or v_row->>'product' ~ '[<>[:cntrl:]]' or
           jsonb_typeof(v_row->'quantity') is distinct from 'number' or v_row->>'quantity' !~ '^[1-9][0-9]{0,2}$|^1000$' or
           (v_row - array['product','quantity']) <> '{}'::jsonb then
          raise exception 'invalid Woo order item' using errcode='22023';
        end if;
      end loop;
      v_details:=jsonb_build_object('orderNumber',v_number,'positions',v_positions);
      if v_task is null then
        insert into friedrich_team_private.tasks(external_key,kind,event_at,details,woo_pickup_until)
          values('order:'||v_number,'order',v_at,v_details,v_until)
          on conflict(external_key) do nothing returning id into v_task;
        if v_task is null then v_action:='review';v_reason:='Bereits manuell erfasst, Shop-Stand bitte abgleichen'; end if;
      else
        update friedrich_team_private.tasks set event_at=v_at,details=v_details,
          woo_pickup_until=v_until,woo_attention=null,status='open',version=version+1,touched_by=null,updated_at=now()
          where id=v_task and (event_at is distinct from v_at or details is distinct from v_details
            or woo_pickup_until is distinct from v_until or woo_attention is not null);
      end if;
    end if;
  end if;
  if v_action<>'order' and v_task is not null then
    update friedrich_team_private.tasks set
      woo_attention=case v_action when 'withdraw' then 'withdrawn' when 'complete' then 'closed' else 'review' end,
      version=version+1,touched_by=null,updated_at=now()
      where id=v_task and woo_attention is distinct from case v_action when 'withdraw' then 'withdrawn' when 'complete' then 'closed' else 'review' end;
  end if;
  if v_action='review' and v_reason is null then
    v_reason:=case p_event->>'reason'
      when 'Bestellung nicht offen' then 'Bestellung nicht offen'
      when 'Abholung nicht eindeutig' then 'Abholung nicht eindeutig'
      when 'Abholzeit nicht eindeutig' then 'Abholzeit nicht eindeutig'
      when 'Feiertags-Abholung telefonisch abstimmen' then 'Feiertags-Abholung telefonisch abstimmen'
      when 'Bestellpositionen fehlen' then 'Bestellpositionen fehlen'
      when 'Bestellposition unvollständig' then 'Bestellposition unvollständig'
      when 'Variante oder Zusatzangabe prüfen' then 'Variante oder Zusatzangabe prüfen'
      when 'Bestellhinweis prüfen' then 'Bestellhinweis prüfen'
      else 'Shop-Bestellung bitte prüfen' end;
  end if;
  insert into friedrich_team_private.woo_intake(order_id,order_number,source_modified,fingerprint,outcome,reason,managed_task)
    values (v_order,v_number,v_modified,v_hash,v_action,v_reason,v_task)
    on conflict(order_id) do update set source_modified=excluded.source_modified,fingerprint=excluded.fingerprint,
      outcome=excluded.outcome,reason=excluded.reason,managed_task=excluded.managed_task,updated_at=now();
  return v_action;
end $$;

-- Existing owner/employee actions cannot advance a held or withdrawn order, even from a stale browser.
create function friedrich_team_private.woo_block_status() returns trigger
language plpgsql set search_path='' as $$
begin
  if old.status is distinct from new.status and old.woo_attention is not null and new.woo_attention is not null then
    raise exception 'Shop-Auftrag gesperrt' using errcode='40001';
  end if;
  return new;
end $$;
create trigger friedrich_team_woo_guard before update of status on friedrich_team_private.tasks
for each row execute function friedrich_team_private.woo_block_status();

create function friedrich_team_private.queue_for_team() returns jsonb
language sql stable set search_path='' as $$
  select coalesce((select jsonb_agg(to_jsonb(t)) from
    (select id,kind,event_at,details || case when reservation_name is not null
      then jsonb_build_object('name',reservation_name) else '{}'::jsonb end as details,
      status,version,woo_attention,woo_pickup_until
     from friedrich_team_private.tasks
     where event_at>=now()-interval '7 days' and event_at<=now()+interval '180 days'
     order by event_at,id limit 100) t),'[]'::jsonb)
$$;
revoke all on function friedrich_team_private.queue_for_team() from public,anon,authenticated;
create or replace function public.friedrich_team_feed(p_token text) returns jsonb
language plpgsql security definer set search_path='' as $$
begin
  if friedrich_team_private.auth_device(p_token) is null then raise insufficient_privilege; end if;
  return friedrich_team_private.queue_for_team();
end $$;
create or replace function public.friedrich_team_pilot_feed() returns jsonb
language plpgsql security definer set search_path='' as $$
begin
  if not friedrich_team_private.is_owner() then raise insufficient_privilege; end if;
  return friedrich_team_private.queue_for_team();
end $$;
create function public.friedrich_team_woo_review() returns jsonb
language plpgsql security definer set search_path='' as $$
begin
  if not friedrich_team_private.is_owner() then raise insufficient_privilege; end if;
  return coalesce((select jsonb_agg(to_jsonb(w)) from
    (select order_number,reason,updated_at from friedrich_team_private.woo_intake
      where outcome='review' and updated_at>=now()-interval '14 days'
      order by updated_at desc,order_id desc limit 30) w),'[]'::jsonb);
end $$;
revoke all on function public.friedrich_team_ingest_woo(jsonb),public.friedrich_team_woo_review() from public,anon,authenticated;
grant execute on function public.friedrich_team_ingest_woo(jsonb) to service_role;
grant execute on function public.friedrich_team_woo_review() to authenticated;
