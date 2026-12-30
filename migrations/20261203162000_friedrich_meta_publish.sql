-- Friedrich only. No scheduled job is created by this migration.
create or replace function public.queue_friedrich_meta_delivery(p_post uuid,p_channel uuid,p_user uuid,p_target text)
returns uuid language plpgsql security invoker set search_path = '' as $$
declare v_delivery uuid; v_business constant uuid := '6a5484d1-daf6-4263-897d-24cdf536aa29';
begin
  if not exists (
    select 1 from public.business_members m
    where m.business_id=v_business and m.user_id=p_user and m.role in ('owner','admin')
  ) then return null; end if;
  insert into public.social_deliveries(business_id,post_id,channel_id,idempotency_key,state)
  select v_business,p.id,c.id,'friedrich-v1:'||p.id::text||':'||c.id::text,'queued'
  from public.social_posts p join public.social_channels c on c.business_id=p.business_id
  join public.social_meta_credentials t on t.business_id=c.business_id and t.channel_id=c.id
  where p.business_id=v_business and p.id=p_post and c.id=p_channel
    and p.approved_by is not null and p.status in ('approved','scheduled')
    and (p.status='approved' or p.scheduled_at is not null)
    and (p.original_media_url is null or p.media_verified)
    and c.status='connected' and c.publish_authorized and c.external_account_id=p_target
    and t.page_id='112662720577861'
    and ((c.platform='facebook' and p_target='112662720577861')
      or (c.platform='instagram' and c.display_name='_dasfriedrich' and p.original_media_url is not null))
  on conflict (business_id,post_id,channel_id) do nothing returning id into v_delivery;
  return v_delivery;
end $$;

create or replace function public.claim_friedrich_meta_delivery(p_delivery uuid,p_target text)
returns table(delivery_id uuid,body text,original_media_url text,source_image_url text,media_verified boolean)
language sql security invoker set search_path = '' as $$
  update public.social_deliveries d set state='in_progress'
  from public.social_posts p, public.social_channels c,public.social_meta_credentials t
  where d.id=p_delivery and d.state='queued'
    and d.business_id='6a5484d1-daf6-4263-897d-24cdf536aa29'::uuid
    and p.business_id=d.business_id and p.id=d.post_id and c.business_id=d.business_id and c.id=d.channel_id
    and d.idempotency_key='friedrich-v1:'||p.id::text||':'||c.id::text
    and t.business_id=d.business_id and t.channel_id=c.id and t.page_id='112662720577861'
    and p.approved_by is not null and (p.status='approved' or (p.status='scheduled' and p.scheduled_at<=now()))
    and (p.original_media_url is null or p.media_verified)
    and c.status='connected' and c.publish_authorized and c.external_account_id=p_target
    and ((c.platform='facebook' and p_target='112662720577861') or
      (c.platform='instagram' and c.display_name='_dasfriedrich' and p.original_media_url is not null))
  returning d.id,p.body,p.original_media_url,p.source_image_url,p.media_verified
$$;

revoke all on function public.queue_friedrich_meta_delivery(uuid,uuid,uuid,text) from public,anon,authenticated;
revoke all on function public.claim_friedrich_meta_delivery(uuid,text) from public,anon,authenticated;
grant execute on function public.queue_friedrich_meta_delivery(uuid,uuid,uuid,text) to service_role;
grant execute on function public.claim_friedrich_meta_delivery(uuid,text) to service_role;
