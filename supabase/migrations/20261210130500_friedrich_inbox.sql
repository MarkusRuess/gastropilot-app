-- Isolated operational metadata only. No raw email, addresses, PDFs or customer notes.
-- A trusted inbound service will be the sole writer after the live mailbox test.
create table public.friedrich_inbox (
  id bigint generated always as identity primary key,
  business_id uuid not null references public.businesses(id),
  source_uid_validity bigint not null check(source_uid_validity between 1 and 4294967295),
  source_uid bigint not null check(source_uid between 1 and 4294967295),
  received_at timestamptz not null,
  kind text not null check (kind in ('order','reservation','invoice','review')),
  order_number text check (order_number ~ '^[0-9]{1,12}$'),
  event_at timestamptz,
  guest_count integer check (guest_count between 1 and 150),
  review_required boolean not null default true,
  check (business_id='6a5484d1-daf6-4263-897d-24cdf536aa29'::uuid),
  check (order_number is null or kind='order'),
  check (event_at is null or kind in ('order','reservation')),
  check (guest_count is null or kind='reservation'),
  unique(business_id,source_uid_validity,source_uid)
);
create index friedrich_inbox_recent on public.friedrich_inbox(business_id, received_at desc);
alter table public.friedrich_inbox enable row level security;
revoke all on public.friedrich_inbox from public, anon, authenticated;
grant select on public.friedrich_inbox to authenticated;
grant select,insert,update on public.friedrich_inbox to service_role;
grant usage on sequence public.friedrich_inbox_id_seq to service_role;
create policy friedrich_inbox_owner_read on public.friedrich_inbox
  for select to authenticated using (
    exists (select 1 from public.business_members m
      where m.business_id=friedrich_inbox.business_id
        and m.user_id=(select auth.uid()) and m.role='owner')
  );
