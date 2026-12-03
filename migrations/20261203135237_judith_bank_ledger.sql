-- Isolated, append-only Judith review ledger. No writes or dependencies on legacy customer payments.
begin;
create table public.gp_judith_bank_ledger (
    business_id uuid not null default '87889eaf-f865-4e3a-8f9a-cd01db483e0e'
        check (business_id = '87889eaf-f865-4e3a-8f9a-cd01db483e0e'),
    account_code text not null check (account_code in ('volksbank', 'raika')),
    booking_date date not null check (booking_date >= date '2000-01-01' and booking_date < date '2100-01-01'),
    value_date date not null check (value_date >= date '2000-01-01' and value_date < date '2100-01-01'),
    amount_cents bigint not null check (amount_cents between -100000000000 and 100000000000 and amount_cents <> 0),
    counterparty text not null check (char_length(btrim(counterparty)) between 1 and 160),
    fingerprint text not null check (fingerprint ~ '^[0-9a-f]{64}$'),
    created_at timestamptz not null default now(),
    created_by uuid not null default auth.uid(),
    primary key (business_id, account_code, fingerprint)
);
create index gp_judith_bank_ledger_account_date_idx
    on public.gp_judith_bank_ledger (business_id, account_code, booking_date desc);
-- A changed memo cannot create a second movement with the same day, amount and party.
create unique index gp_judith_bank_ledger_same_party_idx
    on public.gp_judith_bank_ledger (business_id, account_code, booking_date, amount_cents,
        lower(regexp_replace(btrim(counterparty), '[[:space:]]+', ' ', 'g')));
alter table public.gp_judith_bank_ledger enable row level security;
alter table public.gp_judith_bank_ledger force row level security;
-- Control direct access even on projects which grant every new public table by default.
revoke all on public.gp_judith_bank_ledger from public, anon, authenticated, service_role;
grant select on public.gp_judith_bank_ledger to authenticated;
grant insert (account_code, booking_date, value_date, amount_cents, counterparty, fingerprint)
    on public.gp_judith_bank_ledger to authenticated;

create policy judith_bank_ledger_owner_read on public.gp_judith_bank_ledger
    for select to authenticated using (
        business_id = '87889eaf-f865-4e3a-8f9a-cd01db483e0e'
        and not coalesce(((select auth.jwt()) ->> 'is_anonymous') = 'true', false)
        and exists (
            select 1 from public.business_members as membership
            where membership.business_id = gp_judith_bank_ledger.business_id
                and membership.user_id = (select auth.uid())
                and membership.role = 'owner'
        )
    );
create policy judith_bank_ledger_owner_insert on public.gp_judith_bank_ledger
    for insert to authenticated with check (
        business_id = '87889eaf-f865-4e3a-8f9a-cd01db483e0e'
        and created_by = (select auth.uid())
        and not coalesce(((select auth.jwt()) ->> 'is_anonymous') = 'true', false)
        and exists (
            select 1 from public.business_members as membership
            where membership.business_id = gp_judith_bank_ledger.business_id
                and membership.user_id = (select auth.uid())
                and membership.role = 'owner'
        )
    );
commit;
