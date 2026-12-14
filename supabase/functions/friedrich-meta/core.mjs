export const PAGE='112662720577861';
export const IG='17841443026940619';
export const APP_ID='29292130093748775';
export const SCOPES=['pages_show_list','pages_read_engagement','pages_manage_posts','instagram_basic','instagram_content_publish'];
export function consentUrl(version,configId,redirect,state){
 const u=new URL('https://www.facebook.com/'+version+'/dialog/oauth');
 u.search=new URLSearchParams({client_id:APP_ID,config_id:configId,redirect_uri:redirect,response_type:'code',override_default_response_type:'true',state}).toString();
 return u.href;
}
export function authorized(data,now){
 return data?.is_valid===true&&String(data.app_id)===APP_ID&&data.type==='USER'
  &&Array.isArray(data.scopes)&&SCOPES.every(s=>data.scopes.includes(s))
  &&Number.isSafeInteger(data.expires_at)&&(data.expires_at===0||data.expires_at>now+300)
  &&Number.isSafeInteger(data.data_access_expires_at)&&
  (data.data_access_expires_at===0||data.data_access_expires_at>now+300);
}
export const HANDLE='_dasfriedrich';
export function exactRelationship(page,account){
 return page?.id===PAGE&&(page?.instagram_business_account?.id??page?.connected_instagram_account?.id)===IG
   &&account?.id===IG&&account?.username===HANDLE;
}
const ALPH=/^[A-Za-z0-9_-]{43}$/;
const enc=new TextEncoder();
const dec=new TextDecoder();
function b64(a){return btoa(String.fromCharCode(...new Uint8Array(a))).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'');}
function un64(s){return Uint8Array.from(atob(s.replaceAll('-','+').replaceAll('_','/')), c=>c.charCodeAt(0));}
export const random=()=>b64(crypto.getRandomValues(new Uint8Array(32)));
export const hash=async s=>b64(await crypto.subtle.digest('SHA-256',enc.encode(s)));
export const goodState=s=>typeof s==='string'&&ALPH.test(s);
async function key(secret){
  const input=await crypto.subtle.importKey('raw',enc.encode(secret),'HKDF',false,['deriveKey']);
  return crypto.subtle.deriveKey({name:'HKDF',hash:'SHA-256',salt:enc.encode('gastropilot/friedrich'),info:enc.encode('meta/user-token/v1')},input,{name:'AES-GCM',length:256},false,['encrypt','decrypt']);
}
export async function seal(secret,refresh,owner){
  const iv=crypto.getRandomValues(new Uint8Array(12));
  const result=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:enc.encode(owner)},await key(secret),enc.encode(refresh));
  return b64(iv)+'.'+b64(result);
}
export async function unseal(secret,payload,owner){
  const [iv,body]=payload.split('.');
  return dec.decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:un64(iv),additionalData:enc.encode(owner)},await key(secret),un64(body)));
}
