-- Draft only. No UI, scheduler or production publisher is wired to this ledger.
create table judith_meta_private.publication_claims (
  digest text primary key check (digest ~ '^[A-Za-z0-9_-]{43}$'),
  owner_id uuid not null references auth.users(id),
  mode text not null check (mode in ('facebook_photo','facebook_story','instagram_photo','instagram_story')),
  claimed_at timestamptz not null default now(),
  receipt text unique check (receipt ~ '^[0-9]{8,30}(_[0-9]{8,30})?$')
);
alter table judith_meta_private.publication_claims enable row level security;
revoke all on judith_meta_private.publication_claims from public, anon, authenticated;
grant select,insert,update on judith_meta_private.publication_claims to service_role;
create function public.judith_meta_claim_publication(p_owner uuid,p_digest text,p_mode text,p_receipt text default null)
returns text language plpgsql security invoker set search_path='' as $$
begin
  if not exists(
    select 1 from public.business_members m join judith_meta_private.connection c on c.owner_id=m.user_id
    where m.user_id=p_owner and m.business_id='87889eaf-f865-4e3a-8f9a-cd01db483e0e' and m.role='owner'
  ) then raise insufficient_privilege; end if;
  if p_receipt is not null then
    update judith_meta_private.publication_claims
      set receipt=p_receipt
      where digest=p_digest and mode=p_mode and owner_id=p_owner and receipt is null;
    return case when found then 'recorded' else 'unknown' end;
  end if;
  insert into judith_meta_private.publication_claims(digest,owner_id,mode) values(p_digest,p_owner,p_mode)
    on conflict(digest) do nothing;
  if found then return 'claimed'; end if;
  return case when exists(select 1 from judith_meta_private.publication_claims where digest=p_digest and receipt is not null)
    then 'already_claimed' else 'unknown' end;
end
$$;
revoke all on function public.judith_meta_claim_publication(uuid,text,text,text) from public,anon,authenticated;
grant execute on function public.judith_meta_claim_publication(uuid,text,text,text) to service_role;
