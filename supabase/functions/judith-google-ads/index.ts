import {GOOG_SCOPE,TOKEN,random,hash,goodState,consentUrl,seal,unseal,reportOptions} from './core.mjs';
import {createGoogleAdsReporter,GOOGLE_ADS_VERSION,GoogleAdsReportError} from '../_shared/google-ads-report.mjs';
const APP='https://markusruess.github.io';
const LANDING=APP+'/gastropilot-app/google-ads-judith/';
const REDIRECT='https://sjnwfwcpgwsavygewwzb.supabase.co/functions/v1/judith-google-ads';
const BUSINESS='87889eaf-f865-4e3a-8f9a-cd01db483e0e';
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
  const res=await fetch(url,{...init,redirect:'error',signal:AbortSignal.timeout(11000)});
  const data=await res.json().catch(()=>({}));
  return {res,data};
}
export function handler(config:{url:string;service:string;anon:string;clientId:string;clientSecret:string;customerId:string}){
 const {url,service,anon,clientId,clientSecret,customerId}=config;
 const targetConfigured=typeof customerId==='string'&&/^\d{10}$/.test(customerId);
 const enabled=clientId.endsWith('.apps.googleusercontent.com')&&clientSecret.length>=16&&targetConfigured;
 const runAds=targetConfigured?createGoogleAdsReporter({customerId}):null;
 const boundOwner=(uid:string)=>uid+'\0'+customerId;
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
   if((args.grant_type==='authorization_code'||typeof data.scope==='string')&&data.scope?.trim?.()!==GOOG_SCOPE)throw new Failure('permission');
   return data;
 }
 async function verify(access:string){
   // Verify rights against this exact real account, including Cloud production permission.
   const endpoint='https://googleads.googleapis.com/'+GOOGLE_ADS_VERSION+'/customers/'+customerId+'/googleAds:searchStream';
   const {res,data}=await request(endpoint,{method:'POST',
     headers:{Authorization:'Bearer '+access,'Content-Type':'application/json'},
     body:JSON.stringify({query:'SELECT customer.id FROM customer LIMIT 1'})});
   if(!res.ok){
     const details=Array.isArray(data?.error?.details)?data.error.details:[];
     const disabled=details.some((d:{reason?:string})=>d?.reason==='SERVICE_DISABLED');
     const readiness=details.some((d:{errors?:Array<{errorCode?:{authorizationError?:string}}>})=>
       Array.isArray(d?.errors)&&d.errors.some(e=>e?.errorCode?.authorizationError==='CLOUD_PROJECT_NOT_APPROVED_FOR_PRODUCTION'));
     if(res.status===404||details.some((d:{errors?:Array<{errorCode?:{authorizationError?:string}}>})=>
       Array.isArray(d?.errors)&&d.errors.some(e=>e?.errorCode?.authorizationError==='USER_PERMISSION_DENIED')))return false;
     throw new Failure(disabled?'api_disabled':readiness?'explorer_required':res.status===429?'limit':res.status===403?'permission':res.status===401?'reauthorize':'temporary');
   }
   return Array.isArray(data)&&data.some(batch=>Array.isArray(batch?.results)&&batch.results.some(
     (r:{customer?:{id?:string}})=>r?.customer?.id===customerId));
 }
 return async (req:Request)=>{
   const uri=new URL(req.url);
   if(req.method==='GET'){
     const state=uri.searchParams.get('state');
     if(!goodState(state))return finish('invalid');
     if(!enabled)return finish('credentials');
     try{
       const stateHash=await hash(state as string);
       const row=(await rpc('judith_ads_state_take',{p_hash:stateHash}))?.[0];
       if(!row)return finish('invalid');
       if(uri.searchParams.has('error'))return finish('cancelled');
       const code=uri.searchParams.get('code');
       if(!code||code.length>3072)return finish('invalid');
       const granted=await token({grant_type:'authorization_code',code,code_verifier:row.verifier,redirect_uri:REDIRECT});
       if(!await verify(granted.access_token))return finish('missing');
       if(typeof granted.refresh_token!=='string'||!granted.refresh_token||granted.refresh_token.length>4096)return finish('offline');
       const encrypted=await seal(clientSecret,granted.refresh_token,boundOwner(row.owner_id));
       if(await rpc('judith_ads_connection',{p_owner:row.owner_id,p_action:'save',p_sealed:encrypted,p_state_hash:stateHash})!=='saved')return finish('invalid');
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
       await rpc('judith_ads_connection',{p_owner:uid,p_action:'remove'});
       return json({status:'removed'});
     }
     if(!enabled)return json({status:'credentials'},503);
     if(args?.action==='start'){
       const state=random(),verifier=random();
       if(await rpc('judith_ads_state_start',{p_owner:uid,p_hash:await hash(state),p_verifier:verifier})!==true)
         return json({status:'owner'},403);
       return json({status:'redirect',url:consentUrl({clientId,redirect:REDIRECT,state,challenge:await hash(verifier)})});
     }
     if(!['status','check','report'].includes(args?.action))return json({status:'invalid'},400);
     if(Object.hasOwn(args,'customerId')||Object.hasOwn(args,'loginCustomerId'))return json({status:'invalid'},400);
     const query=args.action==='report'?reportOptions(args):null;
     if(args.action==='report'&&!query)return json({status:'invalid'},400);
     const encrypted=await rpc('judith_ads_connection',{p_owner:uid,p_action:'read'});
     if(!encrypted)return json({status:'not_connected'});
     if(args.action==='status')return json({status:'stored'});
     let refresh:string;
     try {refresh=await unseal(clientSecret,encrypted,boundOwner(uid));}catch{return json({status:'reauthorize'},409);}
     const fresh=await token({grant_type:'refresh_token',refresh_token:refresh});
     if(args.action==='check'){
       if(!await verify(fresh.access_token))return json({status:'missing'},409);
       return json({status:'verified'});
     }
     if(!query||!runAds)return json({status:'invalid'},400);
     return json({status:'report_ok',report:await runAds(query,{accessToken:fresh.access_token})});
   }catch(e){
     const codes:Record<string,string>={ADS_REAUTHORIZE:'reauthorize',ADS_ACCESS_NOT_READY:'permission',ADS_RATE_LIMIT:'limit'};
     return json({status:e instanceof Failure?e.kind:e instanceof GoogleAdsReportError?codes[e.code]??'temporary':'temporary'},502);
   }
 };
}
if(import.meta.main)Deno.serve(handler({url:env('SUPABASE_URL'),service:env('SUPABASE_SERVICE_ROLE_KEY'),
 anon:env('SUPABASE_ANON_KEY'),clientId:env('JUDITH_ADS_CLIENT_ID'),clientSecret:env('JUDITH_ADS_CLIENT_SECRET'),customerId:env('JUDITH_ADS_CUSTOMER_ID')}));
