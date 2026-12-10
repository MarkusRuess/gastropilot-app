-- Scope: dedicated Friedrich inbox only. No raw e-mails or attachments stored.
create table friedrich_team_private.reservation_mail_state(
 singleton boolean primary key default true check(singleton),
 enabled boolean not null default false,
 nonce_hash bytea, nonce_until timestamptz, lease_until timestamptz,
 uid_validity bigint, checkpoint bigint not null default 0,
 last_ok timestamptz, reset_required boolean not null default false
);
insert into friedrich_team_private.reservation_mail_state default values;
create table friedrich_team_private.reservation_mail_receipts(
 uid_validity bigint not null, uid bigint not null,
 outcome text not null check(outcome in ('added','duplicate','review')),
 checked_at timestamptz not null default now(), primary key(uid_validity,uid)
);
alter table friedrich_team_private.reservation_mail_state enable row level security;
alter table friedrich_team_private.reservation_mail_receipts enable row level security;
revoke all on friedrich_team_private.reservation_mail_state,friedrich_team_private.reservation_mail_receipts from public,anon,authenticated;

create function friedrich_team_private.reservation_mail_dispatch() returns bigint
language plpgsql set search_path='' as $$
declare token text; request_id bigint;
begin
 token:=friedrich_team_private.new_token();
 update friedrich_team_private.reservation_mail_state set
   nonce_hash=friedrich_team_private.token_digest(token),nonce_until=now()+interval '70 seconds',lease_until=null
 where singleton and enabled and (nonce_until is null or nonce_until<=now()) and not reset_required;
 if not found then return null; end if;
 select net.http_post(
   url:='https://sjnwfwcpgwsavygewwzb.supabase.co/functions/v1/friedrich-reservation-intake',
   headers:=jsonb_build_object('Content-Type','application/json','x-friedrich-mail-run',token),
   body:='{}'::jsonb,timeout_milliseconds:=17000
 ) into request_id;
 return request_id;
end $$;

create function public.friedrich_reservation_mail_claim(p_token text) returns jsonb
language plpgsql security definer set search_path='' as $$
declare result jsonb;
begin
 if friedrich_team_private.token_digest(p_token) is null then return null; end if;
 update friedrich_team_private.reservation_mail_state set lease_until=now()+interval '35 seconds'
 where singleton and enabled and not reset_required and lease_until is null and nonce_until>now()
   and nonce_hash=friedrich_team_private.token_digest(p_token)
 returning jsonb_build_object('validity',uid_validity,'checkpoint',checkpoint) into result;
 return result;
end $$;

create function public.friedrich_reservation_mail_commit(p_token text,p_validity bigint,p_checkpoint bigint,p_items jsonb)
returns jsonb language plpgsql security definer set search_path='' as $$
declare old_validity bigint; old_checkpoint bigint; item jsonb; uid bigint; day date;
 stamp timestamp; event_time timestamptz; n text; guests int; row_id uuid;
 outcome text; added int:=0; reviews int:=0; item_count int; task_key text;
begin
 select uid_validity,checkpoint into old_validity,old_checkpoint from friedrich_team_private.reservation_mail_state
  where singleton and enabled and lease_until>now() and nonce_hash=friedrich_team_private.token_digest(p_token) for update;
 if not found then raise insufficient_privilege; end if;
 if p_validity is null or p_validity not between 1 and 4294967295 or p_checkpoint is null
   or p_checkpoint not between 0 and 4294967295 or jsonb_typeof(p_items) is distinct from 'array' then
   raise exception 'invalid intake result' using errcode='22023'; end if;
 item_count:=jsonb_array_length(p_items);
 if old_validity is null then
   if item_count<>0 then raise exception 'seed without importing backlog' using errcode='22023'; end if;
 elsif old_validity<>p_validity then
   update friedrich_team_private.reservation_mail_state set reset_required=true,nonce_hash=null,nonce_until=null,lease_until=null where singleton;
   return jsonb_build_object('reset_required',true);
 else
   if p_checkpoint<old_checkpoint or item_count>12 then raise exception 'invalid batch' using errcode='22023'; end if;
   for item in select value from jsonb_array_elements(p_items) loop
     uid:=(item->>'uid')::bigint;
     if uid is null or uid<=old_checkpoint or uid>p_checkpoint then raise exception 'invalid uid' using errcode='22023'; end if;
     outcome:='review';row_id:=null;
     if item->>'outcome'='reservation' then
       n:=btrim(item->>'name');
       day:=(item->>'day')::date;
       stamp:=day+(item->>'time')::time;
       event_time:=stamp at time zone 'Europe/Vienna';
       guests:=(item->>'guests')::int;
       if n is not null and length(n) between 2 and 80 and n !~ '[<>[:cntrl:]]' and guests between 1 and 150
          and event_time at time zone 'Europe/Vienna'=stamp
          and event_time>now() and event_time<=now()+interval '180 days' then
         task_key:='reservation_request:'||encode(sha256(convert_to(jsonb_build_array(extract(epoch from event_time),lower(n))::text,'UTF8')),'hex');
         insert into friedrich_team_private.tasks(external_key,kind,event_at,details,reservation_name)
           values(task_key,
                  'reservation_request',event_time,jsonb_build_object('guests',guests),n)
           on conflict(external_key) do nothing returning id into row_id;
         outcome:=case when row_id is not null then 'added'
           when exists(select 1 from friedrich_team_private.tasks t where t.external_key=task_key and t.details->>'guests'=guests::text) then 'duplicate'
           else 'review' end;
       end if;
     end if;
     insert into friedrich_team_private.reservation_mail_receipts(uid_validity,uid,outcome)
       values(p_validity,uid,outcome) on conflict do nothing;
     if outcome='added' then added:=added+1; elsif outcome='review' then reviews:=reviews+1; end if;
   end loop;
 end if;
 update friedrich_team_private.reservation_mail_state
    set uid_validity=p_validity,checkpoint=p_checkpoint,last_ok=now(),nonce_hash=null,nonce_until=null,lease_until=null
    where singleton;
 return jsonb_build_object('added',added,'review',reviews,'seeded',old_validity is null);
end $$;

create function public.friedrich_reservation_mail_health() returns jsonb
language plpgsql security definer set search_path='' as $$
begin
 if not friedrich_team_private.is_owner() then raise insufficient_privilege; end if;
 return (select jsonb_build_object('enabled',enabled,'last_ok',last_ok,'reset_required',reset_required,
   'recent_review',(select count(*) from friedrich_team_private.reservation_mail_receipts where outcome='review' and checked_at>now()-interval '7 days'))
   from friedrich_team_private.reservation_mail_state where singleton);
end $$;

revoke all on function friedrich_team_private.reservation_mail_dispatch(),public.friedrich_reservation_mail_claim(text),
 public.friedrich_reservation_mail_commit(text,bigint,bigint,jsonb),public.friedrich_reservation_mail_health()
 from public,anon,authenticated;
grant execute on function public.friedrich_reservation_mail_claim(text),public.friedrich_reservation_mail_commit(text,bigint,bigint,jsonb) to service_role;
grant execute on function public.friedrich_reservation_mail_health() to authenticated;
