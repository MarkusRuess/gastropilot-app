-- Private OAuth handshake and credentials. No client-side grants.
create table if not exists public.social_meta_sessions (
  state_hash text primary key,
  business_id uuid not null references public.businesses(id),
  user_id uuid not null,
  expires_at timestamptz not null,
  consumed_at timestamptz,
  candidates jsonb,
  created_at timestamptz not null default now()
);
create table if not exists public.social_meta_credentials (
  channel_id uuid primary key references public.social_channels(id) on delete cascade,
  business_id uuid not null references public.businesses(id),
  encrypted_token text not null,
  page_id text not null,
  updated_at timestamptz not null default now(),
  foreign key (business_id, channel_id) references public.social_channels(business_id,id)
);
alter table public.social_meta_sessions enable row level security;
alter table public.social_meta_credentials enable row level security;
revoke all on public.social_meta_sessions,public.social_meta_credentials from public,anon,authenticated;

-- A state can be exchanged exactly once, even with concurrent callbacks.
create or replace function public.claim_social_meta_state(p_hash text,p_business uuid,p_user uuid)
returns boolean language plpgsql security invoker set search_path = public as $$
begin
  update public.social_meta_sessions set consumed_at = now()
  where state_hash=p_hash and business_id=p_business and user_id=p_user
    and consumed_at is null and expires_at>now();
  return found;
end $$;
revoke all on function public.claim_social_meta_state(text,uuid,uuid) from public,anon,authenticated;
grant execute on function public.claim_social_meta_state(text,uuid,uuid) to service_role;
