-- Privileged website intake for Markus only; browser never accesses tables.
-- Contact request for this free check is not consent for advertising.
create table public.markus_website_check_requests (
 id uuid primary key default gen_random_uuid(),
 business_id uuid not null default '73a12601-2f9c-41cc-abd9-dd5e25c1da4d'::uuid references public.businesses(id) on delete restrict,
 owner_user_id uuid not null references auth.users(id) on delete restrict,
 lead_id uuid not null references public.markus_customer_leads(id) on delete restrict,
 company text not null check (char_length(btrim(company)) between 1 and 150),
 website text not null check (char_length(website) between 9 and 500 and website ~ '^https?://'),
 domain text not null check (char_length(domain) between 3 and 253 and domain ~ '^[a-z0-9][a-z0-9.-]+$'),
 contact_email text not null check (char_length(contact_email) between 5 and 254 and contact_email=lower(contact_email) and contact_email ~ '^[^[:space:]@]+@[^[:space:]@]+[.][^[:space:]@]+$'),
 consent_version text not null check (consent_version='website-check-contact-v1'),
 consent_at timestamptz not null default now(),
 received_at timestamptz not null default now(),
 status text not null default 'pending_review' check (status in ('pending_review','draft_ready','closed')),
 report_draft text not null default '' check (char_length(report_draft)<=10000),
 updated_at timestamptz not null default now(),
 constraint markus_website_check_scope check (business_id='73a12601-2f9c-41cc-abd9-dd5e25c1da4d'::uuid),
 unique (business_id,domain,contact_email)
);
alter table public.markus_website_check_requests enable row level security;
revoke all on public.markus_website_check_requests from public, anon, authenticated;
grant select,delete on public.markus_website_check_requests to authenticated;
grant update (status,report_draft,updated_at) on public.markus_website_check_requests to authenticated;
grant select,insert,update,delete on public.markus_website_check_requests to service_role;
create policy markus_website_check_owner_select on public.markus_website_check_requests
 for select to authenticated using ((select auth.uid())=owner_user_id and exists (
 select 1 from public.business_members m where m.user_id=(select auth.uid()) and m.business_id=markus_website_check_requests.business_id and m.role='owner'));
create policy markus_website_check_owner_update on public.markus_website_check_requests
 for update to authenticated using ((select auth.uid())=owner_user_id and exists (
 select 1 from public.business_members m where m.user_id=(select auth.uid()) and m.business_id=markus_website_check_requests.business_id and m.role='owner'))
 with check ((select auth.uid())=owner_user_id and exists (
 select 1 from public.business_members m where m.user_id=(select auth.uid()) and m.business_id=markus_website_check_requests.business_id and m.role='owner'));
create policy markus_website_check_owner_delete on public.markus_website_check_requests
 for delete to authenticated using ((select auth.uid())=owner_user_id and exists (
 select 1 from public.business_members m where m.user_id=(select auth.uid()) and m.business_id=markus_website_check_requests.business_id and m.role='owner'));
create index markus_webcheck_owner_status_idx on public.markus_website_check_requests(owner_user_id,status,received_at desc);
create index markus_webcheck_received_idx on public.markus_website_check_requests(received_at);
create index markus_webcheck_email_idx on public.markus_website_check_requests(contact_email,received_at);

-- No SECURITY DEFINER: only the trusted edge service account may call this.
create function public.markus_website_check_intake(
 p_company text, p_website text, p_domain text, p_contact_email text, p_consent_version text
) returns text
language plpgsql security invoker set search_path=''
as $$
declare
 v_business constant uuid := '73a12601-2f9c-41cc-abd9-dd5e25c1da4d';
 v_owner uuid;
 v_lead public.markus_customer_leads%rowtype;
 v_now timestamptz := clock_timestamp();
begin
 if p_consent_version is distinct from 'website-check-contact-v1' or
    p_company is null or char_length(btrim(p_company)) not between 1 and 150 or
    p_website is null or char_length(p_website) not between 9 and 500 or p_website !~ '^https?://' or
    p_domain is null or char_length(p_domain) not between 3 and 253 or p_domain !~ '^[a-z0-9][a-z0-9.-]+$' or
    p_contact_email is null or char_length(p_contact_email) not between 5 and 254 or p_contact_email<>lower(p_contact_email) or
    p_contact_email !~ '^[^[:space:]@]+@[^[:space:]@]+[.][^[:space:]@]+$'
 then return 'invalid'; end if;

 -- Serialize acceptance and limits. Duplicate requests return the same response
 -- without producing duplicate contact data or new lead records.
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('markus-website-check-intake-v1',0));
 if exists(select 1 from public.markus_website_check_requests where business_id=v_business and domain=p_domain and contact_email=p_contact_email) then
   return 'accepted';
 end if;
 if (select count(*) from public.markus_website_check_requests where business_id=v_business and received_at>=v_now-interval '1 hour')>=15 or
    (select count(*) from public.markus_website_check_requests where business_id=v_business and received_at>=v_now-interval '24 hours')>=60 or
    (select count(*) from public.markus_website_check_requests where business_id=v_business and domain=p_domain and received_at>=v_now-interval '24 hours')>=3 or
    (select count(*) from public.markus_website_check_requests where business_id=v_business and contact_email=p_contact_email and received_at>=v_now-interval '24 hours')>=3
 then return 'unavailable'; end if;

 -- Fail closed unless exactly one Markus owner is configured.
 select m.user_id into strict v_owner from public.business_members m where m.business_id=v_business and m.role='owner';
 insert into public.markus_customer_leads
   (business_id,owner_user_id,company,website,domain,source_url,observation,recommendations,stage)
 values
   (v_business,v_owner,p_company,p_website,p_domain,'https://markusruess.at/website-check/',
    'Website-Check durch Interessenten angefragt; Angaben noch nicht überprüft.',
    'Noch kein Check; Ergebnis wird nach Prüfung ergänzt.','inbound')
 on conflict (business_id,domain) do nothing;
 select * into strict v_lead from public.markus_customer_leads where business_id=v_business and domain=p_domain;
 if v_lead.owner_user_id<>v_owner then raise exception 'owner_mismatch'; end if;

 -- Preserve prior research and any withdrawn/unknown marketing permission.
 if v_lead.stage='research' then
   update public.markus_customer_leads set stage='inbound',updated_at=v_now where id=v_lead.id and owner_user_id=v_owner and business_id=v_business and stage='research';
 end if;
 insert into public.markus_website_check_requests
   (business_id,owner_user_id,lead_id,company,website,domain,contact_email,consent_version,consent_at,received_at)
 values
   (v_business,v_owner,v_lead.id,p_company,p_website,p_domain,p_contact_email,p_consent_version,v_now,v_now);
 return 'accepted';
exception when no_data_found or too_many_rows then
 return 'unavailable';
end;
$$;
revoke all on function public.markus_website_check_intake(text,text,text,text,text) from public,anon,authenticated;
grant execute on function public.markus_website_check_intake(text,text,text,text,text) to service_role;
