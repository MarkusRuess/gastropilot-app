-- Only the existing activated, non-revoked Friedrich team devices can read this feed.
-- Contacts come from the separate Woo lookup; no address, email, payments or invoice fields.
create or replace function public.friedrich_team_feed(p_token text) returns jsonb
language plpgsql security definer set search_path='' as $$
begin
  if friedrich_team_private.auth_device(p_token) is null then raise insufficient_privilege; end if;
  return coalesce((
    select jsonb_agg(q.row ||
      case when c.order_id is null then '{}'::jsonb
      else jsonb_build_object('contact', jsonb_strip_nulls(jsonb_build_object('name',c.customer_name,'phone',c.customer_phone)))
      end order by q.ord)
    from jsonb_array_elements(friedrich_team_private.queue_for_team()) with ordinality as q(row,ord)
    left join friedrich_team_private.woo_intake w on w.managed_task=(q.row->>'id')::uuid and w.outcome='order'
      and q.row->>'kind'='order' and q.row->>'woo_attention' is null
    left join friedrich_team_private.woo_contacts c on c.order_id=w.order_id
  ),'[]'::jsonb);
end $$;
