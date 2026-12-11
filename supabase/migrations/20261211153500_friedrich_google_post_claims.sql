create table friedrich_google_private.post_claims (
  fingerprint text primary key check (fingerprint ~ '^[A-Za-z0-9_-]{43}$'),
  owner_id uuid not null references auth.users(id) on delete cascade,
  state text not null default 'claimed' check(state in ('claimed','accepted','denied','uncertain')),
  created_at timestamptz not null default now()
);
alter table friedrich_google_private.post_claims enable row level security;
revoke all on friedrich_google_private.post_claims from public, anon, authenticated;
grant select,insert,update on friedrich_google_private.post_claims to service_role;
create function public.friedrich_google_post_claim(p_owner uuid,p_hash text)
returns text language plpgsql security invoker set search_path='' as $$
begin
  if not exists(select 1 from public.business_members m where m.user_id=p_owner and m.business_id='6a5484d1-daf6-4263-897d-24cdf536aa29' and m.role='owner')
     or not exists(select 1 from friedrich_google_private.connection c where c.owner_id=p_owner) then
    raise insufficient_privilege;
  end if;
  insert into friedrich_google_private.post_claims(fingerprint,owner_id) values(p_hash,p_owner)
    on conflict(fingerprint) do nothing;
  if found then return 'claimed'; end if;
  return 'duplicate';
end
$$;
create function public.friedrich_google_post_result(p_owner uuid,p_hash text,p_state text)
returns void language sql security invoker set search_path='' as $$
  update friedrich_google_private.post_claims c set state=p_state
  where c.owner_id=p_owner and c.fingerprint=p_hash and c.state='claimed'
    and p_state in ('accepted','denied','uncertain')
$$;
revoke all on function public.friedrich_google_post_claim(uuid,text),public.friedrich_google_post_result(uuid,text,text) from public,anon,authenticated;
grant execute on function public.friedrich_google_post_claim(uuid,text),public.friedrich_google_post_result(uuid,text,text) to service_role;
