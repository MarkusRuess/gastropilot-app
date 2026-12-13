export const SCOPES=['https://www.googleapis.com/auth/youtube.readonly','https://www.googleapis.com/auth/youtube.upload'];
export const hasScopes=scope=>typeof scope==='string'&&[...new Set(scope.trim().split(/\s+/))].sort().join(' ')===SCOPES.join(' ');
export const TOKEN='https://oauth2.googleapis.com/token';
const ALPH=/^[A-Za-z0-9_-]{43}$/;
const enc=new TextEncoder();
const dec=new TextDecoder();
function b64(a){return btoa(String.fromCharCode(...new Uint8Array(a))).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'');}
function un64(s){return Uint8Array.from(atob(s.replaceAll('-','+').replaceAll('_','/')), c=>c.charCodeAt(0));}
export const random=()=>b64(crypto.getRandomValues(new Uint8Array(32)));
export const hash=async s=>b64(await crypto.subtle.digest('SHA-256',enc.encode(s)));
export const goodState=s=>typeof s==='string'&&ALPH.test(s);
export function consentUrl({clientId,redirect,state,challenge}){
  const u=new URL('https://accounts.google.com/o/oauth2/v2/auth');
  u.search=new URLSearchParams({client_id:clientId,redirect_uri:redirect,response_type:'code',scope:SCOPES.join(' '),
    access_type:'offline',prompt:'consent select_account',include_granted_scopes:'false',
    state,code_challenge:challenge,code_challenge_method:'S256'}).toString();
  return u.href;
}
async function key(secret){
  const input=await crypto.subtle.importKey('raw',enc.encode(secret),'HKDF',false,['deriveKey']);
  return crypto.subtle.deriveKey({name:'HKDF',hash:'SHA-256',salt:enc.encode('gastropilot/judith'),info:enc.encode('youtube/refresh/v1')},input,{name:'AES-GCM',length:256},false,['encrypt','decrypt']);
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
export const CHANNEL=/^UC[A-Za-z0-9_-]{22}$/;
export const VIDEO=/^[A-Za-z0-9_-]{11}$/;
export const MAX_BYTES=24*1024*1024;
export const channelMatches=(items,id)=>Array.isArray(items)&&items.length===1&&items[0]?.id===id&&!items[0]?.contentOwnerDetails;
export const digest=async bytes=>b64(await crypto.subtle.digest('SHA-256',bytes));
export function uploadMetadata(title,description,madeForKids){
  if(typeof title!=='string'||typeof description!=='string'||typeof madeForKids!=='boolean')return null;
  title=title.trim();
  if(!title||title.length>100||/[<>\x00-\x1f]/.test(title)||description.length>5000||/[<>\x00]/.test(description))return null;
  return {snippet:{title,description,categoryId:'22'},status:{privacyStatus:'private',selfDeclaredMadeForKids:madeForKids}};
}
export function mp4(bytes){
  if(bytes.length<20||bytes.length>MAX_BYTES||
    bytes[4]!==102||bytes[5]!==116||bytes[6]!==121||bytes[7]!==112)return false;
  const boxSize=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength).getUint32(0);
  return boxSize>=16&&boxSize<=bytes.length;
}
export function uploadReceipt(data,channel){
  return VIDEO.test(data?.id??'')&&data?.snippet?.channelId===channel&&data?.status?.privacyStatus==='private'?data.id:null;
}
