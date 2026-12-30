import {reelAction} from './reels.mjs';
import {APP_ID,PAGE,IG,authorizationStatus,expiryDetails,exactRelationship,consentUrl,random,hash,goodState,seal,unseal} from './core.mjs';
const APP='https://markusruess.github.io';
const LANDING=APP+'/gastropilot-app/meta-friedrich/';
const REDIRECT='https://sjnwfwcpgwsavygewwzb.supabase.co/functions/v1/friedrich-meta';
const BUSINESS='6a5484d1-daf6-4263-897d-24cdf536aa29';
const safe={'Cache-Control':'no-store','Referrer-Policy':'no-referrer','X-Content-Type-Options':'nosniff'};
const cors={'Access-Control-Allow-Origin':APP,'Access-Control-Allow-Headers':'authorization, apikey, content-type, x-reel-caption, x-reel-confirm',
  'Access-Control-Allow-Methods':'POST, OPTIONS',Vary:'Origin'};
const json=(o:object,s=200)=>Response.json(o,{status:s,headers:{...safe,...cors}});
const finish=(status:string)=>new Response(null,{status:303,headers:{...safe,Location:LANDING+'?status='+status}});
class Failure extends Error {
  kind:string;
  constructor(kind:string){super(kind);this.kind=kind;}
}

