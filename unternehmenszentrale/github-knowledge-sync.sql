-- Mirror only the two reviewed public GitHub catalogs into the private schema.
create table enterprise_knowledge.github_catalogs (
  catalog text primary key check (catalog in ('modules', 'prompts')),
  request_id bigint,
  body jsonb,
  verified_at timestamptz,
  last_error text
);

alter table enterprise_knowledge.github_catalogs enable row level security;
revoke all on enterprise_knowledge.github_catalogs from public, anon, authenticated, service_role;

insert into enterprise_knowledge.github_catalogs (catalog) values ('modules'), ('prompts');

create function enterprise_knowledge.queue_github_catalogs()
returns void
language plpgsql
set search_path = ''
as $$
begin
  perform pg_catalog.pg_advisory_xact_lock(85416, 2601);
  if exists (select from enterprise_knowledge.github_catalogs where request_id is not null) then
    raise exception 'Previous GitHub catalog request is pending';
  end if;
  update enterprise_knowledge.github_catalogs
  set request_id = net.http_get(
    'https://raw.githubusercontent.com/MarkusRuess/gastropilot-app/main/unternehmenszentrale/' ||
    case catalog when 'modules' then 'module-registry.json' else 'prompts/library.json' end,
    timeout_milliseconds := 5000
  );
end;
$$;

create function enterprise_knowledge.apply_github_catalogs()
returns text
language plpgsql
set search_path = ''
as $$
declare
  item record;
  incoming jsonb;
  entries jsonb;
  problem boolean := false;
  refreshed boolean := false;
begin
  perform pg_catalog.pg_advisory_xact_lock(85416, 2601);
  for item in
    select c.catalog, r.status_code, r.timed_out, r.content
    from enterprise_knowledge.github_catalogs c
    left join net._http_response r on r.id = c.request_id
    where c.request_id is not null
    for update of c
  loop
    refreshed := true;
    begin
      if item.status_code is distinct from 200
         or coalesce(item.timed_out, true)
         or item.content is null
         or pg_catalog.octet_length(item.content) > 65536 then
        raise exception 'Catalog response unavailable';
      end if;
      incoming := item.content::jsonb;
      entries := incoming -> item.catalog;
      if incoming -> 'version' is distinct from '1'::jsonb
         or pg_catalog.jsonb_typeof(entries) is distinct from 'array' then
        raise exception 'Invalid catalog structure';
      end if;
      if pg_catalog.jsonb_array_length(entries) not between 1 and 100
         or exists (
           select from pg_catalog.jsonb_array_elements(entries) e(value)
           where pg_catalog.jsonb_typeof(e.value) <> 'object'
              or pg_catalog.jsonb_typeof(e.value -> 'id') is distinct from 'string'
              or e.value ->> 'id' !~ '^[a-z0-9][a-z0-9-]{0,79}$'
              or (item.catalog = 'modules' and
                  pg_catalog.jsonb_typeof(e.value -> 'status') is distinct from 'string')
              or (item.catalog = 'prompts' and (
                  pg_catalog.jsonb_typeof(e.value -> 'purpose') is distinct from 'string'
                  or pg_catalog.jsonb_typeof(e.value -> 'text') is distinct from 'string'))
         )
         or exists (
           select from pg_catalog.jsonb_array_elements(entries) e(value)
           group by e.value ->> 'id' having count(*) > 1
         ) then
        raise exception 'Invalid catalog entries';
      end if;
      update enterprise_knowledge.github_catalogs
      set body = incoming, verified_at = pg_catalog.clock_timestamp(), last_error = null
      where catalog = item.catalog;
    exception when raise_exception or invalid_text_representation then
      problem := true;
      update enterprise_knowledge.github_catalogs
      set last_error = 'refresh_failed'
      where catalog = item.catalog;
      raise warning 'GitHub catalog refresh failed for %', item.catalog;
    end;

    update enterprise_knowledge.github_catalogs
    set request_id = null where catalog = item.catalog;
  end loop;
  if problem then
    return 'refresh_failed';
  end if;
  return case when refreshed then 'ok' else 'no_pending' end;
end;
$$;

revoke all on function enterprise_knowledge.queue_github_catalogs() from public, anon, authenticated, service_role;
revoke all on function enterprise_knowledge.apply_github_catalogs() from public, anon, authenticated, service_role;

select cron.schedule('enterprise-github-catalog-fetch', '45 6 * * *',
  'select enterprise_knowledge.queue_github_catalogs()');
select cron.schedule('enterprise-github-catalog-apply', '46 6 * * *',
  'select enterprise_knowledge.apply_github_catalogs()');
