import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { parseWordPressFeed, eligibleFeedItems, draftBody } from "./rss-ingest.mjs";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-social-scheduler-secret",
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

  if (action === "scheduled_feed_scan") {
    const candidate = req.headers.get("X-Social-Scheduler-Secret");
    const { data: valid, error } = await admin.rpc("verify_social_feed_scheduler_secret", { candidate });
    if (error || valid !== true) return reply(401, { error: "unauthorized" });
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
  if (["approve", "schedule", "verify_original_media"].includes(action) && !["owner", "admin"].includes(member.role)) return reply(403, { error: "approval_role_required" });

  if (action === "dashboard") {
    const month = input.month;
    if (typeof month !== "string" || !/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) return reply(400, { error: "invalid_month" });
    const [posts, channels, deliveries, sources, analytics] = await Promise.all([
      admin.from("social_posts").select("id,business_id,body,original_media_url,source_image_url,source_url,source_published_at,media_verified,status,scheduled_at,approved_by,created_at").eq("business_id", businessId).order("created_at", { ascending: false }).limit(200),
      admin.from("social_channels").select("id,business_id,platform,display_name,status,publish_authorized").eq("business_id", businessId).order("created_at", { ascending: false }).limit(100),
      admin.from("social_deliveries").select("business_id,state").eq("business_id", businessId).limit(1000),
      admin.from("social_sources").select("id,business_id,website_url,enabled,last_checked_at,last_error").eq("business_id", businessId).limit(20),
      admin.from("social_metric_snapshots").select("business_id,provider,period_start,period_end,fetched_at,source_label,data").eq("business_id", businessId).order("fetched_at", { ascending: false }).limit(50),
    ]);
    const [postsResult,channelsResult,deliveriesResult,sourcesResult,analyticsResult]=[posts,channels,deliveries,sources,analytics];
    if (postsResult.error || channelsResult.error || deliveriesResult.error || sourcesResult.error || analyticsResult.error) return reply(503, { error: "dashboard_unavailable" });
    return reply(200, { posts: postsResult.data ?? [], channels: channelsResult.data ?? [], deliveries: deliveriesResult.data ?? [], sources: sourcesResult.data ?? [], analytics: analyticsResult.data ?? [] });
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
