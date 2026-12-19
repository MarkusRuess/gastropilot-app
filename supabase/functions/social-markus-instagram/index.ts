import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { MARKUS_HANDLE, config, loginUrl, freshState, oauthHash, connectCredential, seal, unseal, verifyIdentity, refreshCredential, eligibleImage, preparePhoto, releasePhoto, uuid, scheduleDate, schedulerAllowed } from "./markus-instagram.mjs";

const headers = {
  "Access-Control-Allow-Origin":"https://genussweltbaden.at",
  "Access-Control-Allow-Headers":"authorization, apikey, content-type",
  "Access-Control-Allow-Methods":"POST, OPTIONS",
  "Cache-Control":"no-store", "Content-Type":"application/json",
};
const reply=(status:number,body:unknown)=>new Response(JSON.stringify(body),{status,headers});
const error=(status:number,code:string)=>reply(status,{error:code});

type Database=ReturnType<typeof createClient>;
type Config=NonNullable<ReturnType<typeof config>>;
type Credential=Awaited<ReturnType<typeof unseal>>;
type Channel={id:string;status:string;publish_authorized:boolean;};
type Stored={encrypted_token:string;};
type Photo={id:string;body:string;original_media_url:string;};

async function loadWriteConnection(db:Database,cfg:Config){
  const {data:ch,error:chError}=await db.from("social_channels").select("id,status,publish_authorized")
    .eq("business_id",cfg.business).eq("platform","instagram").eq("external_account_id",cfg.account).maybeSingle();
  if(chError||ch?.status!=="connected"||!ch.publish_authorized)return null;
  const {data:storage,error:storageError}=await db.from("social_meta_credentials").select("encrypted_token")
    .eq("channel_id",ch.id).eq("business_id",cfg.business).eq("page_id",cfg.account).maybeSingle();
  if(storageError||!storage)return null;
  try{
    const cred=await unseal(cfg,storage.encrypted_token);
    return cred.publishScope&&cred.expiresAt>Date.now()?{ch,storage,cred}:null;
  }catch{return null;}
}

async function publishClaimed(db:Database,cfg:Config,ch:Channel,storage:Stored,cred:Credential,post:Photo,deliveryId:string){
  const business=cfg.business;
  let providerId;
  try{
    const next=await refreshCredential(cfg,cred);
    if(next!==cred){
      const encrypted=await seal(cfg,next);
      const {data:saved,error:e}=await db.from("social_meta_credentials").update({encrypted_token:encrypted,updated_at:new Date().toISOString()})
        .eq("channel_id",ch.id).eq("business_id",business).eq("encrypted_token",storage.encrypted_token).select("channel_id").maybeSingle();
      if(e||!saved)throw new Error("instagram_credentials_changed");
      cred=next;
    }
    const container=await preparePhoto(cfg,cred,{imageUrl:post.original_media_url,caption:post.body});
    providerId=await releasePhoto(cfg,cred,container);
  }catch{
    await db.from("social_deliveries").update({state:"unknown",error_code:"instagram_delivery_needs_review"})
      .eq("business_id",business).eq("id",deliveryId).eq("state","in_progress");
    return error(502,"instagram_delivery_needs_review");
  }
  const {data:receipt,error:receiptError}=await db.from("social_deliveries").update({state:"published",provider_post_id:providerId})
    .eq("business_id",business).eq("id",deliveryId).eq("state","in_progress").select("id").maybeSingle();
  if(receiptError||!receipt)return error(503,"instagram_delivery_needs_review");
  await db.from("social_posts").update({status:"published"}).eq("business_id",business).eq("id",post.id).in("status",["approved","scheduled"]);
  return reply(200,{published:true,providerId,platform:"instagram",facebookPersonal:"not_published_by_api"});
}

