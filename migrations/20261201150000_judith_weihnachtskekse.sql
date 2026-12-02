begin;

create table public.judith_ai_cookie_catalog (
  id text primary key,
  name text not null,
  grams integer not null check (grams > 0),
  cents integer not null check (cents > 0)
);

insert into public.judith_ai_cookie_catalog (id, name, grams, cents) values
  ('kakaostangerl', 'Kakaostangerl', 250, 2790),
  ('kokoskuppeln', 'Kokoskuppeln', 180, 1600),
  ('sandzipf', 'Sandzipf', 250, 2790),
  ('vanillekipferl', 'Vanillekipferl', 200, 2800),
  ('badener-busserl', 'Badener Busserl', 180, 2490),
  ('mini-linzeraugen', 'Mini-Linzeraugen', 175, 1950),
  ('sortiment-300', 'Sortiment', 300, 2990),
  ('sortiment-850', 'Sortiment', 850, 8650);

create table public.judith_ai_cookie_orders (
  id uuid primary key default gen_random_uuid(),
  customer_name text not null check (char_length(btrim(customer_name)) between 1 and 180),
  due_date date not null check (due_date between date '0001-01-01' and date '9999-12-31'),
  source text not null check (source in ('manual','photo','email')),
  -- Retained as a deduplication marker even if the original mail is deleted.
  mail_ref uuid unique,
  quantities jsonb not null,
  items jsonb not null,
  total_cents bigint not null check (total_cents > 0),
  total_grams bigint not null check (total_grams > 0),
  status text not null default 'confirmed' check (status in ('confirmed','ready','collected','cancelled')),
  created_at timestamptz not null default now(),
  created_by uuid not null default auth.uid(),
  check ((source = 'email') = (mail_ref is not null))
);

create index judith_ai_cookie_orders_due_idx on public.judith_ai_cookie_orders (due_date, id);

-- Match the existing Judith edge-function allowlist; never grant access to
-- the allowlist table itself, or let callers ask about someone else's UUID.
create function public.has_judith_ai_cookie_access() returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (select 1 from public.judith_ai_access where user_id = auth.uid() and active);
$$;
revoke all on function public.has_judith_ai_cookie_access() from public, anon, authenticated;
grant execute on function public.has_judith_ai_cookie_access() to authenticated;

alter table public.judith_ai_cookie_catalog enable row level security;
alter table public.judith_ai_cookie_orders enable row level security;
revoke all on public.judith_ai_cookie_catalog, public.judith_ai_cookie_orders from public, anon, authenticated;
grant select on public.judith_ai_cookie_catalog, public.judith_ai_cookie_orders to authenticated;
grant insert (id, customer_name, due_date, source, mail_ref, quantities), update (status)
  on public.judith_ai_cookie_orders to authenticated;

create policy cookie_catalog_read on public.judith_ai_cookie_catalog for select to authenticated
  using ((select public.has_judith_ai_cookie_access()));
create policy cookie_orders_read on public.judith_ai_cookie_orders for select to authenticated
  using ((select public.has_judith_ai_cookie_access()));
create policy cookie_orders_insert on public.judith_ai_cookie_orders for insert to authenticated
  with check ((select public.has_judith_ai_cookie_access()) and created_by = (select auth.uid()));
create policy cookie_orders_update on public.judith_ai_cookie_orders for update to authenticated
  using ((select public.has_judith_ai_cookie_access()))
  with check ((select public.has_judith_ai_cookie_access()));

-- Freeze the catalog values on confirmation. Later catalog changes or status
-- updates must not change the weight or price of a confirmed order.
create function public.snapshot_judith_ai_cookie_order() returns trigger
language plpgsql set search_path = ''
as $$
declare
  entry record;
  product public.judith_ai_cookie_catalog%rowtype;
  qty integer;
begin
  if not public.has_judith_ai_cookie_access() then
    raise exception 'Judith access required' using errcode = '42501';
  end if;
  if jsonb_typeof(new.quantities) is distinct from 'object' or new.quantities = '{}'::jsonb then
    raise exception 'Invalid cookie positions' using errcode = '23514';
  end if;
  new.items := '[]'::jsonb;
  new.total_cents := 0;
  new.total_grams := 0;
  for entry in select * from jsonb_each(new.quantities) order by key loop
    if jsonb_typeof(entry.value) <> 'number' or entry.value::text !~ '^([1-9][0-9]{0,4}|100000)$' then
      raise exception 'Invalid cookie quantity' using errcode = '23514';
    end if;
    select * into product from public.judith_ai_cookie_catalog where id = entry.key;
    if not found then
      raise exception 'Unknown cookie product' using errcode = '23514';
    end if;
    qty := entry.value::text::integer;
    new.items := new.items || jsonb_build_array(jsonb_build_object(
      'id', product.id, 'name', product.name, 'grams', product.grams, 'cents', product.cents, 'quantity', qty));
    new.total_cents := new.total_cents + product.cents::bigint * qty;
    new.total_grams := new.total_grams + product.grams::bigint * qty;
  end loop;
  return new;
end;
$$;
revoke all on function public.snapshot_judith_ai_cookie_order() from public, anon, authenticated;
create trigger cookie_order_snapshot before insert on public.judith_ai_cookie_orders
  for each row execute function public.snapshot_judith_ai_cookie_order();

commit;
