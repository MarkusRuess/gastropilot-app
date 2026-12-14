create schema if not exists judith_meta_private;
revoke all on schema judith_meta_private from public, anon, authenticated;
grant usage on schema judith_meta_private to service_role;
create table judith_meta_private.oauth_state (
  owner_id uuid primary key references auth.users(id) on delete cascade,
  state_hash text not null unique check (state_hash ~ '^[A-Za-z0-9_-]{43}$'),
  verifier text not null check (verifier ~ '^[A-Za-z0-9_-]{43}$'),
  taken boolean not null default false,
  expires_at timestamptz not null default (now()+interval '10 minutes')
);
create table judith_meta_private.connection (
  singleton boolean primary key default true check(singleton),
  owner_id uuid not null references auth.users(id) on delete cascade,
  sealed_token text not null check (length(sealed_token) between 40 and 8192),
  connected_at timestamptz not null default now()
);
alter table judith_meta_private.oauth_state enable row level security;
alter table judith_meta_private.connection enable row level security;
revoke all on all tables in schema judith_meta_private from public, anon, authenticated;
grant select,insert,update,delete on all tables in schema judith_meta_private to service_role;
create function public.judith_meta_state_start(p_owner uuid,p_hash text,p_verifier text)
returns boolean language sql security invoker set search_path='' as $$
  insert into judith_meta_private.oauth_state(owner_id,state_hash,verifier)
  select p_owner,p_hash,p_verifier
  where exists(select 1 from public.business_members m where m.user_id=p_owner and m.business_id='87889eaf-f865-4e3a-8f9a-cd01db483e0e' and m.role='owner')
  on conflict(owner_id) do update set state_hash=excluded.state_hash,verifier=excluded.verifier,taken=false,expires_at=now()+interval '10 minutes'
  returning true
$$;
create function public.judith_meta_state_take(p_hash text)
returns table(owner_id uuid,verifier text) language sql security invoker set search_path='' as $$
  update judith_meta_private.oauth_state s set taken=true
  where s.state_hash=p_hash and not s.taken and s.expires_at>now() and exists(
    select 1 from public.business_members m where m.user_id=s.owner_id and m.business_id='87889eaf-f865-4e3a-8f9a-cd01db483e0e' and m.role='owner'
  ) returning s.owner_id,s.verifier
$$;
create function public.judith_meta_connection(p_owner uuid,p_action text,p_sealed text default null,p_state_hash text default null)
returns text language plpgsql security invoker set search_path='' as $$
declare found_seal text;
begin
  if not exists(select 1 from public.business_members m where m.user_id=p_owner and m.business_id='87889eaf-f865-4e3a-8f9a-cd01db483e0e' and m.role='owner') then
    raise insufficient_privilege;
  end if;
  if p_action='save' then
    delete from judith_meta_private.oauth_state where owner_id=p_owner and state_hash=p_state_hash and taken and expires_at>now();
    if not found then return 'stale'; end if;
    insert into judith_meta_private.connection(owner_id,sealed_token) values(p_owner,p_sealed)
    on conflict(singleton) do update set owner_id=excluded.owner_id,sealed_token=excluded.sealed_token,connected_at=now();
    return 'saved';
  elsif p_action='remove' then
    delete from judith_meta_private.connection where owner_id=p_owner;
    delete from judith_meta_private.oauth_state where owner_id=p_owner;
    return 'removed';
  elsif p_action='read' then
    select c.sealed_token into found_seal from judith_meta_private.connection c where c.owner_id=p_owner;
    return found_seal;
  end if;
  raise invalid_parameter_value;
end
$$;
revoke all on function public.judith_meta_state_start(uuid,text,text),public.judith_meta_state_take(text),public.judith_meta_connection(uuid,text,text,text) from public,anon,authenticated;
grant execute on function public.judith_meta_state_start(uuid,text,text),public.judith_meta_state_take(text),public.judith_meta_connection(uuid,text,text,text) to service_role;

