-- Isolated Friedrichpark operations commissioned by the owner. Never expose a credential to a caller.
create table friedrich_google_private.park_jobs(
  job_id uuid primary key default gen_random_uuid(),
  action text not null check(action in ('posts','publish','edit_preview','edit','profile','profile_preview','profile_edit')),
  payload jsonb not null default '{}'::jsonb check(jsonb_typeof(payload)='object' and length(payload::text)<=6000),
  state text not null default 'queued' check(state in ('queued','running','done')),
  result jsonb check(length(result::text)<=24000),
  created_at timestamptz not null default clock_timestamp()
);
alter table friedrich_google_private.park_jobs enable row level security;
revoke all on friedrich_google_private.park_jobs from public,anon,authenticated,service_role;

create table friedrich_google_private.park_days(day date primary key);
alter table friedrich_google_private.park_days enable row level security;
revoke all on friedrich_google_private.park_days from public,anon,authenticated,service_role;

create function public.friedrichpark_claim_today(p_owner uuid)
returns boolean language plpgsql security definer set search_path='' as $$
begin
 if not exists(
   select 1 from public.business_members b
   where b.user_id=p_owner and b.role='owner'
   and b.business_id='6a5484d1-daf6-4263-897d-24cdf536aa29'
 ) then return false; end if;
 insert into friedrich_google_private.park_days(day)
 values((now() at time zone 'Europe/Vienna')::date) on conflict do nothing;
 return found;
end;
$$;
revoke all on function public.friedrichpark_claim_today(uuid) from public,anon,authenticated;
grant execute on function public.friedrichpark_claim_today(uuid) to service_role;

do $$
begin
 if not exists(select 1 from vault.secrets where name='friedrichpark_direct_job_key') then
   perform vault.create_secret(encode(extensions.gen_random_bytes(32),'hex'),'friedrichpark_direct_job_key','Friedrichpark-only internal job authentication, never exported');
 end if;
end $$;

create function friedrich_google_private.dispatch_park(p_action text,p_payload jsonb default '{}'::jsonb)
returns uuid language plpgsql security invoker set search_path='' as $$
declare j uuid; token text;
begin
 select decrypted_secret into strict token from vault.decrypted_secrets where name='friedrichpark_direct_job_key';
 insert into friedrich_google_private.park_jobs(action,payload)
 values(p_action,p_payload) returning job_id into j;
 perform net.http_post(
   url:='https://sjnwfwcpgwsavygewwzb.supabase.co/functions/v1/google-business-profile-oauth',
   body:=jsonb_build_object('job_id',j),
   headers:=jsonb_build_object('content-type','application/json','x-friedrichpark-job',token),
   timeout_milliseconds:=45000
 );
 return j;
end;
$$;
revoke all on function friedrich_google_private.dispatch_park(text,jsonb) from public,anon,authenticated,service_role;

create function public.friedrichpark_take_job(p_id uuid,p_token text)
returns table(owner_id uuid,action text,payload jsonb)
language plpgsql security definer set search_path='' as $$
declare uid uuid;
begin
 if p_token is null or p_token !~ '^[a-f0-9]{64}$' or not exists(
   select 1 from vault.decrypted_secrets
   where name='friedrichpark_direct_job_key'
   and extensions.digest(decrypted_secret,'sha256')=extensions.digest(p_token,'sha256')
 ) then return; end if;
 select c.owner_id into uid from friedrich_google_private.connection c
 where c.singleton and exists(select 1 from public.business_members b
 where b.user_id=c.owner_id and b.role='owner' and b.business_id='6a5484d1-daf6-4263-897d-24cdf536aa29');
 if uid is null then return; end if;
 return query update friedrich_google_private.park_jobs j set state='running'
 where j.job_id=p_id and j.state='queued' and j.created_at>now()-interval '10 minutes'
 returning uid,j.action,j.payload;
end;
$$;
revoke all on function public.friedrichpark_take_job(uuid,text) from public,anon,authenticated;
grant execute on function public.friedrichpark_take_job(uuid,text) to service_role;

create function public.friedrichpark_finish_job(p_id uuid,p_result jsonb)
returns boolean language plpgsql security definer set search_path='' as $$
begin
 update friedrich_google_private.park_jobs j set state='done',result=p_result,payload='{}'::jsonb
 where j.job_id=p_id and j.state='running' and j.created_at>now()-interval '10 minutes';
 return found;
end;
$$;
revoke all on function public.friedrichpark_finish_job(uuid,jsonb) from public,anon,authenticated;
grant execute on function public.friedrichpark_finish_job(uuid,jsonb) to service_role;
