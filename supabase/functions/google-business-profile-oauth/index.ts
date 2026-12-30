import {runParkJob} from './park-worker.mjs';
import {friedrichHealth} from './health.mjs';
import {PARK,PARK_DRAFT,parkStatus,submitParkDraft} from './park.mjs';
import {GOOG_SCOPE,TOKEN,random,hash,goodState,consentUrl,locate,seal,unseal} from './core.mjs';
import {LOCAL_POSTS,normalizePost,fingerprint,publicPost,isDisabled,goodPostId,postRevision} from './posts.mjs';
const APP='https://markusruess.github.io';
const LANDING=APP+'/gastropilot-app/google-unternehmensprofil/';
const REDIRECT='https://sjnwfwcpgwsavygewwzb.supabase.co/functions/v1/google-business-profile-oauth';
const BUSINESS='6a5484d1-daf6-4263-897d-24cdf536aa29';
const env=(key:string)=>Deno.env.get(key)?.trim()??'';
const baseHeaders={'Cache-Control':'no-store','Referrer-Policy':'no-referrer','X-Content-Type-Options':'nosniff'};
const cors={'Access-Control-Allow-Origin':APP,'Access-Control-Allow-Headers':'authorization, apikey, content-type',
  'Access-Control-Allow-Methods':'POST, OPTIONS',Vary:'Origin'};
