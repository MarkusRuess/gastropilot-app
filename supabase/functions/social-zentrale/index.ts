import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { parseWordPressFeed, eligibleFeedItems, draftBody } from "./rss-ingest.mjs";
import { metaConfig, metaLoginUrl, randomState, stateHash, exchangeCode, pageCandidates, safeCandidate } from "./meta.mjs";
import { deliveryKey, exactFriedrichChannel, friedrichEnabled, friedrichPublishPlatformEnabled, publishFriedrich, schedulerMatches, validateFriedrichContent } from "./friedrich-publishing.mjs";
import { FRIEDRICH_BUSINESS_ID, friedrichPlatform, friedrichMetaConfig, friedrichLoginUrl, friedrichSessionMatches, friedrichCandidateMatches, friedrichCandidates } from "./friedrich-meta.mjs";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-social-scheduler-secret, x-friedrich-publish-secret",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Content-Type": "application/json; charset=utf-8",
};
const allowedFeeds = new Set([
  "https://judithwalli.at/feed/",
  "https://dasfriedrich.at/feed/",
]);
function reply(status: number, body: unknown) {
  return new Response(JSON.stringify(body), { status, headers: cors });
}
function hostKey(host: string) { return host.toLowerCase().replace(/^www\./, ""); }

async function feedResponse(feedUrl: string) {
  const expected = new URL(feedUrl);
  let response = await fetch(feedUrl, {
    headers: { Accept: "application/rss+xml, application/atom+xml, application/xml, text/xml;q=0.9" },
    redirect: "manual",
    signal: AbortSignal.timeout(20000),
  });
  if (response.status >= 300 && response.status < 400) {
    const location = response.headers.get("Location");
    if (!location) throw new Error("feed_redirect_invalid");
    const redirected = new URL(location, feedUrl);
    if (redirected.protocol !== "https:" || hostKey(redirected.hostname) !== hostKey(expected.hostname)) throw new Error("feed_redirect_blocked");
    response = await fetch(redirected.href, {
      headers: { Accept: "application/rss+xml, application/atom+xml, application/xml, text/xml;q=0.9" },
      redirect: "error",
      signal: AbortSignal.timeout(20000),
    });
  }
  if (!response.ok) throw new Error("feed_http_error");
  const length = Number(response.headers.get("Content-Length") || 0);
  if (length > 1_000_000) throw new Error("feed_too_large");
  const xml = await response.text();
  if (xml.length > 1_000_000) throw new Error("feed_too_large");
  return xml;
}

async function scanWebsiteFeeds(admin: ReturnType<typeof createClient>, businessId?: string) {
  let query = admin.from("social_sources").select("id,business_id,website_url,feed_url,last_checked_at,enabled").eq("enabled", true);
  if (businessId) query = query.eq("business_id", businessId);
  const { data: sources, error } = await query;
  if (error) return { error: "sources_unavailable", created: 0, sources: [] };
  const results = [];
  let created = 0;
  for (const source of sources ?? []) {
    if (!allowedFeeds.has(source.feed_url)) {
      results.push({ sourceId: source.id, status: "blocked_source" });
      continue;
    }
    try {
      const xml = await feedResponse(source.feed_url);
      const items = parseWordPressFeed(xml, source.feed_url);
      const eligible = eligibleFeedItems(items, source.last_checked_at);
      const drafts = eligible.map((item) => ({
        business_id: source.business_id,
        body: draftBody(item),
        original_media_url: item.imageUrl,
        source_image_url: item.imageUrl,
        source_url: item.sourceUrl,
        source_published_at: item.publishedAt,
        media_verified: false,
        status: "draft",
      }));
      let saved = [];
      if (drafts.length) {
        const insert = await admin.from("social_posts")
          .upsert(drafts, { onConflict: "business_id,source_url", ignoreDuplicates: true })
          .select("id");
        if (insert.error) throw new Error("draft_save_failed");
        saved = insert.data ?? [];
      }
      const checkedAt = new Date().toISOString();
      const checkpoint = await admin.from("social_sources").update({ last_checked_at: checkedAt, last_error: null }).eq("id", source.id);
      if (checkpoint.error) throw new Error("source_checkpoint_failed");
      created += saved.length;
      results.push({ sourceId: source.id, status: "ok", created: saved.length, checkedAt });
    } catch (error) {
      const code = error instanceof Error ? error.message : "feed_scan_failed";
      await admin.from("social_sources").update({ last_error: code.slice(0, 80) }).eq("id", source.id);
      results.push({ sourceId: source.id, status: "error", error: code.slice(0, 80) });
    }
  }
  return { created, sources: results };
}

