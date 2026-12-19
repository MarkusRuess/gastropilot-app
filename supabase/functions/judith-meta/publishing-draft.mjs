import {PAGE,IG,hash} from './core.mjs';
const MODES=new Set(['facebook_photo','facebook_story','instagram_photo','instagram_story']);
const ID=/^\d{8,30}(?:_\d{8,30})?$/;
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const SHA=/^[a-f0-9]{64}$/;
function normalize(raw){
 if(!raw||!MODES.has(raw.mode)||typeof raw.caption!=='string'||raw.caption.length>2200||/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(raw.caption)||!SHA.test(raw.sha256??''))throw Error('invalid_preview');
 const url=new URL(raw.image);
 if(url.origin!=='https://judithwalli.at'||url.username||url.password||url.search||url.hash||!/^\/wp-content\/uploads\/\d{4}\/\d{2}\/[^/]+\.jpe?g$/i.test(url.pathname)||/%(?:2f|5c|00)/i.test(url.pathname))throw Error('invalid_image');
 if(raw.mode.endsWith('_story')&&raw.caption!=='')throw Error('invalid_story_caption');
 const target=raw.mode.startsWith('facebook')?PAGE:IG;
 if(raw.target!==target)throw Error('wrong_target');
 return {mode:raw.mode,target,image:url.href,sha256:raw.sha256,caption:raw.caption};
}
const enc=new TextEncoder();
async function hmac(secret){
 if(!/^[A-Za-z0-9_-]{43}$/.test(secret??''))throw Error('not_configured');
 return crypto.subtle.importKey('raw',enc.encode(secret),{name:'HMAC',hash:'SHA-256'},false,['sign','verify']);
}
const hex=b=>Array.from(new Uint8Array(b),v=>v.toString(16).padStart(2,'0')).join('');
const bytes=s=>Uint8Array.from(s.match(/../g),v=>parseInt(v,16));
const message=(owner,expires,digest,kind)=>enc.encode(JSON.stringify(['judith-meta-preview/v1',owner,expires,digest,kind]));
const identity=d=>hash(JSON.stringify([d.mode,d.target,d.sha256,d.caption]));
async function preview(secret,owner,raw,now){
 if(!UUID.test(owner??''))throw Error('owner_required');
 const draft=normalize(raw), expires=now+600_000, digest=await identity(draft);
 const kind=await hash(draft.image);
 const signature=hex(await crypto.subtle.sign('HMAC',await hmac(secret),message(owner,expires,digest,kind)));
 return {draft,expires,digest,signature};
}
function receipt(value){
 if(typeof value!=='string'||!ID.test(value))throw Error('unknown');
 return value;
}
// No production route invokes this module. All dependencies must come from trusted server context.
export function makeJudithPublishing({secret,enabled=false,requireOwner,verifyAsset,claim,record,provider,clock=Date.now}){
 const owner=async session=>{
  const id=await requireOwner(session);
  if(!UUID.test(id??''))throw Error('owner_required');
  return id;
 };
 return {
  async prepare(session,raw){return preview(secret,await owner(session),raw,clock());},
  async deliver(session,{draft:raw,digest,expires,signature,approved}={}){
   if(enabled!==true)throw Error('publishing_disabled');
   const uid=await owner(session);
   const draft=normalize(raw);
   const now=clock();
   if(approved!==true||!Number.isSafeInteger(expires)||expires<=now||expires>now+600_000||!SHA.test(signature??'')||
     digest!==await identity(draft)||!await crypto.subtle.verify('HMAC',await hmac(secret),bytes(signature),message(uid,expires,digest,await hash(draft.image))))throw Error('approval_required');
   // Production must resolve the approved image to the same immutable bytes Meta can fetch.
   if(!await verifyAsset(draft))throw Error('asset_changed');
   const acquired=await claim({owner:uid,digest,mode:draft.mode});
   if(acquired!=='claimed')return {status:acquired==='unknown'?'unknown':'already_claimed'};
   try{
    const reply=receipt(await provider(draft));
    return await record({owner:uid,digest,receipt:reply})==='recorded'?{status:'accepted',receipt:reply}:{status:'unknown'};
   }catch{return {status:'unknown'};}
  }
 };
}
// Only fixed API endpoints; no automatic retries even inside a multi-step publish.
export function photoAdapter(graph){
 return async function publish(raw){
  const d=normalize(raw);
  if(d.mode==='facebook_photo'){
   const photo=await graph(PAGE+'/photos',{url:d.image,caption:d.caption,published:'true'});
   return receipt(photo?.post_id);
  }
  if(d.mode==='facebook_story'){
   const photo=await graph(PAGE+'/photos',{url:d.image,published:'false'});
   const reply=await graph(PAGE+'/photo_stories',{photo_id:receipt(photo?.id)});
   if(reply?.success!==true)throw Error('unknown');
   return receipt(reply.post_id);
  }
  const args=d.mode==='instagram_story'?{image_url:d.image,media_type:'STORIES'}:{image_url:d.image,caption:d.caption};
  const item=await graph(IG+'/media',args);
  const reply=await graph(IG+'/media_publish',{creation_id:receipt(item?.id)});
  return receipt(reply?.id);
 };
}
