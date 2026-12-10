-- Shared password admits a device once; it is not the ongoing access token.
create table friedrich_team_private.enrollment (
  singleton boolean primary key default true check(singleton),
  password_hash bytea not null,
  expires_at timestamptz not null,
  remaining integer not null check(remaining between 0 and 30),
  issued_by uuid not null
);
create table friedrich_team_private.task_audit (
  task_id uuid not null references friedrich_team_private.tasks(id),
  version integer not null,
  employee_name text not null,
  device_id uuid not null references friedrich_team_private.devices(id),
  status text not null,
  recorded_at timestamptz not null default now(),
  primary key(task_id,version)
);
alter table friedrich_team_private.enrollment enable row level security;
alter table friedrich_team_private.task_audit enable row level security;

create function public.friedrich_team_group_open(p_slots integer default 20)
returns jsonb language plpgsql security definer set search_path='' as $$
declare v_password text; v_until timestamptz;
begin
  if not friedrich_team_private.is_owner() then raise insufficient_privilege; end if;
  if p_slots is null or p_slots not between 1 and 30 then
    raise exception 'Anzahl 1 bis 30' using errcode='22023'; end if;
  perform pg_advisory_xact_lock(281202612);
  v_password:=left(friedrich_team_private.new_token(),24);
  v_until:=now()+interval '72 hours';
  insert into friedrich_team_private.enrollment(singleton,password_hash,expires_at,remaining,issued_by)
  values(true,pg_catalog.sha256(pg_catalog.convert_to(v_password,'UTF8')),v_until,p_slots,auth.uid())
  on conflict(singleton) do update set password_hash=excluded.password_hash,
    expires_at=excluded.expires_at,remaining=excluded.remaining,issued_by=excluded.issued_by;
  return jsonb_build_object('username','friedrich-team','password',v_password,'expires_at',v_until,'slots',p_slots);
end $$;

create function public.friedrich_team_group_close()
returns boolean language plpgsql security definer set search_path='' as $$
begin
  if not friedrich_team_private.is_owner() then raise insufficient_privilege; end if;
  perform pg_advisory_xact_lock(281202612);
  update friedrich_team_private.enrollment set remaining=0 where singleton;
  return found;
end $$;

create function public.friedrich_team_group_join(p_username text,p_password text,p_name text)
returns jsonb language plpgsql security definer set search_path='' as $$
declare v_owner uuid; v_expires timestamptz; v_token text; v_name text;
begin
  v_name:=btrim(p_name);
  if p_username is distinct from 'friedrich-team' or p_password is null or
     p_password !~ '^[0-9a-f]{24}$' or v_name is null or char_length(v_name) not between 2 and 80
     or v_name ~ '[[:cntrl:]<>]' then raise insufficient_privilege; end if;
  -- Failed passwords do not acquire a shared lock or decrement remaining slots.
  if not exists(select 1 from friedrich_team_private.enrollment e where
      e.singleton and e.expires_at>now() and e.remaining>0 and
      e.password_hash=pg_catalog.sha256(pg_catalog.convert_to(p_password,'UTF8'))) then
    raise insufficient_privilege; end if;
  perform pg_advisory_xact_lock(281202612);
  if (select count(*) from friedrich_team_private.devices d
      where d.revoked_at is null and
        ((d.activated_at is null and d.invite_until>now()) or d.token_until>now()))>=50 then
    raise insufficient_privilege; end if;
  update friedrich_team_private.enrollment set remaining=remaining-1
    where singleton and expires_at>now() and remaining>0 and
      password_hash=pg_catalog.sha256(pg_catalog.convert_to(p_password,'UTF8'))
    returning issued_by into v_owner;
  if not found then raise insufficient_privilege; end if;
  v_token:=friedrich_team_private.new_token();
  v_expires:=now()+interval '90 days';
  insert into friedrich_team_private.devices(label,invite_hash,invite_until,activated_at,token_hash,token_until,issued_by)
  values(v_name,friedrich_team_private.token_digest(friedrich_team_private.new_token()),now(),now(),
    friedrich_team_private.token_digest(v_token),v_expires,v_owner);
  return jsonb_build_object('device_token',v_token,'expires_at',v_expires);
end $$;

create function friedrich_team_private.audit_status_change() returns trigger
language plpgsql security definer set search_path='' as $$
begin
  if new.touched_by is not null and new.status is distinct from old.status then
    insert into friedrich_team_private.task_audit(task_id,version,employee_name,device_id,status)
    select new.id,new.version,d.label,d.id,new.status from friedrich_team_private.devices d where d.id=new.touched_by;
  end if;
  return new;
end $$;
create trigger friedrich_team_audit_status after update of status on friedrich_team_private.tasks
for each row execute function friedrich_team_private.audit_status_change();

create function public.friedrich_team_activity()
returns jsonb language plpgsql security definer set search_path='' as $$
begin
  if not friedrich_team_private.is_owner() then raise insufficient_privilege; end if;
  return coalesce((select jsonb_agg(to_jsonb(a)) from
    (select t.kind,t.event_at,a.employee_name,a.status,a.recorded_at
      from friedrich_team_private.task_audit a join friedrich_team_private.tasks t on t.id=a.task_id
      order by a.recorded_at desc,a.task_id,a.version desc limit 60) a),'[]'::jsonb);
end $$;

revoke all on function public.friedrich_team_group_open(integer),public.friedrich_team_group_close(),
  public.friedrich_team_group_join(text,text,text),public.friedrich_team_activity()
  from public,anon,authenticated;
grant execute on function public.friedrich_team_group_open(integer),public.friedrich_team_group_close(),
  public.friedrich_team_activity() to authenticated;
grant execute on function public.friedrich_team_group_join(text,text,text) to anon,authenticated;
