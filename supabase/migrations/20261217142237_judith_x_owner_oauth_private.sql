-- Review only. Not a deployed migration. Invoked exclusively by the X owner backend.
create schema judith_x_private;
revoke all on schema judith_x_private from public, anon, authenticated;
grant usage on schema judith_x_private to service_role;

create table judith_x_private.oauth_state (
  owner_id uuid primary key references auth.users(id) on delete cascade,
  state_hash text not null unique check(state_hash ~ '^[A-Za-z0-9_-]{43}$'),
  verifier text not null check(verifier ~ '^[A-Za-z0-9_-]{43}$'),
  expires_at timestamptz not null default (now()+interval '5 minutes'),
  consumed boolean not null default false
);

create table judith_x_private.connection (
  singleton boolean primary key default true check(singleton),
  owner_id uuid not null references auth.users(id) on delete cascade,
  x_user_id text not null check(x_user_id ~ '^[0-9]{1,32}$'),
  handle text not null check(lower(handle)='judithwalli'),
  sealed text not null check(length(sealed) between 40 and 8192 and sealed like 'v1.%'),
  updated_at timestamptz not null default now()
);

-- One-shot gate for a single paid account verification, with no recurring allowance.
create table judith_x_private.verification_grant (
  owner_id uuid primary key references auth.users(id) on delete cascade,
  expires_at timestamptz not null
);

alter table judith_x_private.oauth_state enable row level security;
alter table judith_x_private.connection enable row level security;
alter table judith_x_private.verification_grant enable row level security;
revoke all on all tables in schema judith_x_private from public, anon, authenticated;
grant select,insert,update,delete on all tables in schema judith_x_private to service_role;

create function judith_x_private.is_owner(p_owner uuid)
returns boolean language sql stable security invoker set search_path='' as $$
  select exists (select 1 from public.business_members m
    where m.user_id=p_owner and m.business_id='87889eaf-f865-4e3a-8f9a-cd01db483e0e' and m.role='owner')
$$;
revoke execute on function judith_x_private.is_owner(uuid) from public, anon, authenticated;
grant execute on function judith_x_private.is_owner(uuid) to service_role;

create function public.judith_x_state_start(p_owner uuid,p_hash text,p_verifier text)
returns boolean language sql security invoker set search_path='' as $$
  insert into judith_x_private.oauth_state(owner_id,state_hash,verifier)
  select p_owner,p_hash,p_verifier
  where judith_x_private.is_owner(p_owner)
    and exists(select 1 from judith_x_private.verification_grant g where g.owner_id=p_owner and g.expires_at>now())
  on conflict(owner_id) do update set
    state_hash=excluded.state_hash, verifier=excluded.verifier, expires_at=now()+interval '5 minutes', consumed=false
  returning true
$$;

create function public.judith_x_state_take(p_owner uuid,p_hash text)
returns table(verifier text,expires_at timestamptz) language sql security invoker set search_path='' as $$
  update judith_x_private.oauth_state s set consumed=true
  where s.owner_id=p_owner and s.state_hash=p_hash and s.expires_at>now() and not s.consumed
    and judith_x_private.is_owner(p_owner)
  returning s.verifier,s.expires_at
$$;

create function public.judith_x_verification_gate(p_owner uuid,p_consume boolean)
returns boolean language plpgsql security invoker set search_path='' as $$
begin
  if not judith_x_private.is_owner(p_owner) then return false; end if;
  if p_consume then
    delete from judith_x_private.verification_grant g where g.owner_id=p_owner and g.expires_at>now();
    return found;
  end if;
  return exists(select 1 from judith_x_private.verification_grant g where g.owner_id=p_owner and g.expires_at>now());
end;
$$;

create function public.judith_x_connection_save(p_owner uuid,p_hash text,p_x_id text,p_handle text,p_sealed text)
returns boolean language plpgsql security invoker set search_path='' as $$
begin
  if not judith_x_private.is_owner(p_owner) then return false; end if;
  delete from judith_x_private.oauth_state s
  where s.owner_id=p_owner and s.state_hash=p_hash and s.consumed and s.expires_at>now();
  if not found then return false; end if;
  insert into judith_x_private.connection as c(owner_id,x_user_id,handle,sealed)
  values(p_owner,p_x_id,p_handle,p_sealed)
  on conflict(singleton) do update set handle=excluded.handle,sealed=excluded.sealed,updated_at=now()
    where c.owner_id=excluded.owner_id and c.x_user_id=excluded.x_user_id;
  return found;
end;
$$;

create function public.judith_x_connection_status(p_owner uuid)
returns table(x_user_id text,handle text) language sql security invoker set search_path='' as $$
  select c.x_user_id,c.handle from judith_x_private.connection c
  where c.owner_id=p_owner and judith_x_private.is_owner(p_owner)
$$;

revoke all on function public.judith_x_state_start(uuid,text,text),public.judith_x_state_take(uuid,text),
  public.judith_x_verification_gate(uuid,boolean),public.judith_x_connection_save(uuid,text,text,text,text),
  public.judith_x_connection_status(uuid) from public,anon,authenticated;
grant execute on function public.judith_x_state_start(uuid,text,text),public.judith_x_state_take(uuid,text),
  public.judith_x_verification_gate(uuid,boolean),public.judith_x_connection_save(uuid,text,text,text,text),
  public.judith_x_connection_status(uuid) to service_role;

-- A callback cannot carry the Pilot bearer. Resolve the owner through the
-- non-public one-use state created by an already authenticated owner.
create function public.judith_x_callback_owner(p_hash text)
returns uuid language sql stable security invoker set search_path='' as $$
  select s.owner_id from judith_x_private.oauth_state s
  where s.state_hash=p_hash and s.expires_at>now() and not s.consumed
    and judith_x_private.is_owner(s.owner_id)
$$;
revoke all on function public.judith_x_callback_owner(text) from public,anon,authenticated;
grant execute on function public.judith_x_callback_owner(text) to service_role;
