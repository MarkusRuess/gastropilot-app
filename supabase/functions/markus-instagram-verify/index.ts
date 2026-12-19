import {config, loginUrl, freshState, oauthHash, connectCredential, seal, unseal, verifyIdentity} from './core.mjs';
const APP='https://markusruess.github.io';
const LAND=APP+'/gastropilot-app/instagram-markus/';
const safe={'Cache-Control':'no-store','Referrer-Policy':'no-referrer','X-Content-Type-Options':'nosniff'};
const cors={'Access-Control-Allow-Origin':APP,'Access-Control-Allow-Headers':'authorization, apikey','Access-Control-Allow-Methods':'POST, OPTIONS',Vary:'Origin'};
const json=(o:object,status=200)=>Response.json(o,{status,headers:{...cors,...safe}});
const finish=(status:string)=>new Response(null,{status:303,headers:{...safe,Location:LAND+'?status='+status}});
export function handler(env:{get:(key:string)=>string|undefined},fetcher=fetch){
 const cfg=config(env),db=env.get('SUPABASE_URL'),service=env.get('SUPABASE_SERVICE_ROLE_KEY'),anon=env.get('SUPABASE_ANON_KEY');
 const send=(url:string,opt:RequestInit)=>fetcher(url,{...opt,redirect:'error',signal:AbortSignal.timeout(12000)});
 async function rpc(name:string,args:object){
  const res=await send(db+'/rest/v1/rpc/markus_ig_verify_'+name,{method:'POST',
    headers:{Authorization:'Bearer '+service,apikey:service!,'Content-Type':'application/json'},body:JSON.stringify(args)});
  if(!res.ok)throw Error('storage');return await res.json();
 }
 return async(req:Request)=>{
  const u=new URL(req.url);
  if(req.method==='GET'){
   const stateHash=await oauthHash(u.searchParams.get('state'));
   if(!stateHash)return finish('invalid');
   if(!cfg||!db||!service||!anon)return finish('credentials');
   try{
    const rows=await rpc('state_take',{p_hash:stateHash});
    if(rows?.[0]?.owner_id!==cfg.business)return finish('invalid');
    if(u.searchParams.has('error'))return finish('cancelled');
    const cred=await connectCredential(cfg,u.searchParams.get('code'),fetcher);
    const sealed=await seal(cfg,cred);
    const result=await rpc('connection',{p_owner:cfg.business,p_action:'save',p_sealed:sealed,p_state_hash:stateHash});
    return finish(result==='saved'?'connected':'invalid');
   }catch(e){return finish(e instanceof Error&&e.message==='instagram_wrong_account'?'wrong_account':'temporary');}
  }
  if(req.headers.get('origin')!==APP)return new Response('Forbidden',{status:403,headers:safe});
  if(req.method==='OPTIONS')return new Response(null,{status:204,headers:{...safe,...cors}});
  if(req.method!=='POST')return json({status:'method'},405);
  if(!cfg||!db||!service||!anon)return json({status:'credentials'},503);
  try{
   const auth=req.headers.get('authorization')??'';
   if(!/^Bearer [A-Za-z0-9._-]{30,4096}$/.test(auth))return json({status:'owner'},403);
   const res=await send(db+'/auth/v1/user',{headers:{apikey:anon,Authorization:auth}});
   const identity=await res.json().catch(()=>({}));
   if(!res.ok||identity?.is_anonymous||identity?.id!==cfg.business)return json({status:'owner'},403);
   const action=u.searchParams.get('action');
   if(action==='start'){
    const state=freshState();
    if(await rpc('state_start',{p_owner:cfg.business,p_hash:await oauthHash(state),p_verifier:freshState()})!==true)return json({status:'owner'},403);
    return json({status:'redirect',url:loginUrl(cfg,state)});
   }
   if(action==='remove'){
    await rpc('connection',{p_owner:cfg.business,p_action:'remove'});return json({status:'removed'});
   }
   if(!['status','check'].includes(action??''))return json({status:'invalid'},400);
   const stored=await rpc('connection',{p_owner:cfg.business,p_action:'read'});
   if(!stored)return json({status:'not_connected'});
   if(action==='status')return json({status:'stored'});
   const cred=await unseal(cfg,stored);
   if(cred.expiresAt<=Date.now())return json({status:'reauthorize'});
   await verifyIdentity(cfg,cred.token,fetcher);
   return json({status:'verified',expiresAt:new Date(cred.expiresAt).toISOString()});
  }catch{return json({status:'temporary'},502);}
 };
}
if(import.meta.main)Deno.serve(handler(Deno.env));
