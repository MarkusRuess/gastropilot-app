const redirectUri = "https://genussweltbaden.at/social/";
const graphVersion = "v27.0";
const permissions = "pages_show_list,pages_read_engagement,instagram_basic";
const encoder = new TextEncoder();

export function metaConfig(env) {
  const appId=env.get("META_APP_ID"),secret=env.get("META_APP_SECRET"),key=env.get("META_TOKEN_KEY");
  if (!appId || !secret || !key) return null;
  const decoded=Uint8Array.from(atob(key),c=>c.charCodeAt(0));
  if (decoded.length!==32) return null;
  return {appId,secret,key:decoded};
}
export function metaLoginUrl(appId,state) {
  const url=new URL(`https://www.facebook.com/${graphVersion}/dialog/oauth`);
  for(const [key,value] of Object.entries({client_id:appId,redirect_uri:redirectUri,response_type:"code",scope:permissions,state}))url.searchParams.set(key,value);
  return url.href;
}
export function randomState() { return Array.from(crypto.getRandomValues(new Uint8Array(32)),n=>n.toString(16).padStart(2,"0")).join(""); }
export async function stateHash(state) {
  if(typeof state!=="string" || !/^[0-9a-f]{64}$/.test(state)) return null;
  return Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",encoder.encode(state))),n=>n.toString(16).padStart(2,"0")).join("");
}
async function cipherKey(raw){return crypto.subtle.importKey("raw",raw,"AES-GCM",false,["encrypt"]);}
export async function encryptToken(token,raw,businessId){
  const iv=crypto.getRandomValues(new Uint8Array(12));
  const encrypted=new Uint8Array(await crypto.subtle.encrypt({name:"AES-GCM",iv,additionalData:encoder.encode(businessId)},await cipherKey(raw),encoder.encode(token)));
  return btoa(String.fromCharCode(...iv,...encrypted));
}
export async function graphGet(path,token,fetchImpl=fetch){
  const url=new URL(`https://graph.facebook.com/${graphVersion}/${path}`);
  url.searchParams.set("access_token",token);
  const result=await fetchImpl(url.href,{headers:{Accept:"application/json"},signal:AbortSignal.timeout(15000)});
  const body=await result.json().catch(()=>({}));
  if(!result.ok || body.error) throw new Error("meta_request_failed");
  return body;
}
export async function exchangeCode(code,config,fetchImpl=fetch){
  const url=new URL(`https://graph.facebook.com/${graphVersion}/oauth/access_token`);
  for(const [key,value] of Object.entries({client_id:config.appId,client_secret:config.secret,redirect_uri:redirectUri,code}))url.searchParams.set(key,value);
  const response=await fetchImpl(url.href,{signal:AbortSignal.timeout(15000)});
  const body=await response.json().catch(()=>({}));
  if(!response.ok || !body.access_token)throw new Error("meta_exchange_failed");
  return body.access_token;
}
export async function pageCandidates(token,config,fetchImpl=fetch){
  const result=await graphGet("me/accounts?fields=id,name,access_token,tasks,instagram_business_account{id,username}&limit=100",token,fetchImpl);
  const candidates=[];
  for(const page of result.data??[]){
    if(!/^\d+$/.test(page.id??"") || typeof page.access_token!=="string")continue;
    const encrypted=await encryptToken(page.access_token,config.key,page.id);
    candidates.push({platform:"facebook",id:page.id,name:page.name??"Facebook-Seite",pageId:page.id,encrypted});
    const ig=page.instagram_business_account;
    if(ig && /^\d+$/.test(ig.id??""))candidates.push({platform:"instagram",id:ig.id,name:ig.username??"Instagram",pageId:page.id,encrypted});
  }
  return candidates;
}
export const safeCandidate=({platform,id,name,pageId})=>({platform,id,name,pageId});
