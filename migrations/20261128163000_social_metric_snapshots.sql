create table if not exists public.social_metric_snapshots (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  provider text not null check (provider in ('instagram','google_analytics4','google_search_console','google_business_profile','meta_monetization')),
  period_start date not null,
  period_end date not null,
  fetched_at timestamptz not null default now(),
  source_label text not null,
  data jsonb not null check (jsonb_typeof(data) = 'object'),
  created_at timestamptz not null default now(),
  constraint social_metric_snapshots_period_order check (period_end >= period_start),
  unique (business_id, provider, period_start, period_end)
);

create index if not exists social_metric_snapshots_business_fetched_idx
  on public.social_metric_snapshots (business_id, fetched_at desc);

alter table public.social_metric_snapshots enable row level security;
revoke all on public.social_metric_snapshots from public, anon, authenticated;
