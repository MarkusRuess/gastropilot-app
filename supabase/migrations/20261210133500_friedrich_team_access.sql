-- FRAI team access is isolated from Pilot owner, finance, and mail permissions.
-- Raw invitation and device tokens are never stored. No SMS/email provider.
create schema if not exists friedrich_team_private;
revoke all on schema friedrich_team_private from public, anon, authenticated;
create table friedrich_team_private.devices (
  id uuid primary key default gen_random_uuid(),
  label text not null check(length(label) between 1 and 80),
  invite_hash bytea not null unique,
  invite_until timestamptz not null default (now()+interval '24 hours'),
  activated_at timestamptz,
  token_hash bytea unique,
  token_until timestamptz,
  revoked_at timestamptz,
  issued_by uuid not null
);
create table friedrich_team_private.tasks (
  id uuid primary key default gen_random_uuid(),
  external_key text not null unique,
  kind text not null check(kind in ('order','reservation_request')),
  event_at timestamptz not null,
  details jsonb not null check(jsonb_typeof(details)='object' and octet_length(details::text)<=24000),
  status text not null default 'open',
  version integer not null default 1,
  touched_by uuid references friedrich_team_private.devices(id),
  updated_at timestamptz not null default now(),
  check((kind='order' and status in ('open','taken','ready','collected'))
     or (kind='reservation_request' and status in ('open','taken','confirmed','declined'))),
  check((kind='order' and jsonb_typeof(details->'positions')='array'
          and jsonb_array_length(details->'positions') between 1 and 100
          and details ? 'orderNumber' and (details - array['positions','orderNumber'])='{}'::jsonb)
     or (kind='reservation_request' and jsonb_typeof(details->'guests')='number'
          and (details - 'guests')='{}'::jsonb))
);
create index friedrich_team_recent_tasks on friedrich_team_private.tasks(event_at, id);
alter table friedrich_team_private.devices enable row level security;
alter table friedrich_team_private.tasks enable row level security;
grant usage on schema friedrich_team_private to service_role;
grant select,insert,update on friedrich_team_private.tasks to service_role;
create policy friedrich_team_ingest on friedrich_team_private.tasks
  for all to service_role using (true) with check (true);

create function friedrich_team_private.token_digest(p_value text) returns bytea
language sql stable set search_path='' as $$
  select case when p_value ~ '^[0-9a-f]{64}$'
    then pg_catalog.sha256(pg_catalog.convert_to(p_value,'UTF8')) else null end
$$;
create function friedrich_team_private.new_token() returns text
language sql volatile set search_path='' as $$
  select replace(gen_random_uuid()::text||gen_random_uuid()::text,'-','')
$$;
create function friedrich_team_private.is_owner() returns boolean
language sql stable set search_path='' as $$
  select exists (select 1 from public.business_members m
    where m.business_id='6a5484d1-daf6-4263-897d-24cdf536aa29'::uuid
    and m.user_id=auth.uid() and m.role='owner')
$$;

-- These SECURITY DEFINER RPCs are narrowly scoped: owner functions check the
-- existing Friedrich membership; staff functions accept only a device token
-- and never return invoice, mail or financial data. No direct table grants.
create function public.friedrich_team_invite(p_label text)
returns jsonb language plpgsql security definer set search_path='' as $$
declare v_token text; v_id uuid; v_until timestamptz;
begin
  if not friedrich_team_private.is_owner() then raise insufficient_privilege; end if;
  if p_label is null or length(btrim(p_label)) not between 1 and 80 then
    raise exception 'Gerätename fehlt' using errcode='22023'; end if;
  perform pg_advisory_xact_lock(281202612);
  if (select count(*) from friedrich_team_private.devices d
      where d.revoked_at is null and
        ((d.activated_at is null and d.invite_until>now()) or d.token_until>now()))>=50 then
    raise exception 'Maximal 50 aktive Geräte' using errcode='22023'; end if;
  v_token:=friedrich_team_private.new_token();
  insert into friedrich_team_private.devices(label,invite_hash,issued_by)
    values (btrim(p_label),friedrich_team_private.token_digest(v_token),auth.uid())
    returning id,invite_until into v_id,v_until;
  return jsonb_build_object('id',v_id,'invite',v_token,'expires_at',v_until);
