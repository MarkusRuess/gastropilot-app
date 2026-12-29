\set ON_ERROR_STOP on
-- Runs ONLY in clean disposable CI PostgreSQL, never on live data.
create role anon;
create role authenticated;
create role service_role bypassrls;
create schema auth;
create table auth.users(id uuid primary key);
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
grant usage on schema auth to authenticated,service_role,anon;
grant execute on function auth.uid() to authenticated,service_role;
create table public.businesses(id uuid primary key);
create table public.business_members(business_id uuid,user_id uuid,role text);
grant select on public.business_members to authenticated, service_role;
insert into auth.users values ('11111111-1111-4111-8111-111111111111'),('22222222-2222-4222-8222-222222222222');
insert into public.businesses values ('73a12601-2f9c-41cc-abd9-dd5e25c1da4d'),('22222222-2222-4222-8222-222222222222');
insert into public.business_members values ('73a12601-2f9c-41cc-abd9-dd5e25c1da4d','11111111-1111-4111-8111-111111111111','owner'),('22222222-2222-4222-8222-222222222222','22222222-2222-4222-8222-222222222222','owner');
\ir ../../supabase/migrations/20261228071229_markus_customer_pilot_owner_only.sql
\ir ../../supabase/migrations/20261229105411_markus_website_check_intake.sql
do $$ begin
 if has_table_privilege('anon','public.markus_website_check_requests','SELECT') or has_table_privilege('anon','public.markus_website_check_requests','INSERT') then raise exception 'anonymous table access'; end if;
 if has_function_privilege('anon','public.markus_website_check_intake(text,text,text,text,text)','EXECUTE') or has_function_privilege('authenticated','public.markus_website_check_intake(text,text,text,text,text)','EXECUTE') then raise exception 'untrusted RPC access'; end if;
 if has_column_privilege('authenticated','public.markus_website_check_requests','contact_email','UPDATE') then raise exception 'owner can rewrite consent contact'; end if;
end $$;
insert into public.markus_customer_leads(business_id,owner_user_id,company,website,domain,source_url,observation,recommendations,stage,permission)
 values('73a12601-2f9c-41cc-abd9-dd5e25c1da4d','11111111-1111-4111-8111-111111111111','Alte Recherche','https://example.org/','example.org','https://example.org/','Vorherige Recherche','Vorherige Empfehlung','research','withdrawn');
set role service_role;
do $$
declare v text; n int;
begin
 v:=public.markus_website_check_intake('Test Firma','https://www.example.org/','example.org','office@example.org','website-check-contact-v1');
 if v<>'accepted' then raise exception 'first request %',v; end if;
 v:=public.markus_website_check_intake('Test Firma','https://www.example.org/','example.org','office@example.org','website-check-contact-v1');
 if v<>'accepted' then raise exception 'duplicate response %',v; end if;
 if (select count(*) from public.markus_website_check_requests)<>1 then raise exception 'duplicate request'; end if;
 if (select count(*) from public.markus_customer_leads)<>1 then raise exception 'duplicate lead'; end if;
 if not exists(select 1 from public.markus_customer_leads where stage='inbound' and permission='withdrawn' and observation='Vorherige Recherche') then raise exception 'source data or marketing withdrawal changed'; end if;
 v:=public.markus_website_check_intake('New','https://new-example.org/','new-example.org','office@new-example.org','website-check-contact-v1');
 if v<>'accepted' then raise exception 'new lead %',v; end if;
 if not exists(select 1 from public.markus_customer_leads where domain='new-example.org' and stage='inbound' and permission='unknown') then raise exception 'new lead not pending or advertising consent inferred'; end if;
 for n in 2..3 loop
  v:=public.markus_website_check_intake('Test Firma','https://example.org/','example.org','other'||n||'@example.org','website-check-contact-v1');
  if v<>'accepted' then raise exception 'allowed domain request %',v; end if;
 end loop;
 v:=public.markus_website_check_intake('Test Firma','https://example.org/','example.org','fourth@example.org','website-check-contact-v1');
 if v<>'unavailable' then raise exception 'domain limit not enforced'; end if;
 v:=public.markus_website_check_intake('Test Firma','https://bad-consent.org/','bad-consent.org','office@bad-consent.org','advertising');
 if v<>'invalid' then raise exception 'consent rejected incorrectly'; end if;
 for n in 1..11 loop
  v:=public.markus_website_check_intake('Test Firma','https://rate'||n||'.example.org/','rate'||n||'.example.org','office@rate'||n||'.example.org','website-check-contact-v1');
  if v<>'accepted' then raise exception 'under rate limit request %',v; end if;
 end loop;
 v:=public.markus_website_check_intake('Test Firma','https://hourly.example.org/','hourly.example.org','office@hourly.example.org','website-check-contact-v1');
 if v<>'unavailable' then raise exception 'hourly limit not enforced'; end if;
end $$;
reset role;
set role authenticated;
select set_config('request.jwt.claim.sub','22222222-2222-4222-8222-222222222222',false);
do $$ begin
 if (select count(*) from public.markus_website_check_requests)<>0 then raise exception 'cross-tenant request disclosure'; end if;
 delete from public.markus_website_check_requests;
 if found then raise exception 'cross-tenant request erasure'; end if;
end $$;
select set_config('request.jwt.claim.sub','11111111-1111-4111-8111-111111111111',false);
do $$ begin
 if (select count(*) from public.markus_website_check_requests)<>15 then raise exception 'owner request visibility'; end if;
 update public.markus_website_check_requests set status='draft_ready',report_draft='Nur interner Testbericht' where domain='example.org' and contact_email='office@example.org';
 if not exists(select 1 from public.markus_website_check_requests where status='draft_ready' and report_draft='Nur interner Testbericht') then raise exception 'owner draft update missing'; end if;
 delete from public.markus_website_check_requests where domain='example.org' and contact_email='office@example.org';
 if not found or exists(select 1 from public.markus_website_check_requests where domain='example.org' and contact_email='office@example.org') then raise exception 'owner erasure failed'; end if;
 if not exists(select 1 from public.markus_customer_leads where domain='example.org' and permission='withdrawn') then raise exception 'related older lead must remain unchanged'; end if;
end $$;
reset role;
