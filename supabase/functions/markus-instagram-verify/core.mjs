export const MARKUS_HANDLE = "mrschwanberg";
export const MARKUS_PROFILE = "https://www.facebook.com/profile.php?id=1508673389";
export const REDIRECT_URI = "https://sjnwfwcpgwsavygewwzb.supabase.co/functions/v1/markus-instagram-verify";
export const SCOPES = ["instagram_business_basic"];
export const uuid = value => typeof value === "string" && /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(value);
export const numericId = value => typeof value === "string" && /^\d{5,30}$/.test(value);
const enc = new TextEncoder();
const dec = new TextDecoder();
const iso = () => Date.now();
const day = 864e5;

export function config(env) {
  const business = env.get("MARKUS_INSTAGRAM_OWNER_UUID");
  const account = env.get("MARKUS_INSTAGRAM_USER_ID");
  const client = env.get("MARKUS_INSTAGRAM_APP_ID");
  const secret = env.get("MARKUS_INSTAGRAM_APP_SECRET");
  const version = env.get("MARKUS_INSTAGRAM_API_VERSION") || "v27.0";
  let key;
  try { key = Uint8Array.from(atob(env.get("MARKUS_INSTAGRAM_TOKEN_KEY") || ""), x => x.charCodeAt(0)); } catch { return null; }
  if (!uuid(business) || !numericId(account) || !numericId(client) || !secret || key.length !== 32 || !/^v\d{1,2}\.0$/.test(version)) return null;
  return {business, account, client, secret, version, key};
}
export function loginUrl(cfg, state) {
  const url = new URL("https://www.instagram.com/oauth/authorize");
  url.search = new URLSearchParams({client_id:cfg.client,redirect_uri:REDIRECT_URI,response_type:"code",scope:SCOPES.join(","),state,enable_fb_login:"0"});
  return url.href;
}
export function freshState() {
  return Array.from(crypto.getRandomValues(new Uint8Array(32)), x=>x.toString(16).padStart(2,"0")).join("");
}
export async function oauthHash(state) {
  if(typeof state!=="string"||!/^[a-f0-9]{64}$/.test(state)) return null;
  return Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",enc.encode("markus-instagram:"+state))), x=>x.toString(16).padStart(2,"0")).join("");
}
async function request(url, init, fx) {
  const resp = await fx(url.href, {...init,redirect:"error",signal:AbortSignal.timeout(12000)});
  const body = await resp.json().catch(()=>({}));
  if (!resp.ok || body.error) throw new Error("instagram_request_failed");
  return body;
}
function graph(cfg, path) { return new URL("https://graph.instagram.com/"+cfg.version+"/"+path); }
function bearer(token) { return {"Accept":"application/json","Authorization":"Bearer "+token}; }
const isToken = token => typeof token==="string" && token.length>=20 && token.length<=4096 && !/\s/.test(token);
function payload(body, now, publishScope) {
  if (!isToken(body.access_token) || !Number.isFinite(body.expires_in) || body.expires_in <= 0 || body.expires_in > 65*86400) throw new Error("instagram_credentials_invalid");
  return {token:body.access_token, expiresAt:now+body.expires_in*1000, issuedAt:now, publishScope};
}
export function matchesIdentity(profile, cfg) {
  const id = profile?.user_id ?? profile?.id;
  return numericId(id) && id===cfg.account && profile?.username?.toLowerCase()===MARKUS_HANDLE;
}
export async function verifyIdentity(cfg, token, fx=fetch) {
  const me=graph(cfg,"me"); me.searchParams.set("fields","id,user_id,username");
  const identity=await request(me,{headers:bearer(token)},fx);
  if (!matchesIdentity(identity,cfg)) throw new Error("instagram_wrong_account");
}
export async function connectCredential(cfg, code, fx=fetch, now=iso()) {
  if(typeof code!=="string"||!/^[A-Za-z0-9_-]{10,4096}$/.test(code)) throw new Error("instagram_code_invalid");
  const body=new URLSearchParams({client_id:cfg.client,client_secret:cfg.secret,redirect_uri:REDIRECT_URI,grant_type:"authorization_code",code});
  const short=await request(new URL("https://api.instagram.com/oauth/access_token"),{method:"POST",body},fx);
  const grant=short.data?.[0] ?? short;
  const permissions=Array.isArray(grant.permissions)?grant.permissions:String(grant.permissions||"").split(/[,\s]+/);
  if(!isToken(grant.access_token)||!permissions.includes(SCOPES[0])) throw new Error("instagram_scope_missing");
  const exchange=new URL("https://graph.instagram.com/access_token");
  // Instagram's documented long-lived exchange uses server-to-server query parameters.
  exchange.search=new URLSearchParams({grant_type:"ig_exchange_token",client_secret:cfg.secret,access_token:grant.access_token});
  const cred=payload(await request(exchange,{},fx),now,permissions.includes(SCOPES[1]));
  await verifyIdentity(cfg,cred.token,fx);
  return cred;
}
function aad(cfg) { return enc.encode("markus-instagram-v1:"+cfg.business+":"+cfg.account); }
const aes = (cfg,usage) => crypto.subtle.importKey("raw",cfg.key,"AES-GCM",false,[usage]);
export async function seal(cfg, cred) {
  const iv=crypto.getRandomValues(new Uint8Array(12));
  const box=new Uint8Array(await crypto.subtle.encrypt({name:"AES-GCM",iv,additionalData:aad(cfg)},await aes(cfg,"encrypt"),enc.encode(JSON.stringify(cred))));
  return "markus-ig-v1:"+btoa(String.fromCharCode(...iv,...box));
}
export async function unseal(cfg, data) {
  if(typeof data!=="string"||!data.startsWith("markus-ig-v1:")||data.length>12000) throw new Error("instagram_credentials_invalid");
  const bytes=Uint8Array.from(atob(data.slice("markus-ig-v1:".length)),x=>x.charCodeAt(0));
  const cred=JSON.parse(dec.decode(await crypto.subtle.decrypt({name:"AES-GCM",iv:bytes.slice(0,12),additionalData:aad(cfg)},await aes(cfg,"decrypt"),bytes.slice(12))));
  if(!isToken(cred.token)||!Number.isFinite(cred.expiresAt)||!Number.isFinite(cred.issuedAt)||typeof cred.publishScope!=="boolean") throw new Error("instagram_credentials_invalid");
  return cred;
}