end $$;
create function public.friedrich_team_devices()
returns jsonb language plpgsql security definer set search_path='' as $$
begin
  if not friedrich_team_private.is_owner() then raise insufficient_privilege; end if;
  return coalesce((select jsonb_agg(to_jsonb(d)) from
    (select id,label,invite_until,activated_at,token_until,revoked_at
     from friedrich_team_private.devices order by invite_until desc limit 60) d),'[]'::jsonb);
end $$;
create function public.friedrich_team_revoke(p_id uuid)
returns boolean language plpgsql security definer set search_path='' as $$
begin
  if not friedrich_team_private.is_owner() then raise insufficient_privilege; end if;
  update friedrich_team_private.devices set revoked_at=now(),token_hash=null,token_until=null
    where id=p_id and revoked_at is null;
  return found;
end $$;
create function public.friedrich_team_activate(p_invite text)
returns jsonb language plpgsql security definer set search_path='' as $$
declare v_token text; v_until timestamptz;
begin
  if friedrich_team_private.token_digest(p_invite) is null then raise insufficient_privilege; end if;
  v_token:=friedrich_team_private.new_token();
  update friedrich_team_private.devices
    set activated_at=now(),token_hash=friedrich_team_private.token_digest(v_token),token_until=now()+interval '90 days'
    where invite_hash=friedrich_team_private.token_digest(p_invite)
      and activated_at is null and revoked_at is null and invite_until>now()
    returning token_until into v_until;
  if not found then raise insufficient_privilege; end if;
  return jsonb_build_object('device_token',v_token,'expires_at',v_until);
end $$;
create function friedrich_team_private.auth_device(p_token text) returns uuid
language sql stable set search_path='' as $$
  select id from friedrich_team_private.devices
  where token_hash=friedrich_team_private.token_digest(p_token)
    and revoked_at is null and token_until>now()
$$;
create function public.friedrich_team_feed(p_token text)
returns jsonb language plpgsql security definer set search_path='' as $$
begin
  if friedrich_team_private.auth_device(p_token) is null then raise insufficient_privilege; end if;
  return coalesce((select jsonb_agg(to_jsonb(t)) from
    (select id,kind,event_at,details,status,version from friedrich_team_private.tasks
     where event_at>=now()-interval '7 days' and event_at<=now()+interval '180 days'
     order by event_at,id limit 100) t),'[]'::jsonb);
end $$;
create function public.friedrich_team_change(p_token text,p_id uuid,p_version integer,p_status text)
returns integer language plpgsql security definer set search_path='' as $$
declare v_device uuid; v_version integer;
begin
  v_device:=friedrich_team_private.auth_device(p_token);
  if v_device is null then raise insufficient_privilege; end if;
  -- Serialize against revocation, then recheck the device under its row lock.
  perform 1 from friedrich_team_private.devices d where d.id=v_device
    and d.revoked_at is null and d.token_until>now() for update;
  if not found then raise insufficient_privilege; end if;
  update friedrich_team_private.tasks t set status=p_status,version=t.version+1,
    updated_at=now(),touched_by=v_device
    where t.id=p_id and t.version=p_version
      and t.event_at>=now()-interval '7 days' and t.event_at<=now()+interval '180 days'
      and ((t.status='open' and p_status='taken')
        or (t.kind='order' and t.status='taken' and p_status='ready')
        or (t.kind='order' and t.status='ready' and p_status='collected')
        or (t.kind='reservation_request' and t.status='taken' and p_status in ('confirmed','declined')))
    returning t.version into v_version;
  if not found then raise exception 'Status wurde geändert oder Aktion ist nicht möglich' using errcode='40001'; end if;
  return v_version;
end $$;

revoke all on function public.friedrich_team_invite(text),public.friedrich_team_devices(),
  public.friedrich_team_revoke(uuid),public.friedrich_team_activate(text),
  public.friedrich_team_feed(text),public.friedrich_team_change(text,uuid,integer,text)
  from public,anon,authenticated;
grant execute on function public.friedrich_team_invite(text),public.friedrich_team_devices(),
  public.friedrich_team_revoke(uuid) to authenticated;
grant execute on function public.friedrich_team_activate(text),public.friedrich_team_feed(text),
  public.friedrich_team_change(text,uuid,integer,text) to anon,authenticated;
