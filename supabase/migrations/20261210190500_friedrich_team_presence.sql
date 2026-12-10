alter table friedrich_team_private.devices add column last_active_at timestamptz;
create function public.friedrich_team_presence(p_token text,p_active boolean default true)
returns boolean language plpgsql security definer set search_path='' as $$
declare v_id uuid;
begin
  v_id:=friedrich_team_private.auth_device(p_token);
  if v_id is null then raise insufficient_privilege; end if;
  update friedrich_team_private.devices
  set last_active_at=case when p_active then now() else null end
  where id=v_id and revoked_at is null and token_until>now()
    and (not coalesce(p_active,false) or last_active_at is null or last_active_at<now()-interval '25 seconds');
  return true;
end $$;
revoke all on function public.friedrich_team_presence(text,boolean) from public,anon,authenticated;
grant execute on function public.friedrich_team_presence(text,boolean) to anon,authenticated;

create or replace function public.friedrich_team_devices()
returns jsonb language plpgsql security definer set search_path='' as $$
begin
  if not friedrich_team_private.is_owner() then raise insufficient_privilege; end if;
  return coalesce((select jsonb_agg(to_jsonb(d)) from
    (select id,label,invite_until,activated_at,token_until,revoked_at,
      coalesce(revoked_at is null and activated_at is not null and token_until>now()
        and last_active_at>now()-interval '2 minutes',false) as online
     from friedrich_team_private.devices order by invite_until desc limit 60) d),'[]'::jsonb);
end $$;
