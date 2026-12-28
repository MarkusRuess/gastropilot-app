create table public.markus_customer_leads (
 id uuid primary key default gen_random_uuid(),
 business_id uuid not null default '73a12601-2f9c-41cc-abd9-dd5e25c1da4d'::uuid references public.businesses(id) on delete restrict,
 owner_user_id uuid not null default auth.uid() references auth.users(id) on delete restrict,
 company text not null check (char_length(btrim(company)) between 1 and 150),
 website text not null check (char_length(website) between 9 and 500 and website ~ '^https?://'),
 domain text not null check (char_length(domain) between 3 and 253 and domain ~ '^[a-z0-9][a-z0-9.-]+$'),
 source_url text not null check (char_length(source_url) between 9 and 500 and source_url ~ '^https?://'),
 observed_on date not null default current_date,
 observation text not null check (char_length(btrim(observation)) between 1 and 1000),
 recommendations text not null check (char_length(btrim(recommendations)) between 1 and 1500),
 stage text not null default 'research' check (stage in ('research','inbound','audit_ready','offer_draft','won','lost')),
 permission text not null default 'unknown' check (permission in ('unknown','documented','withdrawn')),
 permission_evidence text not null default '' check (char_length(permission_evidence)<=500),
 package text not null default 'none' check (package in ('none','basis','premium')),
 agreement_note text not null default '' check (char_length(agreement_note)<=500),
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now(),
 constraint markus_customer_leads_scope check (business_id='73a12601-2f9c-41cc-abd9-dd5e25c1da4d'::uuid),
 constraint permission_evidence_required check (permission<>'documented' or char_length(btrim(permission_evidence))>0),
 constraint offer_requires_permission check (stage<>'offer_draft' or (permission='documented' and package<>'none')),
 constraint won_requires_agreement check (stage<>'won' or (package<>'none' and char_length(btrim(agreement_note))>0)),
 unique (business_id,domain)
);
alter table public.markus_customer_leads enable row level security;
revoke all on public.markus_customer_leads from public, anon, authenticated;
grant select,insert,update,delete on public.markus_customer_leads to authenticated;
grant select,insert,update,delete on public.markus_customer_leads to service_role;
create policy markus_leads_owner_select on public.markus_customer_leads for select to authenticated using ((select auth.uid())=owner_user_id and exists(select 1 from public.business_members m where m.user_id=(select auth.uid()) and m.business_id=markus_customer_leads.business_id and m.role='owner'));
create policy markus_leads_owner_insert on public.markus_customer_leads for insert to authenticated with check ((select auth.uid())=owner_user_id and exists(select 1 from public.business_members m where m.user_id=(select auth.uid()) and m.business_id=markus_customer_leads.business_id and m.role='owner'));
create policy markus_leads_owner_update on public.markus_customer_leads for update to authenticated using ((select auth.uid())=owner_user_id and exists(select 1 from public.business_members m where m.user_id=(select auth.uid()) and m.business_id=markus_customer_leads.business_id and m.role='owner')) with check ((select auth.uid())=owner_user_id and exists(select 1 from public.business_members m where m.user_id=(select auth.uid()) and m.business_id=markus_customer_leads.business_id and m.role='owner'));
create policy markus_leads_owner_delete on public.markus_customer_leads for delete to authenticated using ((select auth.uid())=owner_user_id and exists(select 1 from public.business_members m where m.user_id=(select auth.uid()) and m.business_id=markus_customer_leads.business_id and m.role='owner'));
create index markus_leads_owner_idx on public.markus_customer_leads(owner_user_id,business_id);
