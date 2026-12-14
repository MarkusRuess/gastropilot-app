alter table friedrich_direct_meta_private.reels
 add column checkpoint text check(checkpoint in (
 'session_start','session_response','upload_url','binary_upload','upload_response','stage_complete')),
 add column diagnostic_http integer check(diagnostic_http between 100 and 599),
 add column diagnostic_code integer check(diagnostic_code between 0 and 9999999),
 add column diagnostic_subcode integer check(diagnostic_subcode between 0 and 9999999);
create function public.friedrich_direct_reel_stage_checkpoint(
 p_owner uuid,p_channel text,p_id uuid,p_checkpoint text,p_http integer default null,
 p_code integer default null,p_subcode integer default null,p_media text default null)
returns boolean language sql security invoker set search_path='' as $$
 update friedrich_direct_meta_private.reels r
 set checkpoint=p_checkpoint,diagnostic_http=p_http,diagnostic_code=p_code,
     diagnostic_subcode=p_subcode,media_id=coalesce(r.media_id,p_media)
 where r.id=p_id and r.owner_id=p_owner and r.channel=p_channel and r.phase='staging' and
   (r.media_id is null or p_media is null or r.media_id=p_media) and
   exists(select 1 from public.business_members m where m.user_id=p_owner
    and m.business_id='6a5484d1-daf6-4263-897d-24cdf536aa29' and m.role='owner')
 returning true
$$;
revoke all on function public.friedrich_direct_reel_stage_checkpoint(uuid,text,uuid,text,integer,integer,integer,text) from public,anon,authenticated;
grant execute on function public.friedrich_direct_reel_stage_checkpoint(uuid,text,uuid,text,integer,integer,integer,text) to service_role;
