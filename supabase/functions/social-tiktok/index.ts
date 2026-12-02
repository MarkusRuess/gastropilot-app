import { createClient } from "npm:@supabase/supabase-js@2.120.0";
import { allowed, authorize, config, exchange, hashState, newState, seal, SITE, snapshot, unseal, USERNAME, verifyAccount } from "./tiktok.mjs";

const headers = {
  "Access-Control-Allow-Origin": SITE,
  "Access-Control-Allow-Headers": "authorization, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Cache-Control":"no-store", "Content-Type":"application/json; charset=utf-8",
};
const json = (status: number, data: unknown) => new Response(JSON.stringify(data), {status, headers});
const err = (status: number, error: string) => json(status,{error});
const expires = (seconds: number) => new Date(Date.now() + seconds*1000).toISOString();
const now = () => new Date().toISOString();
const known = new Set(["tiktok_reconnect","tiktok_missing_permissions","tiktok_wrong_account","tiktok_provider_error"]);

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response(null,{status:204,headers});
  if (req.method !== "POST") return err(405,"method_not_allowed");
  const url = Deno.env.get("SUPABASE_URL"), key = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!url || !key) return err(503,"tiktok_not_configured");
  const admin = createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false}});
  const bearer = req.headers.get("Authorization")?.match(/^Bearer (.+)$/i)?.[1];
  if (!bearer) return err(401,"unauthorized");
  const {data:auth,error:authError} = await admin.auth.getUser(bearer);
  if (authError || !auth.user) return err(401,"unauthorized");
  const input = await req.json().catch(() => null);
  const business = Deno.env.get("TIKTOK_JUDITH_BUSINESS_ID");
  if (!business) return err(503,"tiktok_not_configured");
  if (input?.businessId !== business) return err(403,"forbidden");
  const {data:member,error:memberError} = await admin.from("business_members").select("role").eq("business_id",business).eq("user_id",auth.user.id).maybeSingle();
  if (memberError) return err(503,"tiktok_storage_error");
  if (!allowed(business,input.businessId,member?.role)) return err(403,"forbidden");
  const cfg = config(Deno.env);
  if (!cfg) return err(503,"tiktok_not_configured");

  try {
    const connection = () => admin.from("social_tiktok_connections");
    if (input.action === "start") {
      const state = newState();
      await admin.from("social_tiktok_states").delete().eq("business_id",business).lt("expires_at",now());
      const {error} = await admin.from("social_tiktok_states").insert({
        state_hash:await hashState(state), business_id:business, user_id:auth.user.id, expires_at:expires(600),
      });
      if (error) return err(503,"tiktok_storage_error");
      return json(200,{url:authorize(cfg.client,state)});
    }
    if (input.action === "finish") {
      const hash = await hashState(input.state);
      if (!hash || typeof input.code !== "string" || !/^[\x21-\x7e]{8,2048}$/.test(input.code)) return err(400,"tiktok_session_expired");
      // A conditional DELETE with RETURNING is a single atomic claim; replay cannot exchange twice.
      const {data:claimed,error} = await admin.from("social_tiktok_states").delete().eq("state_hash",hash)
        .eq("business_id",business).eq("user_id",auth.user.id).gt("expires_at",now()).select("state_hash").maybeSingle();
      if (error) return err(503,"tiktok_storage_error");
      if (!claimed) return err(409,"tiktok_session_expired");
      const tokens = await exchange(cfg,{code:input.code});
      await verifyAccount(tokens.access,tokens.account);
      const {error:saveError} = await connection().upsert({
        business_id:business,open_id:tokens.account,username:USERNAME,revision:crypto.randomUUID(),
        encrypted_tokens:await seal({access:tokens.access,refresh:tokens.refresh},cfg.key,business,tokens.account),
        access_until:expires(tokens.accessSeconds),refresh_until:expires(tokens.refreshSeconds),refresh_lock_until:null,updated_at:now(),
      },{onConflict:"business_id"});
      if (saveError) return err(503,"tiktok_storage_error");
      return json(200,{connected:true,username:USERNAME});
    }
    if (input.action === "status") {
      const {data,error} = await connection().select("username,refresh_until").eq("business_id",business).maybeSingle();
      if (error) return err(503,"tiktok_storage_error");
      return json(200,{connected:!!data && data.refresh_until > now(),username:data?.username ?? USERNAME});
    }
    if (input.action !== "stats") return err(400,"unknown_action");

    const {data:row,error} = await connection().select("*").eq("business_id",business).maybeSingle();
    if (error) return err(503,"tiktok_storage_error");
    if (!row || row.refresh_until <= now()) return err(409,"tiktok_reconnect");
    let {access,refresh} = await unseal(row.encrypted_tokens,cfg.key,business,row.open_id);
    if (row.access_until <= expires(90)) {
      const lease = expires(30);
      const moment = now();
      const {data:claimed,error:lockError} = await connection().update({refresh_lock_until:lease})
        .eq("business_id",business).eq("revision",row.revision)
        .or(`refresh_lock_until.is.null,refresh_lock_until.lt.${moment}`).select("revision").maybeSingle();
      if (lockError) return err(503,"tiktok_storage_error");
      if (!claimed) return err(409,"tiktok_refresh_busy");
      try {
        const tokens = await exchange(cfg,{refresh});
        if (tokens.account !== row.open_id) return err(409,"tiktok_wrong_account");
        const {data:saved,error:saveError} = await connection().update({
          encrypted_tokens:await seal({access:tokens.access,refresh:tokens.refresh},cfg.key,business,row.open_id),
          access_until:expires(tokens.accessSeconds),refresh_until:expires(tokens.refreshSeconds),
          revision:crypto.randomUUID(),refresh_lock_until:null,updated_at:now(),
        }).eq("business_id",business).eq("revision",row.revision).eq("refresh_lock_until",lease).select("revision").maybeSingle();
        if (saveError || !saved) return err(503,"tiktok_storage_error");
        access = tokens.access;
      } finally {
        await connection().update({refresh_lock_until:null}).eq("business_id",business)
          .eq("revision",row.revision).eq("refresh_lock_until",lease);
      }
    }
    return json(200,{...await snapshot(access,row.open_id),checkedAt:now()});
  } catch (error) {
    const code = error instanceof Error && known.has(error.message) ? error.message : "tiktok_provider_error";
    return err(502,code);
  }
});
