begin;
create table public.social_tiktok_states (
  state_hash text primary key check (state_hash ~ '^[0-9a-f]{64}$'),
  business_id uuid not null references public.businesses(id) on delete cascade,
  user_id uuid not null,
  expires_at timestamptz not null
);
create index social_tiktok_state_expiry on public.social_tiktok_states (expires_at);
create table public.social_tiktok_connections (
  business_id uuid primary key references public.businesses(id) on delete cascade,
  open_id text not null,
  username text not null check (username = 'judithunddietorten'),
  encrypted_tokens text not null,
  access_until timestamptz not null,
  refresh_until timestamptz not null,
  revision uuid not null default gen_random_uuid(),
  refresh_lock_until timestamptz,
  updated_at timestamptz not null default now()
);
alter table public.social_tiktok_states enable row level security;
alter table public.social_tiktok_connections enable row level security;
revoke all on public.social_tiktok_states, public.social_tiktok_connections from public, anon, authenticated;
grant select, insert, delete on public.social_tiktok_states to service_role;
grant select, insert, update, delete on public.social_tiktok_connections to service_role;
commit;
