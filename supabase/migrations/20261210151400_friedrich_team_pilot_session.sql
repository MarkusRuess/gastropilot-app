-- An owner uses the current authenticated Pilot session, not a staff token.
-- Staff invitation, staff task access and existing audit remain unchanged.
create table friedrich_team_private.owner_task_audit (
  task_id uuid not null references friedrich_team_private.tasks(id),
  version integer not null,
  actor_id uuid not null,
  status text not null,
  recorded_at timestamptz not null default now(),
  primary key(task_id,version)
);
alter table friedrich_team_private.owner_task_audit enable row level security;
revoke all on friedrich_team_private.owner_task_audit from public,anon,authenticated;

create function public.friedrich_team_pilot_feed()
returns jsonb language plpgsql security definer set search_path='' as $$
begin
  if not friedrich_team_private.is_owner() then raise insufficient_privilege; end if;
  return coalesce((select jsonb_agg(to_jsonb(t)) from
    (select id,kind,event_at,details || case when reservation_name is not null
      then jsonb_build_object('name',reservation_name) else '{}'::jsonb end as details,status,version
     from friedrich_team_private.tasks
     where event_at>=now()-interval '7 days' and event_at<=now()+interval '180 days'
     order by event_at,id limit 100) t),'[]'::jsonb);
end $$;

create function public.friedrich_team_pilot_change(p_id uuid,p_version integer,p_status text)
returns integer language plpgsql security definer set search_path='' as $$
declare next_version integer;
begin
  if not friedrich_team_private.is_owner() then raise insufficient_privilege; end if;
  update friedrich_team_private.tasks t set status=p_status,version=t.version+1,
    updated_at=now(),touched_by=null
    where t.id=p_id and t.version=p_version
      and t.event_at>=now()-interval '7 days' and t.event_at<=now()+interval '180 days'
      and ((t.status='open' and p_status='taken')
        or (t.kind='order' and t.status='taken' and p_status='ready')
        or (t.kind='order' and t.status='ready' and p_status='collected')
        or (t.kind='reservation_request' and t.status='taken' and p_status in ('confirmed','declined')))
    returning t.version into next_version;
  if not found then raise exception 'Status wurde geändert oder Aktion ist nicht möglich' using errcode='40001'; end if;
  insert into friedrich_team_private.owner_task_audit(task_id,version,actor_id,status)
    values(p_id,next_version,auth.uid(),p_status);
  return next_version;
end $$;

create or replace function public.friedrich_team_activity()
returns jsonb language plpgsql security definer set search_path='' as $$
begin
  if not friedrich_team_private.is_owner() then raise insufficient_privilege; end if;
  return coalesce((select jsonb_agg(to_jsonb(a)) from
    (select t.kind,t.event_at,changes.employee_name,changes.status,changes.recorded_at
      from (
        select task_id,version,employee_name,status,recorded_at from friedrich_team_private.task_audit
        union all
        select task_id,version,'Friedrich-Verwaltung',status,recorded_at from friedrich_team_private.owner_task_audit
      ) changes join friedrich_team_private.tasks t on t.id=changes.task_id
      order by changes.recorded_at desc,changes.task_id,changes.version desc limit 60) a),'[]'::jsonb);
end $$;

revoke all on function public.friedrich_team_pilot_feed(),public.friedrich_team_pilot_change(uuid,integer,text),
  public.friedrich_team_activity() from public,anon,authenticated;
grant execute on function public.friedrich_team_pilot_feed(),public.friedrich_team_pilot_change(uuid,integer,text),
  public.friedrich_team_activity() to authenticated;
