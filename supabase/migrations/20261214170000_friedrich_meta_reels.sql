create table friedrich_direct_meta_private.reels (
 id uuid primary key default gen_random_uuid(),
 owner_id uuid not null references auth.users(id) on delete restrict,
 channel text not null check(channel in ('facebook','instagram')),
 digest text not null check(digest ~ '^[A-Za-z0-9_-]{43}$'),
 caption text not null check(length(caption)<=2200),
 phase text not null default 'staging' check(phase in ('staging','staged','publishing','submitted')),
 media_id text check(media_id ~ '^[0-9]{5,25}$'),
 external_id text check(external_id ~ '^[0-9_]{5,55}$'),
 created_at timestamptz not null default now(),
 unique(channel,digest)
);
alter table friedrich_direct_meta_private.reels enable row level security;
revoke all on friedrich_direct_meta_private.reels from public,anon,authenticated;
grant select,insert,update on friedrich_direct_meta_private.reels to service_role;
create function public.friedrich_direct_reel(p_owner uuid,p_action text,p_channel text,p_id uuid default null,
 p_digest text default null,p_caption text default null,p_media text default null,p_external text default null)
returns jsonb language plpgsql security invoker set search_path='' as $$
declare item friedrich_direct_meta_private.reels; inserted boolean:=false;
begin
 if not exists(select 1 from public.business_members m where m.user_id=p_owner and m.business_id='6a5484d1-daf6-4263-897d-24cdf536aa29' and m.role='owner') then
   raise insufficient_privilege;
 end if;
 if p_action='claim_stage' then
   insert into friedrich_direct_meta_private.reels(owner_id,channel,digest,caption)
   values(p_owner,p_channel,p_digest,p_caption) on conflict(channel,digest) do nothing returning * into item;
   inserted:=found;
   if not inserted then select * into item from friedrich_direct_meta_private.reels where owner_id=p_owner and channel=p_channel and digest=p_digest; end if;
   if item.id is null then return jsonb_build_object('claimed',false,'phase','duplicate'); end if;
 elsif p_action='stage_complete' then
   update friedrich_direct_meta_private.reels set phase='staged',media_id=p_media
    where id=p_id and owner_id=p_owner and channel=p_channel and phase='staging' and p_media is not null returning * into item;
 elsif p_action='claim_publish' then
   update friedrich_direct_meta_private.reels set phase='publishing'
    where id=p_id and owner_id=p_owner and channel=p_channel and phase='staged' and media_id is not null
      and created_at>now()-interval '23 hours' returning * into item;
   inserted:=found;
 elsif p_action='publish_submit' then
   update friedrich_direct_meta_private.reels set phase='submitted',external_id=p_external,caption=''
    where id=p_id and owner_id=p_owner and channel=p_channel and phase='publishing' returning * into item;
 elsif p_action='read' then
   select * into item from friedrich_direct_meta_private.reels where id=p_id and owner_id=p_owner and channel=p_channel;
 else raise invalid_parameter_value;
 end if;
 if item.id is null then return null; end if;
 return jsonb_build_object('id',item.id,'phase',item.phase,'claimed',inserted,'media_id',item.media_id,
 'external_id',item.external_id,'caption',item.caption,'expired',item.created_at<=now()-interval '23 hours');
end $$;
revoke all on function public.friedrich_direct_reel(uuid,text,text,uuid,text,text,text,text) from public,anon,authenticated;
grant execute on function public.friedrich_direct_reel(uuid,text,text,uuid,text,text,text,text) to service_role;
