-- Markus Instagram: explicitly queued photo posts only. No cron or credentials.
create function public.queue_markus_ig_photo(
  p_business uuid,p_channel uuid,p_post uuid,p_owner uuid,p_scheduled timestamptz,p_external text
) returns uuid
language plpgsql security invoker set search_path = '' as $$
declare v_delivery uuid;
begin
  if p_scheduled is null or p_scheduled<=now() or p_scheduled>now()+interval '90 days'
    or not exists(select 1 from public.business_members m where m.business_id=p_business and m.user_id=p_owner and m.role='owner')
    or not exists(select 1 from public.social_channels c where c.business_id=p_business and c.id=p_channel
        and c.platform='instagram' and c.external_account_id=p_external and c.status='connected' and c.publish_authorized)
  then return null; end if;
  perform 1 from public.social_posts p where p.business_id=p_business and p.id=p_post and p.status='approved'
    and p.approved_by is not null and p.media_verified and p.original_media_url is not null for update;
  if not found then return null; end if;
  insert into public.social_deliveries(business_id,post_id,channel_id,idempotency_key,state)
  values(p_business,p_post,p_channel,'markus-ig:'||p_post::text,'queued')
  on conflict do nothing returning id into v_delivery;
  if v_delivery is null then return null; end if;
  update public.social_posts set status='scheduled', scheduled_at=p_scheduled
    where business_id=p_business and id=p_post;
  return v_delivery;
end
$$;

create function public.claim_markus_ig_due(p_business uuid,p_channel uuid,p_external text)
returns table(delivery_id uuid, post_id uuid, body text, original_media_url text)
language sql security invoker set search_path = '' as $$
  with candidate as (
    select d.id
    from public.social_deliveries d
    join public.social_posts p on p.id=d.post_id and p.business_id=d.business_id
    join public.social_channels c on c.id=d.channel_id and c.business_id=d.business_id
    where d.business_id=p_business and d.channel_id=p_channel and c.platform='instagram'
      and c.external_account_id=p_external and c.status='connected' and c.publish_authorized
      and d.state='queued' and d.idempotency_key=('markus-ig:'||p.id::text)
      and p.status='scheduled' and p.approved_by is not null and p.media_verified
      and p.scheduled_at<=now() and p.scheduled_at>now()-interval '2 hours'
    order by p.scheduled_at,d.id limit 1 for update of d skip locked
  ), claimed as (
    update public.social_deliveries d set state='in_progress'
    from candidate x where d.id=x.id and d.state='queued' returning d.id,d.post_id,d.business_id
  )
  select d.id,d.post_id,p.body,p.original_media_url from claimed d
  join public.social_posts p on p.id=d.post_id and p.business_id=d.business_id;
$$;

revoke all on function public.queue_markus_ig_photo(uuid,uuid,uuid,uuid,timestamptz,text) from public,anon,authenticated;
revoke all on function public.claim_markus_ig_due(uuid,uuid,text) from public,anon,authenticated;
grant execute on function public.queue_markus_ig_photo(uuid,uuid,uuid,uuid,timestamptz,text) to service_role;
grant execute on function public.claim_markus_ig_due(uuid,uuid,text) to service_role;
