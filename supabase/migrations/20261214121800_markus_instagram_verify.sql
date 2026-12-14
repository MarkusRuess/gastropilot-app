create schema if not exists markus_ig_verify_private;
revoke all on schema markus_ig_verify_private from public, anon, authenticated;
grant usage on schema markus_ig_verify_private to service_role;
create table markus_ig_verify_private.oauth_state (
  owner_id uuid primary key references auth.users(id) on delete cascade,
  state_hash text not null unique check (state_hash ~ '^[a-f0-9]{64}$'),
  verifier text not null check (verifier ~ '^[a-f0-9]{64}$'),
  taken boolean not null default false,
  expires_at timestamptz not null default (now()+interval '10 minutes')
);
create table markus_ig_verify_private.connection (
  singleton boolean primary key default true check(singleton),
  owner_id uuid not null references auth.users(id) on delete cascade,
  sealed_token text not null check (length(sealed_token) between 40 and 12000),
  connected_at timestamptz not null default now()
);
alter table markus_ig_verify_private.oauth_state enable row level security;
alter table markus_ig_verify_private.connection enable row level security;
revoke all on all tables in schema markus_ig_verify_private from public, anon, authenticated;
grant select,insert,update,delete on all tables in schema markus_ig_verify_private to service_role;
create function public.markus_ig_verify_state_start(p_owner uuid,p_hash text,p_verifier text)
returns boolean language sql security invoker set search_path='' as $$
  insert into markus_ig_verify_private.oauth_state(owner_id,state_hash,verifier)
  select p_owner,p_hash,p_verifier
  where exists(select 1 from auth.users u where u.id=p_owner)
  on conflict(owner_id) do update set state_hash=excluded.state_hash,verifier=excluded.verifier,taken=false,expires_at=now()+interval '10 minutes'
  returning true
$$;
create function public.markus_ig_verify_state_take(p_hash text)
returns table(owner_id uuid,verifier text) language sql security invoker set search_path='' as $$
  update markus_ig_verify_private.oauth_state s set taken=true
  where s.state_hash=p_hash and not s.taken and s.expires_at>now() and exists(
    select 1 from auth.users u where u.id=s.owner_id
  ) returning s.owner_id,s.verifier
$$;
create function public.markus_ig_verify_connection(p_owner uuid,p_action text,p_sealed text default null,p_state_hash text default null)
returns text language plpgsql security invoker set search_path='' as $$
declare found_seal text;
begin
  if not exists(select 1 from auth.users u where u.id=p_owner) then
    raise insufficient_privilege;
  end if;
  if p_action='save' then
    delete from markus_ig_verify_private.oauth_state where owner_id=p_owner and state_hash=p_state_hash and taken and expires_at>now();
    if not found then return 'stale'; end if;
    insert into markus_ig_verify_private.connection(owner_id,sealed_token) values(p_owner,p_sealed)
    on conflict(singleton) do update set owner_id=excluded.owner_id,sealed_token=excluded.sealed_token,connected_at=now();
    return 'saved';
  elsif p_action='remove' then
    delete from markus_ig_verify_private.connection where owner_id=p_owner;
    delete from markus_ig_verify_private.oauth_state where owner_id=p_owner;
    return 'removed';
  elsif p_action='read' then
    select c.sealed_token into found_seal from markus_ig_verify_private.connection c where c.owner_id=p_owner;
    return found_seal;
  end if;
  raise invalid_parameter_value;
end
$$;
revoke all on function public.markus_ig_verify_state_start(uuid,text,text),public.markus_ig_verify_state_take(text),public.markus_ig_verify_connection(uuid,text,text,text) from public,anon,authenticated;
grant execute on function public.markus_ig_verify_state_start(uuid,text,text),public.markus_ig_verify_state_take(text),public.markus_ig_verify_connection(uuid,text,text,text) to service_role;