export function handler(config:{url:string;service:string;anon:string;clientSecret:string;key:string;configId:string;version:string;reelsMode?:string;reelsPublishEnabled?:boolean},fetcher=fetch){
 const {url,service,anon,clientSecret,key,configId,version,reelsMode='stage',reelsPublishEnabled}=config;
 const reelStageEnabled=['stage','publish'].includes(reelsMode);
 const reelPublishEnabled=reelStageEnabled&&reelsPublishEnabled===true;
 const enabled=/^\d{10,25}$/.test(configId)&&/^[A-Za-z0-9_-]{43}$/.test(key)&&clientSecret.length>=16&&/^v\d{1,2}\.\d$/.test(version);
 const graph='https://graph.facebook.com/'+version+'/';
 const binding=(uid:string)=>[uid,APP_ID,PAGE,IG].join('\0');
 const serviceHeaders={apikey:service,Authorization:'Bearer '+service,'Content-Type':'application/json'};
 async function request(target:string,init:RequestInit,timeout=10000){
   const res=await fetcher(target,{...init,redirect:'error',signal:AbortSignal.timeout(timeout)});
   const data=await res.json().catch(()=>({})); return {res,data};
 }
 async function rpc(name:string,args:object){
   const {res,data}=await request(url+'/rest/v1/rpc/'+name,{method:'POST',headers:serviceHeaders,body:JSON.stringify(args)});
   if(!res.ok)throw new Failure('temporary'); return data;
 }
 async function owner(req:Request){
   const auth=req.headers.get('authorization')??'';
   if(!/^Bearer [A-Za-z0-9._-]{30,4096}$/.test(auth))return null;
   const {res,data}=await request(url+'/auth/v1/user',{headers:{apikey:anon,Authorization:auth}});
   if(!res.ok||data.is_anonymous||typeof data.id!=='string')return null;
   const q=new URLSearchParams({select:'role',user_id:'eq.'+data.id,business_id:'eq.'+BUSINESS,role:'eq.owner',limit:'1'});
   const members=await request(url+'/rest/v1/business_members?'+q,{headers:serviceHeaders});
   return members.res.ok&&members.data?.[0]?.role==='owner'?data.id:null;
 }

 async function meta(path:string,params:Record<string,string>,bearer?:string){
   const {res,data}=await request(graph+path+'?'+new URLSearchParams(params),{
     headers:bearer?{Authorization:'Bearer '+bearer}:{}
   });
   if(!res.ok||data?.error)throw new Failure(res.status===401||data?.error?.code===190?'reauthorize':
     res.status===429||res.status>=500||data?.error?.is_transient===true?'temporary':'permission');
   return data;
 }
 async function verify(access:string){
   const proof=await meta('debug_token',{input_token:access},APP_ID+'|'+clientSecret);
   const authorization=authorizationStatus(proof?.data,Math.floor(Date.now()/1000));
   if(authorization!=='verified')throw new Failure(authorization);
   // Never enumerate other business assets. Ask only for the fixed Friedrich Page and account.
   let page=await meta(PAGE,{fields:'id,access_token,instagram_business_account{id},connected_instagram_account{id}'},access);
   const pageToken=page?.access_token;
   if(page?.id!==PAGE||typeof pageToken!=='string'||!pageToken||pageToken.length>4096)throw new Failure('wrong_account');
   if(!(page?.instagram_business_account?.id??page?.connected_instagram_account?.id)){
     page=await meta(PAGE,{fields:'id,instagram_business_account{id},connected_instagram_account{id}'},pageToken);
   }
   if((page?.instagram_business_account?.id??page?.connected_instagram_account?.id)!==IG)throw new Failure('wrong_account');
   const ig=await meta(IG,{fields:'id,username'},pageToken);
   if(!exactRelationship(page,ig))throw new Failure('wrong_account');
   return {...expiryDetails(proof.data),pageToken};
 }
 return async (req:Request)=>{
   const uri=new URL(req.url);
   if(req.method==='GET'){
     const state=uri.searchParams.get('state');
     if(!goodState(state))return finish('invalid');
     if(!enabled)return finish('credentials');
     try {
       const stateHash=await hash(state as string), row=(await rpc('friedrich_direct_meta_state_take',{p_hash:stateHash}))?.[0];
       if(!row)return finish('invalid');
       if(uri.searchParams.has('error'))return finish('cancelled');
       const code=uri.searchParams.get('code');
       if(!code||code.length>3072)return finish('invalid');
       const short=await meta('oauth/access_token',{client_id:APP_ID,client_secret:clientSecret,redirect_uri:REDIRECT,code});
       if(typeof short.access_token!=='string'||!short.access_token||short.access_token.length>4096)return finish('permission');
       const granted=await meta('oauth/access_token',{client_id:APP_ID,client_secret:clientSecret,grant_type:'fb_exchange_token',fb_exchange_token:short.access_token});
       const access=granted.access_token;
       if(typeof access!=='string'||!access||access.length>4096)return finish('permission');
       await verify(access);
       const encrypted=await seal(key,access,binding(row.owner_id));
       if(await rpc('friedrich_direct_meta_connection',{p_owner:row.owner_id,p_action:'save',p_sealed:encrypted,p_state_hash:stateHash})!=='saved')return finish('invalid');
       return finish('connected');
     } catch(e){return finish(e instanceof Failure?e.kind:'temporary');}
   }
   if(req.headers.get('origin')!==APP)return new Response('Forbidden',{status:403,headers:safe});
   if(req.method==='OPTIONS')return new Response(null,{status:204,headers:{...cors,...safe}});
   if(req.method!=='POST')return json({status:'method'},405);
   try {
     const uid=await owner(req);
     if(!uid)return json({status:'owner'},403);
     const action=new URL(req.url).searchParams.get('action');
     if(action==='remove'){
       await rpc('friedrich_direct_meta_connection',{p_owner:uid,p_action:'remove'});return json({status:'removed'});
     }
     if(!enabled)return json({status:'credentials'},503);
     if(action==='start'){
       const state=random();
       if(await rpc('friedrich_direct_meta_state_start',{p_owner:uid,p_hash:await hash(state),p_verifier:random()})!==true)return json({status:'owner'},403);
       return json({status:'redirect',url:consentUrl(version,configId,REDIRECT,state)});
     }
     if(action==='reel-capability')return json({status:'capability',stage:reelStageEnabled,publish:reelPublishEnabled});
     const reels=['reel-stage','reel-status','reel-publish'].includes(action??'');
     if(reels&&(!reelStageEnabled||(action==='reel-publish'&&!reelPublishEnabled)))return json({status:'disabled'},403);
     if(!reels&&!['status','check'].includes(action??''))return json({status:'invalid'},400);
     const encrypted=await rpc('friedrich_direct_meta_connection',{p_owner:uid,p_action:'read'});
     if(!encrypted)return json({status:'not_connected'});
     if(action==='status')return json({status:'stored'});
     const access=await unseal(key,encrypted,binding(uid));
     const checked=await verify(access);
     if(reels)return json(await reelAction({req,action,uid,version,pageToken:checked.pageToken,rpc,fetcher}));
     return json({status:'verified',expiresAt:checked.expiresAt,dataAccessExpiresAt:checked.dataAccessExpiresAt});
   }catch(e){return json({status:e instanceof Failure?e.kind:'temporary'},502);}
 };
}
if(import.meta.main){
 const env=(name:string)=>Deno.env.get(name)?.trim()??'';
 Deno.serve(handler({url:env('SUPABASE_URL'),service:env('SUPABASE_SERVICE_ROLE_KEY'),anon:env('SUPABASE_ANON_KEY'),clientSecret:env('FRIEDRICH_DIRECT_META_APP_SECRET'),key:env('FRIEDRICH_DIRECT_META_TOKEN_KEY'),configId:env('FRIEDRICH_DIRECT_META_CONFIG_ID'),version:env('FRIEDRICH_DIRECT_META_GRAPH_VERSION'),reelsMode:env('FRIEDRICH_DIRECT_META_REELS_MODE')||'stage',reelsPublishEnabled:env('FRIEDRICH_REEL_PUBLISH_ENABLED')==='true'}));
}