Deno.serve(async (req:Request)=>{
  if(req.method==="OPTIONS")return new Response(null,{status:204,headers});
  if(req.method!=="POST")return error(405,"method_not_allowed");
  const cfg=config(Deno.env);
  if(!cfg)return error(503,"markus_instagram_not_configured");
  const serverKey=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY"),serverUrl=Deno.env.get("SUPABASE_URL");
  if(!serverKey||!serverUrl)return error(503,"service_unavailable");
  const db=createClient(serverUrl,serverKey,{auth:{persistSession:false,autoRefreshToken:false}});
  let input;
  try { input=await req.json(); } catch { return error(400,"invalid_json"); }
  if(!input||typeof input!=="object")return error(400,"invalid_json");
  if(input.action==="markus_instagram_dispatch_due"){
    if(!await schedulerAllowed(Deno.env,req.headers.get("X-Markus-IG-Scheduler-Secret")))return error(401,"unauthorized");
    if(!cfg.enableWrite)return error(409,"instagram_write_disabled");
    const connection=await loadWriteConnection(db,cfg);
    if(!connection)return error(409,"instagram_reconnect_required");
    const {ch,storage,cred}=connection;
    const {data:claims,error:e}=await db.rpc("claim_markus_ig_due",{p_business:cfg.business,p_channel:ch.id,p_external:cfg.account});
    if(e)return error(503,"instagram_delivery_unavailable");
    const claim=claims?.[0];
    if(!claim)return reply(200,{processed:0});
    return await publishClaimed(db,cfg,ch,storage,cred,{
      id:claim.post_id,body:claim.body,original_media_url:claim.original_media_url
    },claim.delivery_id);
  }
  const bearer=req.headers.get("Authorization")?.match(/^Bearer ([^\s]+)$/i)?.[1];
  if(!bearer)return error(401,"unauthorized");
  const {data:auth,error:authError}=await db.auth.getUser(bearer);
  if(authError||!auth.user)return error(401,"unauthorized");
  if(input.businessId!==cfg.business)return error(403,"forbidden");
  const user=auth.user.id, business=cfg.business;
  const {data:membership,error:memberError}=await db.from("business_members").select("role").eq("business_id",business).eq("user_id",user).maybeSingle();
  if(memberError||membership?.role!=="owner")return error(403,"approval_role_required");

  if(input.action==="markus_instagram_start"){
    const state=freshState(), hash=await oauthHash(state);
    const {error:e}=await db.from("social_meta_sessions").insert({state_hash:hash,business_id:business,user_id:user,expires_at:new Date(Date.now()+600000).toISOString()});
    return e?error(503,"meta_session_unavailable"):reply(200,{url:loginUrl(cfg,state)});
  }
  if(input.action==="markus_instagram_finish"){
    const hash=await oauthHash(input.state);
    if(!hash||typeof input.code!=="string"||!/^[A-Za-z0-9_-]{10,4096}$/.test(input.code))return error(400,"invalid_meta_state");
    const {data:claimed,error:e}=await db.rpc("claim_social_meta_state",{p_hash:hash,p_business:business,p_user:user});
    if(e||claimed!==true)return error(409,"meta_session_expired");
    let cred,encrypted;
    try{cred=await connectCredential(cfg,input.code);encrypted=await seal(cfg,cred);}
    catch(e){return error(502,e instanceof Error && e.message==="instagram_wrong_account" ? "instagram_wrong_account" : "meta_authorization_failed");}
    const {data:channel,error:channelError}=await db.from("social_channels").upsert({
      business_id:business,platform:"instagram",external_account_id:cfg.account,display_name:"@"+MARKUS_HANDLE,
      status:"pending",publish_authorized:false,
    },{onConflict:"business_id,platform,external_account_id"}).select("id").single();
    if(channelError||!channel)return error(503,"meta_channel_unavailable");
    const {error:credentialError}=await db.from("social_meta_credentials").upsert({
      channel_id:channel.id,business_id:business,encrypted_token:encrypted,page_id:cfg.account,updated_at:new Date().toISOString(),
    },{onConflict:"channel_id"});
    if(credentialError)return error(503,"meta_credential_unavailable");
    const publishReady=cfg.enableWrite&&cred.publishScope;
    const {error:readyError}=await db.from("social_channels").update({status:"connected",publish_authorized:publishReady}).eq("id",channel.id).eq("business_id",business);
    return readyError?error(503,"meta_channel_unavailable"):reply(200,{connected:true,publishReady,handle:MARKUS_HANDLE});
  }
  if(input.action==="markus_instagram_draft"){
    const body=typeof input.body==="string"?input.body.trim():"";
    if(!body||[...body].length>2200||!eligibleImage(input.imageUrl))return error(400,"instagram_photo_invalid");
    const {data:post,error:e}=await db.from("social_posts").insert({
      business_id:business,body,original_media_url:input.imageUrl,source_image_url:input.imageUrl,media_verified:false,status:"draft",
    }).select("id").single();
    return e||!post?error(503,"save_failed"):reply(201,{postId:post.id});
  }
  if(!["markus_instagram_status","markus_instagram_publish","markus_instagram_schedule"].includes(input.action))return error(400,"unknown_action");
  const {data:ch,error:chError}=await db.from("social_channels").select("id,status,publish_authorized").eq("business_id",business).eq("platform","instagram").eq("external_account_id",cfg.account).maybeSingle();
  if(chError)return error(503,"meta_channel_unavailable");
  if(ch?.status!=="connected")return input.action==="markus_instagram_status"?reply(200,{connected:false,publishReady:false}):error(409,"instagram_reconnect_required");
  const {data:storage,error:storageError}=await db.from("social_meta_credentials").select("encrypted_token").eq("channel_id",ch.id).eq("business_id",business).eq("page_id",cfg.account).maybeSingle();
  if(storageError||!storage)return error(409,"instagram_reconnect_required");
  let cred;
  try{
    cred=await unseal(cfg,storage.encrypted_token);
    if(cred.expiresAt<=Date.now())return error(409,"instagram_reconnect_required");
    if(input.action==="markus_instagram_status"){
      await verifyIdentity(cfg,cred.token);
      return reply(200,{connected:true,publishReady:cfg.enableWrite&&ch.publish_authorized&&cred.publishScope,expiresAt:new Date(cred.expiresAt).toISOString()});
    }
    if(!cfg.enableWrite||!ch.publish_authorized||!cred.publishScope)return error(409,"instagram_write_disabled");
  }catch{return error(409,"instagram_reconnect_required");}

  if(!uuid(input.postId)||input.confirmInstagram!==true)return error(400,"instagram_confirmation_required");
  const {data:post,error:postError}=await db.from("social_posts").select("id,body,status,scheduled_at,approved_by,media_verified,original_media_url").eq("business_id",business).eq("id",input.postId).maybeSingle();
  if(postError||!post)return error(404,"post_not_found");
  if(!post.approved_by||!(post.status==="approved"||(post.status==="scheduled"&&Date.parse(post.scheduled_at)<=Date.now()))||
     !post.media_verified||!eligibleImage(post.original_media_url)||!post.body?.trim()||[...post.body].length>2200)return error(409,"instagram_post_not_ready");
  if(input.action==="markus_instagram_schedule"){
    if(!await schedulerAllowed(Deno.env,Deno.env.get("MARKUS_INSTAGRAM_SCHEDULER_SECRET")))return error(409,"instagram_scheduler_disabled");
    const scheduledAt=scheduleDate(input.scheduledAt);
    if(!scheduledAt||post.status!=="approved")return error(409,"instagram_schedule_invalid");
    const {data:delivery,error:e}=await db.rpc("queue_markus_ig_photo",{
      p_business:business,p_channel:ch.id,p_post:post.id,p_owner:user,p_scheduled:scheduledAt,p_external:cfg.account,
    });
    if(e||!delivery)return error(409,"instagram_delivery_already_claimed");
    return reply(200,{scheduled:true,scheduledAt,platform:"instagram",facebookPersonal:"not_published_by_api"});
  }

  // The UNIQUE tenant/post/channel claim makes concurrent attempts safe. An
  // ambiguous provider response never falls back to another channel or retries.
  const {data:delivery,error:claimError}=await db.from("social_deliveries").insert({business_id:business,post_id:post.id,channel_id:ch.id,idempotency_key:"markus-ig:"+post.id,state:"in_progress"}).select("id").single();
  if(claimError?.code==="23505")return error(409,"instagram_delivery_already_claimed");
  if(claimError||!delivery)return error(503,"instagram_delivery_unavailable");
  return await publishClaimed(db,cfg,ch,storage,cred,post,delivery.id);
});