const json=(o:object,s=200)=>Response.json(o,{status:s,headers:{...baseHeaders,...cors}});
const finish=(status:string)=>new Response(null,{status:303,headers:{...baseHeaders,Location:LANDING+'?status='+status}});
class Failure extends Error {
  kind:string;
  constructor(kind:string){super(kind);this.kind=kind;}
}
async function request(url:string|URL,init:RequestInit){
  const res=await fetch(url,{...init,redirect:'error',signal:init.signal?AbortSignal.any([init.signal,AbortSignal.timeout(11000)]):AbortSignal.timeout(11000)});
  const data=await res.json().catch(()=>({}));
  return {res,data};
}
export function handler(config:{url:string;service:string;anon:string;clientId:string;clientSecret:string;allowPostsWrite?:boolean}){
 const {url,service,anon,clientId,clientSecret}=config;
 const enabled=clientId.endsWith('.apps.googleusercontent.com')&&clientSecret.length>=16;
 const serviceHeaders={apikey:service,Authorization:'Bearer '+service,'Content-Type':'application/json'};
 async function rpc(name:string,args:object){
   const {res,data}=await request(url+'/rest/v1/rpc/'+name,{method:'POST',headers:serviceHeaders,body:JSON.stringify(args)});
   if(!res.ok)throw new Failure('temporary');
   return data;
 }
 async function owner(req:Request){
   const auth=req.headers.get('authorization')??'';
   if(!/^Bearer [A-Za-z0-9._-]{30,4096}$/.test(auth))return null;
   const {res,data}=await request(url+'/auth/v1/user',{headers:{apikey:anon,Authorization:auth}});
   if(!res.ok||data.is_anonymous||typeof data.id!=='string')return null;
   const filter=new URLSearchParams({select:'role',user_id:'eq.'+data.id,business_id:'eq.'+BUSINESS,role:'eq.owner',limit:'1'});
   const members=await request(url+'/rest/v1/business_members?'+filter,{headers:serviceHeaders});
   return members.res.ok&&members.data?.[0]?.role==='owner'?data.id:null;
 }
 async function token(args:Record<string,string>){
   const body=new URLSearchParams({client_id:clientId,client_secret:clientSecret,...args});
   const {res,data}=await request(TOKEN,{method:'POST',body});
   if(!res.ok){
     if(data?.error==='invalid_grant')throw new Failure('reauthorize');
     if(data?.error==='invalid_client')throw new Failure('credentials');
     throw new Failure('temporary');
   }
   if(typeof data.access_token!=='string'||!data.access_token||data.access_token.length>4096)throw new Failure('temporary');
   if(typeof data.scope==='string'&&!data.scope.split(/\s+/).includes(GOOG_SCOPE))throw new Failure('permission');
   return data;
 }
 async function verify(access:string){
   return locate(async endpoint=>{
     const {res,data}=await request(endpoint,{headers:{Authorization:'Bearer '+access}});
     if(!res.ok)throw new Failure(res.status===429?'limit':res.status===403?'permission':res.status===401?'reauthorize':'temporary');
     return data;
   });
 }
 async function parkJob(req:Request,key:string){
   if(!/^[a-f0-9]{64}$/.test(key)||req.method!=='POST'||req.headers.has('origin'))
     return json({status:'invalid'},403);
   // Internal job calls contain one short ID only. No action may come from the HTTP body.
   const reader=req.body?.getReader();
   if(!reader)return json({status:'invalid'},400);
   const dec=new TextDecoder();
   let raw='',size=0;
   try{
     for(;;){
       const {done,value}=await reader.read();if(done)break;
       size+=value.length;
       if(size>256){await reader.cancel();return json({status:'invalid'},413);}
       raw+=dec.decode(value,{stream:true});
     }
     raw+=dec.decode();
   }catch{return json({status:'invalid'},400);}
   let id;
   try{id=JSON.parse(raw)?.job_id;}catch{return json({status:'invalid'},400);}
   if(typeof id!=='string'||!/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(id))return json({status:'invalid'},400);
   let job;
   try{job=(await rpc('friedrichpark_take_job',{p_id:id,p_token:key}))?.[0];}catch{return json({status:'temporary'},502);}
   if(!job)return json({status:'invalid'},403);
   let result:any={status:'temporary'};
   try{
     if(!enabled)throw new Failure('credentials');
     const uid=job.owner_id;
     const encrypted=await rpc('friedrich_google_connection',{p_owner:uid,p_action:'read'});
     if(!encrypted)throw new Failure('not_connected');
     let refresh;
     try{refresh=await unseal(clientSecret,encrypted,uid);}catch{throw new Failure('reauthorize');}
     const fresh=await token({grant_type:'refresh_token',refresh_token:refresh});
     const gate=AbortSignal.timeout(24000), headers={Authorization:'Bearer '+fresh.access_token};
     const unwrap=async (endpoint:string|URL,init:RequestInit)=>{
       const {res,data}=await request(endpoint,{...init,signal:gate});
       return {ok:res.ok,status:res.status,data};
     };
     result=await runParkJob(job,{
       get:(endpoint:string|URL)=>unwrap(endpoint,{headers}),
       write:(endpoint:string,method:string,draft:object)=>unwrap(endpoint,{method,headers:{...headers,'Content-Type':'application/json'},body:JSON.stringify(draft)}),
       allowWrite:config.allowPostsWrite===true,
       claimDay:async()=>await rpc('friedrichpark_claim_today',{p_owner:uid})===true,
       claim:async (hash:string)=>await rpc('friedrich_google_post_claim',{p_owner:uid,p_hash:hash})==='claimed',
       finish:(hash:string,state:string)=>rpc('friedrich_google_post_result',{p_owner:uid,p_hash:hash,p_state:state})
     });
   }catch(e){result={status:e instanceof Failure?e.kind:'temporary'};}
   try{
     await rpc('friedrichpark_finish_job',{p_id:id,p_result:result});
     return json({status:'recorded'});
   }catch{return json({status:'temporary'},502);}
 }
 return async (req:Request)=>{
   const jobKey=req.headers.get('x-friedrichpark-job');
   if(jobKey!==null)return parkJob(req,jobKey);
   const uri=new URL(req.url);
   if(req.method==='GET'){
     const state=uri.searchParams.get('state');
     if(!goodState(state))return finish('invalid');
     if(!enabled)return finish('credentials');
     try{
       const stateHash=await hash(state as string);
       const row=(await rpc('friedrich_google_state_take',{p_hash:stateHash}))?.[0];
       if(!row)return finish('invalid');
       if(uri.searchParams.has('error'))return finish('cancelled');
       const code=uri.searchParams.get('code');
       if(!code||code.length>3072)return finish('invalid');
       const granted=await token({grant_type:'authorization_code',code,code_verifier:row.verifier,redirect_uri:REDIRECT});
       if(!await verify(granted.access_token))return finish('missing');
       if(typeof granted.refresh_token!=='string'||!granted.refresh_token||granted.refresh_token.length>4096)return finish('offline');
       const encrypted=await seal(clientSecret,granted.refresh_token,row.owner_id);
       if(await rpc('friedrich_google_connection',{p_owner:row.owner_id,p_action:'save',p_sealed:encrypted,p_state_hash:stateHash})!=='saved')return finish('invalid');
       return finish('connected');
     }catch(e){return finish(e instanceof Failure?e.kind:'temporary');}
   }
   if(req.headers.get('origin')!==APP)return new Response('Forbidden',{status:403,headers:baseHeaders});
   if(req.method==='OPTIONS')return new Response(null,{status:204,headers:{...cors,...baseHeaders}});
   if(req.method!=='POST')return json({status:'method'},405);
   try{
     const uid=await owner(req);
     if(!uid)return json({status:'owner'},403);
     const body=await req.text();
     if(body.length>10000)return json({status:'invalid'},413);
     let args; try{args=JSON.parse(body);}catch{return json({status:'invalid'},400);}
     if(args?.action==='remove'){
       await rpc('friedrich_google_connection',{p_owner:uid,p_action:'remove'});
       return json({status:'removed'});
     }
     if(!enabled)return json({status:'credentials'},503);
     if(args?.action==='start'){
       const state=random(),verifier=random();
       if(await rpc('friedrich_google_state_start',{p_owner:uid,p_hash:await hash(state),p_verifier:verifier})!==true)
         return json({status:'owner'},403);
       return json({status:'redirect',url:consentUrl({clientId,redirect:REDIRECT,state,challenge:await hash(verifier)})});
     }
     if(args?.action==='preview_post'){
       const draft=normalizePost(args.post);
       return draft?json({status:'preview_ok',draft,confirmation:await fingerprint(draft)}):json({status:'invalid_post'},400);
     }
     const editing=['preview_edit','edit_post'].includes(args?.action);
     if(!editing&&!['status','check','posts','publish','check_park','publish_park'].includes(args?.action))return json({status:'invalid'},400);
     if((editing||args.action==='publish'||args.action==='publish_park')&&!config.allowPostsWrite)return json({status:'write_disabled'},409);
     const post=args.action==='publish'?normalizePost(args.post):null;
     if(args.action==='publish'&&(!post||typeof args.confirmation!=='string'||
         !goodState(args.confirmation)||args.confirmation!==await fingerprint(post)))return json({status:'invalid_post'},400);
     const edited=editing?normalizePost({summary:args.summary}):null;
     if(editing&&(!goodPostId(args.id)||!edited||
       (args.action==='edit_post'&&!goodState(args.confirmation))))return json({status:'invalid_post'},400);
     const encrypted=await rpc('friedrich_google_connection',{p_owner:uid,p_action:'read'});
     if(!encrypted)return json({status:'not_connected'});
     if(args.action==='status')return json({status:'stored'});
     let refresh:string;
     try {refresh=await unseal(clientSecret,encrypted,uid);}catch{return json({status:'reauthorize'},409);}
     const fresh=await token({grant_type:'refresh_token',refresh_token:refresh});
     // Exact, read-only location health. Refresh stays server-side; never enumerate
     // or return other business profiles here, and never invoke a write route.
     if(args.action==='check'){
       const result=await friedrichHealth(async (endpoint:string)=>{
         const {res,data}=await request(endpoint,{headers:{Authorization:'Bearer '+fresh.access_token}});
         return {ok:res.ok,status:res.status,data};
       });
       return json(result,result.status==='verified'?200:409);
     }
     if(['check_park','publish_park'].includes(args.action)){
       const gate=AbortSignal.timeout(24000), headers={Authorization:'Bearer '+fresh.access_token};
       const get=async (endpoint: string|URL)=>{
         const {res,data}=await request(endpoint,{signal:gate,headers});
         return {ok:res.ok,status:res.status,data};
       };
       const claimHash=await fingerprint(['friedrichpark-single-approved-draft',PARK,PARK_DRAFT]);
       if(args.action==='check_park'){
         const status=await parkStatus(get);
         return json(status.status==='park_posts_ok'&&!status.today&&config.allowPostsWrite
           ?{...status,draft:PARK_DRAFT,confirmation:claimHash}:status,status.status==='park_posts_ok'?200:409);
       }
       const result=await submitParkDraft({
         get,confirmation:args.confirmation,expectedConfirmation:claimHash,
         claim:async()=>await rpc('friedrichpark_claim_today',{p_owner:uid})===true&&await rpc('friedrich_google_post_claim',{p_owner:uid,p_hash:claimHash})==='claimed',
         finish:(state:string)=>rpc('friedrich_google_post_result',{p_owner:uid,p_hash:claimHash,p_state:state}),
         write:async (endpoint:string,draft:object)=>{
           const {res,data}=await request(endpoint,{method:'POST',signal:gate,headers:{...headers,'Content-Type':'application/json'},body:JSON.stringify(draft)});
           return {ok:res.ok,status:res.status,data};
         }
       });
       return json(result,result.status==='park_post_accepted'?200:409);
     }
     if(editing||args.action==='posts'||args.action==='publish'){
       const headers={Authorization:'Bearer '+fresh.access_token};
       if(args.action==='posts'){
         const {res,data}=await request(LOCAL_POSTS+'?pageSize=10',{headers});
         if(!res.ok){
           const status=isDisabled(data)?'posts_api_disabled':res.status===403?'posts_denied':res.status===429?'limit':res.status===401?'reauthorize':'posts_unavailable';
           return json({status},502);
         }
         return json({status:'posts_ok',writeEnabled:config.allowPostsWrite===true,
           posts:(Array.isArray(data.localPosts)?data.localPosts:[]).slice(0,10).map(publicPost).filter(Boolean)});
       }
       let writeUrl=LOCAL_POSTS,method='POST',claimHash=args.confirmation;
       let writeBody:object|null=post;
       if(editing){
         const endpoint=LOCAL_POSTS+'/'+args.id;
         const {res,data}=await request(endpoint,{headers});
         if(!res.ok)return json({status:isDisabled(data)?'posts_api_disabled':'post_not_editable'},502);
         const current=publicPost(data);
         const revision=postRevision(data);
         if(!current||current.id!==args.id||!revision)return json({status:'post_not_editable'},409);
         if(current.summary===edited!.summary)return json({status:'post_unchanged'});
         const before=await revision;
         const confirmation=await fingerprint(['localPostEdit',args.id,before,edited!.summary]);
         if(args.action==='preview_edit')return json({status:'edit_preview_ok',current:current.summary,updated:edited!.summary,confirmation});
         if(args.confirmation!==confirmation)return json({status:'stale_post'},409);
         writeUrl=endpoint+'?updateMask=summary';
         method='PATCH';
         writeBody={summary:edited!.summary};
         // Lock the preceding revision, not just the specific proposal: only one edit wins.
         claimHash=await fingerprint(['localPostEditClaim',args.id,before]);
       }
       if(!await verify(fresh.access_token))return json({status:'missing'},409);
       const claimed=await rpc('friedrich_google_post_claim',{p_owner:uid,p_hash:claimHash});
       if(claimed!=='claimed')return json({status:'duplicate_post'},409);
       let finalState='uncertain';
       try{
         const {res,data}=await request(writeUrl,{method,
           headers:{...headers,'Content-Type':'application/json'},body:JSON.stringify(writeBody)});
         if(!res.ok){
           if(res.status>=400&&res.status<500)finalState='denied';
           return json({status:isDisabled(data)?'posts_api_disabled':finalState==='denied'?'posts_denied':'post_uncertain'},502);
         }
         const result=publicPost(data);
         if(!result||(editing&&(result.id!==args.id||result.summary!==edited!.summary)))return json({status:'post_uncertain'},502);
         finalState='accepted';
         return json({status:editing?'edit_accepted':'post_accepted',post:result});
       }catch{return json({status:'post_uncertain'},502);}
       finally{
         try{await rpc('friedrich_google_post_result',{p_owner:uid,p_hash:claimHash,p_state:finalState});}catch{/* claim remains; never resend an ambiguous write */}
       }
     }
     if(!await verify(fresh.access_token))return json({status:'missing'},409);
     return json({status:'verified'});
   }catch(e){return json({status:e instanceof Failure?e.kind:'temporary'},502);}
 };
}
// The owner verified a real direct posts read on the approved Friedrich Google project.
export const productionGooglePostsEnabled=(projectUrl:string,override:string)=>
 projectUrl==='https://sjnwfwcpgwsavygewwzb.supabase.co'&&override!=='false';
if(import.meta.main)Deno.serve(handler({url:env('SUPABASE_URL'),service:env('SUPABASE_SERVICE_ROLE_KEY'),
 anon:env('SUPABASE_ANON_KEY'),clientId:env('GBP_GOOGLE_CLIENT_ID'),clientSecret:env('GBP_GOOGLE_CLIENT_SECRET'),
 allowPostsWrite:productionGooglePostsEnabled(env('SUPABASE_URL'),env('GBP_GOOGLE_POSTS_WRITE_ENABLED'))}));
