-- Zero-cost WordPress RSS discovery for GastroPilot Social.
create extension if not exists pg_cron with schema pg_catalog;
create extension if not exists pg_net with schema extensions;

create table if not exists public.social_sources (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null unique references public.businesses(id) on delete cascade,
  website_url text not null,
  feed_url text not null,
  enabled boolean not null default true,
  last_checked_at timestamptz,
  last_error text,
  created_at timestamptz not null default now(),
  constraint social_sources_allowed_site check (
    (website_url = 'https://judithwalli.at' and feed_url = 'https://judithwalli.at/feed/')
    or
    (website_url = 'https://dasfriedrich.at' and feed_url = 'https://dasfriedrich.at/feed/')
  )
);
alter table public.social_sources enable row level security;
drop policy if exists social_sources_member_read on public.social_sources;
create policy social_sources_member_read on public.social_sources for select to authenticated
  using (private.is_business_member(business_id));

alter table public.social_posts add column if not exists source_url text;
alter table public.social_posts add column if not exists source_image_url text;
alter table public.social_posts add column if not exists source_published_at timestamptz;
create unique index if not exists social_posts_source_once
  on public.social_posts (business_id, source_url) where source_url is not null;

insert into public.social_sources (business_id,website_url,feed_url)
select id,'https://dasfriedrich.at','https://dasfriedrich.at/feed/'
from public.businesses where name ilike '%friedrich%'
on conflict (business_id) do nothing;
insert into public.social_sources (business_id,website_url,feed_url)
select id,'https://judithwalli.at','https://judithwalli.at/feed/'
from public.businesses where name ilike '%judith%'
on conflict (business_id) do nothing;

do $$
begin
  if not exists (select 1 from vault.secrets where name='social_feed_cron_token') then
    perform vault.create_secret(
      replace(gen_random_uuid()::text || gen_random_uuid()::text,'-',''),
      'social_feed_cron_token',
      'Restricted trigger token for Social RSS polling; permits feed scan only'
    );
  end if;
end $$;

create or replace function public.verify_social_feed_scheduler_secret(candidate text)
returns boolean language sql stable security definer set search_path = ''
as $$
  select coalesce(
    candidate is not null
    and length(candidate) >= 60
    and candidate = (select decrypted_secret from vault.decrypted_secrets where name='social_feed_cron_token'),
    false
  );
$$;
revoke all on function public.verify_social_feed_scheduler_secret(text) from public, anon, authenticated;
grant execute on function public.verify_social_feed_scheduler_secret(text) to service_role;

do $$
declare existing_job record;
begin
  for existing_job in select jobid from cron.job where jobname='social-website-feed-poll' loop
    perform cron.unschedule(existing_job.jobid);
  end loop;
end $$;
select cron.schedule(
  'social-website-feed-poll',
  '0 */6 * * *',
  $job$
  select net.http_post(
    url:='https://sjnwfwcpgwsavygewwzb.supabase.co/functions/v1/social-zentrale',
    headers:=jsonb_build_object(
      'Content-Type','application/json',
      'apikey','sb_publishable__tucXG-IQGUhibMqMSUzCw_5RnH_sbQ',
      'X-Social-Scheduler-Secret',(select decrypted_secret from vault.decrypted_secrets where name='social_feed_cron_token')
    ),
    body:=jsonb_build_object('action','scheduled_feed_scan'),
    timeout_milliseconds:=60000
  );
  $job$
);