function publishConfig(channel: any) {
  const platform=friedrichPlatform(channel?.platform);
  if (!friedrichPublishPlatformEnabled(Deno.env,platform)) return null;
  try { return friedrichMetaConfig(Deno.env, platform); } catch { return null; }
}

async function runFriedrichDelivery(admin: ReturnType<typeof createClient>, deliveryId: string) {
  const {data: delivery,error: lookupError}=await admin.from("social_deliveries")
    .select("id,business_id,post_id,channel_id,idempotency_key,state").eq("business_id",FRIEDRICH_BUSINESS_ID).eq("id",deliveryId).maybeSingle();
  if (lookupError) return {state:"unavailable"};
  if (!delivery || delivery.idempotency_key !== deliveryKey(delivery.post_id,delivery.channel_id)) return {state:"not_found"};
  if (delivery.state !== "queued") return {state:delivery.state};
  const {data: channel,error: channelError}=await admin.from("social_channels")
    .select("id,business_id,platform,external_account_id,display_name,status,publish_authorized")
    .eq("business_id",FRIEDRICH_BUSINESS_ID).eq("id",delivery.channel_id).maybeSingle();
  const config=publishConfig(channel);
  if (channelError || !exactFriedrichChannel(channel,config)) return {state:"channel_unavailable"};
  const {data: credential,error: credentialError}=await admin.from("social_meta_credentials")
    .select("business_id,channel_id,page_id,encrypted_token")
    .eq("business_id",FRIEDRICH_BUSINESS_ID).eq("channel_id",delivery.channel_id).maybeSingle();
  if (credentialError || !exactFriedrichChannel(channel,config,credential ?? null)) return {state:"channel_unavailable"};
  const {data: rows,error: claimError}=await admin.rpc("claim_friedrich_meta_delivery",{p_delivery:deliveryId,p_target:config.target});
  if (claimError) return {state:"unavailable"};
  const post=Array.isArray(rows) ? rows[0] : null;
  if (!post) return {state:"not_due_or_already_claimed"};
  const result=await publishFriedrich({channel,config,credential,post});
  const {data: saved,error: saveError}=await admin.from("social_deliveries").update(result)
    .eq("business_id",FRIEDRICH_BUSINESS_ID).eq("id",deliveryId).eq("state","in_progress").select("id").maybeSingle();
  // A stopped process or failed write after the network request requires reconciliation, not a retry.
  return saveError || !saved ? {state:"unknown",error_code:"delivery_receipt_not_saved"} : {state:result.state};
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return reply(405, { error: "method_not_allowed" });

  const url = Deno.env.get("SUPABASE_URL");
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!url || !serviceKey) return reply(503, { error: "service_unavailable" });
  const admin = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });

  let input: Record<string, unknown>;
  try { input = await req.json(); } catch { return reply(400, { error: "invalid_json" }); }
  const action = input.action;
  if (typeof action !== "string") return reply(400, { error: "invalid_request" });

  if (action === "friedrich_dispatch_due") {
    const header=req.headers.get("X-Friedrich-Publish-Secret");
    if (!await schedulerMatches(header,Deno.env.get("FRIEDRICH_META_SCHEDULER_SECRET"))) return reply(401,{error:"unauthorized"});
    if (!friedrichEnabled(Deno.env)) return reply(503,{error:"friedrich_publish_disabled"});
    const now=Date.now();
    const cutoff=new Date(now).toISOString(), earliest=new Date(now-2*60*60_000).toISOString();
    const {data,error}=await admin.from("social_deliveries")
      .select("id,social_posts!inner(status,scheduled_at)").eq("business_id",FRIEDRICH_BUSINESS_ID)
      .eq("state","queued").like("idempotency_key","friedrich-v1:%")
      .or("and(status.eq.scheduled,scheduled_at.lte."+cutoff+",scheduled_at.gt."+earliest+")",{referencedTable:"social_posts"})
      .order("created_at",{ascending:true}).limit(3);
    if (error) return reply(503,{error:"friedrich_delivery_list_unavailable"});
    const results=[];
    for (const delivery of data ?? []) results.push(await runFriedrichDelivery(admin,delivery.id));
    return reply(200,{results});
  }

  if (action === "scheduled_feed_scan") {
    const candidate = req.headers.get("X-Social-Scheduler-Secret");
    const { data: valid, error } = await admin.rpc("verify_social_feed_scheduler_secret", { candidate });
    if (error || valid !== true) return reply(401, { error: "unauthorized" });
    await admin.from("social_meta_sessions").delete().lt("expires_at", new Date().toISOString());
    return reply(200, await scanWebsiteFeeds(admin));
  }

  const authHeader = req.headers.get("Authorization");
  const token = authHeader?.match(/^Bearer\s+(.+)$/i)?.[1];
  if (!token) return reply(401, { error: "unauthorized" });
  const { data: auth, error: authError } = await admin.auth.getUser(token);
  if (authError || !auth.user) return reply(401, { error: "unauthorized" });
  const businessId = input.businessId;

  if (action === "businesses") {
    const { data: memberships, error } = await admin.from("business_members").select("business_id").eq("user_id", auth.user.id);
    if (error) return reply(503, { error: "membership_unavailable" });
    const ids = [...new Set((memberships ?? []).map((x: { business_id: string }) => x.business_id))];
    if (!ids.length) return reply(200, { businesses: [] });
    const { data, error: businessError } = await admin.from("businesses").select("id,name").in("id", ids);
    if (businessError) return reply(503, { error: "businesses_unavailable" });
    return reply(200, { businesses: (data ?? []).filter((x: { id: string }) => ids.includes(x.id)) });
  }

  if (typeof businessId !== "string" || !/^[0-9a-f-]{36}$/i.test(businessId)) return reply(400, { error: "invalid_business" });
  const { data: member } = await admin.from("business_members").select("business_id,role").eq("business_id", businessId).eq("user_id", auth.user.id).maybeSingle();
  if (!member) return reply(403, { error: "forbidden" });
  if (["approve", "schedule", "verify_original_media", "meta_start", "meta_finish", "meta_connect"].includes(action) && !["owner", "admin"].includes(member.role)) return reply(403, { error: "approval_role_required" });

  if (["meta_start", "meta_finish", "meta_connect"].includes(action)) {
    const isFriedrich = businessId === FRIEDRICH_BUSINESS_ID;
    if (!isFriedrich) {
      // The Markus workspace must never fall back to the generic Meta asset picker.
      const { data: selectedBusiness, error: nameError } = await admin.from("businesses")
        .select("name").eq("id",businessId).maybeSingle();
      if (nameError || !selectedBusiness) return reply(503,{error:"businesses_unavailable"});
      if (businessId === Deno.env.get("MARKUS_SOCIAL_BUSINESS_ID") ||
          /^Markus Ruess(?:\s*[–-]\s*Social)?$/i.test(selectedBusiness.name?.trim() || "")) {
        return reply(409,{error:"use_markus_instagram_login"});
      }
    }
    const platform = isFriedrich ? friedrichPlatform(input.platform) : null;
    if (isFriedrich && !platform) return reply(400, { error: "invalid_meta_account" });
    let config;
    try { config = isFriedrich ? friedrichMetaConfig(Deno.env, platform) : metaConfig(Deno.env); } catch { /* Invalid key. */ }
    if (!config) return reply(503, { error: "meta_not_configured" });
    if (action === "meta_start") {
      const state = randomState();
      const hash = await stateHash(state);
      const { error } = await admin.from("social_meta_sessions").insert({
        state_hash: hash, business_id: businessId, user_id: auth.user.id,
        expires_at: new Date(Date.now()+10*60_000).toISOString(),
        ...(isFriedrich ? { candidates: { friedrichOAuth: platform } } : {}),
      });
      if (error) return reply(503, { error: "meta_session_unavailable" });
      return reply(200, { url: isFriedrich ? friedrichLoginUrl(platform, state) : metaLoginUrl(config.appId, state) });
    }
    const hash = await stateHash(input.state);
    if (!hash) return reply(400, { error: "invalid_meta_state" });
    if (action === "meta_finish") {
      const code = input.code;
      if (typeof code !== "string" || !/^[A-Za-z0-9_-]{10,2048}$/.test(code)) return reply(400, { error: "invalid_meta_code" });
      if (isFriedrich) {
        const { data: pending, error: pendingError } = await admin.from("social_meta_sessions")
          .select("candidates").eq("state_hash", hash).eq("business_id", businessId).eq("user_id", auth.user.id).maybeSingle();
        if (pendingError || !friedrichSessionMatches(pending?.candidates, platform)) {
          return reply(409, { error: "meta_session_expired" });
        }
      }
      const { data: claimed, error: claimError } = await admin.rpc("claim_social_meta_state", { p_hash: hash, p_business: businessId, p_user: auth.user.id });
      if (claimError || claimed !== true) return reply(409, { error: "meta_session_expired" });
      try {
        const token = await exchangeCode(code, config);
        const candidates = isFriedrich ? await friedrichCandidates(token, config, fetch, friedrichPublishPlatformEnabled(Deno.env,platform)) : await pageCandidates(token, config);
        const { error } = await admin.from("social_meta_sessions").update({ candidates }).eq("state_hash", hash).eq("business_id", businessId).eq("user_id", auth.user.id);
        if (error) return reply(503, { error: "meta_session_unavailable" });
        return reply(200, { candidates: candidates.map(safeCandidate) });
      } catch { return reply(502, { error: "meta_authorization_failed" }); }
    }
    if (action === "meta_connect") {
      const id = input.accountId, platform = input.platform;
      if (typeof id !== "string" || !/^\d+$/.test(id) || !["facebook","instagram"].includes(platform)) return reply(400, { error: "invalid_meta_account" });
      const { data: session, error: lookupError } = await admin.from("social_meta_sessions")
        .select("candidates,expires_at,consumed_at").eq("state_hash",hash).eq("business_id",businessId).eq("user_id",auth.user.id).maybeSingle();
      if (lookupError || !session || !session.consumed_at || Date.parse(session.expires_at)<Date.now()) return reply(409,{error:"meta_session_expired"});
      const candidate = Array.isArray(session.candidates) ? session.candidates.find((x: { id:string; platform:string })=>x.id===id&&x.platform===platform) : null;
      if (!candidate || (isFriedrich && !friedrichCandidateMatches(candidate, config))) return reply(403, { error: "meta_account_not_granted" });
      // Default remains read-only unless Meta actually granted the required exact-app write scope.
      const publishAuthorized = isFriedrich && candidate.publishScopeVerified === true && friedrichPublishPlatformEnabled(Deno.env,platform);
      const { data: channel, error: channelError } = await admin.from("social_channels").upsert({
        business_id:businessId,platform,external_account_id:id,display_name:candidate.name,
        status:"pending",publish_authorized:publishAuthorized,
      },{onConflict:"business_id,platform,external_account_id"}).select("id").single();
      if (channelError || !channel) return reply(503,{error:"meta_channel_unavailable"});
      const { error: credentialError } = await admin.from("social_meta_credentials").upsert({
        channel_id:channel.id,business_id:businessId,encrypted_token:candidate.encrypted,page_id:candidate.pageId,updated_at:new Date().toISOString(),
      },{onConflict:"channel_id"});
      if (credentialError) return reply(503,{error:"meta_credential_unavailable"});
      const { error: readyError } = await admin.from("social_channels").update({status:"connected"}).eq("id",channel.id).eq("business_id",businessId);
      if (readyError) return reply(503,{error:"meta_channel_unavailable"});
      return reply(200,{ channel:{id:channel.id,platform,display_name:candidate.name,status:"connected",publish_authorized:publishAuthorized} });
    }
  }

  if (action === "friedrich_queue" || action === "friedrich_run_delivery") {
    if (businessId !== FRIEDRICH_BUSINESS_ID || !["owner","admin"].includes(member.role)) return reply(403,{error:"forbidden"});
    if (!friedrichEnabled(Deno.env)) return reply(503,{error:"friedrich_publish_disabled"});
    const uuid=(x: unknown)=>typeof x==="string" && /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(x);
    if (action === "friedrich_run_delivery") {
      if (!uuid(input.deliveryId)) return reply(400,{error:"invalid_delivery"});
      return reply(200,await runFriedrichDelivery(admin,input.deliveryId as string));
    }
    const {postId,channelId}=input;
    if (!uuid(postId) || !uuid(channelId)) return reply(400,{error:"invalid_delivery"});
    const [postResult,channelResult]=await Promise.all([
      admin.from("social_posts").select("id,body,original_media_url,source_image_url,media_verified")
        .eq("business_id",businessId).eq("id",postId).maybeSingle(),
      admin.from("social_channels").select("id,business_id,platform,external_account_id,display_name,status,publish_authorized")
        .eq("business_id",businessId).eq("id",channelId).maybeSingle(),
    ]);
    if (postResult.error || channelResult.error) return reply(503,{error:"friedrich_delivery_unavailable"});
    const config=publishConfig(channelResult.data);
    if (!exactFriedrichChannel(channelResult.data,config)) return reply(409,{error:"friedrich_channel_not_ready"});
    if (!validateFriedrichContent(postResult.data,config.platform)) return reply(409,{error:"friedrich_content_not_ready"});
    const {data: deliveryId,error}=await admin.rpc("queue_friedrich_meta_delivery",{
      p_post:postId,p_channel:channelId,p_user:auth.user.id,p_target:config.target,
    });
    if (error) return reply(503,{error:"friedrich_delivery_unavailable"});
    if (!deliveryId) return reply(409,{error:"already_queued_or_not_approved"});
    return reply(201,{deliveryId});
  }

  if (action === "dashboard") {
    const month = input.month;
    if (typeof month !== "string" || !/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) return reply(400, { error: "invalid_month" });
    const [posts, channels, deliveries, sources, analytics] = await Promise.all([
      admin.from("social_posts").select("id,business_id,body,original_media_url,source_image_url,source_url,source_published_at,media_verified,status,scheduled_at,approved_by,created_at").eq("business_id", businessId).order("created_at", { ascending: false }).limit(200),
      admin.from("social_channels").select("id,business_id,platform,display_name,status,publish_authorized").eq("business_id", businessId).order("created_at", { ascending: false }).limit(100),
      admin.from("social_deliveries").select(businessId === FRIEDRICH_BUSINESS_ID && ["owner","admin"].includes(member.role) ? "id,business_id,post_id,channel_id,state" : "business_id,state").eq("business_id", businessId).limit(1000),
      admin.from("social_sources").select("id,business_id,website_url,enabled,last_checked_at,last_error").eq("business_id", businessId).limit(20),
      admin.from("social_metric_snapshots").select("business_id,provider,period_start,period_end,fetched_at,source_label,data").eq("business_id", businessId).order("fetched_at", { ascending: false }).limit(50),
    ]);
    const [postsResult,channelsResult,deliveriesResult,sourcesResult,analyticsResult]=[posts,channels,deliveries,sources,analytics];
    if (postsResult.error || channelsResult.error || deliveriesResult.error || sourcesResult.error || analyticsResult.error) return reply(503, { error: "dashboard_unavailable" });
    return reply(200, { posts: postsResult.data ?? [], channels: channelsResult.data ?? [], deliveries: deliveriesResult.data ?? [], sources: sourcesResult.data ?? [], analytics: analyticsResult.data ?? [], friedrichPublish: businessId === FRIEDRICH_BUSINESS_ID && ["owner","admin"].includes(member.role) && friedrichEnabled(Deno.env) });
  }

  if (action === "scan_website_feed") {
    const result = await scanWebsiteFeeds(admin, businessId);
    if (result.error) return reply(503, result);
    return reply(200, result);
  }

  if (action === "create_draft") {
    const body = typeof input.body === "string" ? input.body.trim() : "";
    if (!body || body.length > 5000) return reply(400, { error: "body_required_or_too_long" });
    const { data, error } = await admin.from("social_posts").insert({ business_id: businessId, body, status: "draft" }).select("id,business_id,body,status,scheduled_at,created_at").single();
    if (error) return reply(503, { error: "save_failed" });
    return reply(201, { post: data });
  }

  if (action === "verify_original_media") {
    const postId = input.postId;
    if (typeof postId !== "string" || !/^[0-9a-f-]{36}$/i.test(postId)) return reply(400, { error: "invalid_post" });
    const { data: post } = await admin.from("social_posts").select("id,status,source_image_url,original_media_url").eq("business_id", businessId).eq("id", postId).maybeSingle();
    if (!post || !post.source_image_url || post.original_media_url !== post.source_image_url || !["draft", "pending_approval"].includes(post.status)) return reply(409, { error: "original_media_not_verifiable" });
    const { data, error } = await admin.from("social_posts").update({ media_verified: true }).eq("business_id", businessId).eq("id", postId).select("id,business_id,body,media_verified,status,source_url,source_image_url").single();
    if (error) return reply(503, { error: "update_failed" });
    return reply(200, { post: data });
  }

  if (action === "submit_approval" || action === "approve" || action === "schedule") {
    const postId = input.postId;
    if (typeof postId !== "string" || !/^[0-9a-f-]{36}$/i.test(postId)) return reply(400, { error: "invalid_post" });
    const { data: post, error: findError } = await admin.from("social_posts").select("id,status,source_image_url,media_verified").eq("business_id", businessId).eq("id", postId).maybeSingle();
    if (findError || !post) return reply(404, { error: "post_not_found" });
    if (action === "approve" && post.source_image_url && !post.media_verified) return reply(409, { error: "original_media_not_verified" });
    let patch: Record<string, unknown>;
    if (action === "submit_approval" && post.status === "draft") patch = { status: "pending_approval" };
    else if (action === "approve" && post.status === "pending_approval") patch = { status: "approved", approved_by: auth.user.id };
    else if (action === "schedule" && post.status === "approved") {
      const scheduledAt = input.scheduledAt;
      const timestamp = typeof scheduledAt === "string" ? Date.parse(scheduledAt) : NaN;
      if (!Number.isFinite(timestamp) || timestamp <= Date.now()) return reply(400, { error: "schedule_must_be_future" });
      patch = { status: "scheduled", scheduled_at: new Date(timestamp).toISOString() };
    } else return reply(409, { error: "invalid_state_transition" });
    const { data, error } = await admin.from("social_posts").update(patch).eq("business_id", businessId).eq("id", postId).select("id,business_id,body,status,scheduled_at,approved_by,created_at").single();
    if (error) return reply(503, { error: "update_failed" });
    return reply(200, { post: data });
  }

  return reply(400, { error: "unknown_action" });
});
