import {TOKEN,hasScopes,random,hash,goodState,consentUrl,seal,unseal,CHANNEL,VIDEO,MAX_BYTES,channelMatches,digest,uploadMetadata,mp4,uploadReceipt} from './core.mjs';
const APP='https://markusruess.github.io';
const LANDING=APP+'/gastropilot-app/youtube-judith/';
const REDIRECT='https://sjnwfwcpgwsavygewwzb.supabase.co/functions/v1/judith-youtube';
const BUSINESS='87889eaf-f865-4e3a-8f9a-cd01db483e0e';
const safe={'Cache-Control':'no-store','Referrer-Policy':'no-referrer','X-Content-Type-Options':'nosniff'};
const cors={'Access-Control-Allow-Origin':APP,'Access-Control-Allow-Headers':'authorization, apikey, content-type',
  'Access-Control-Allow-Methods':'POST, OPTIONS',Vary:'Origin'};
const json=(o:object,s=200)=>Response.json(o,{status:s,headers:{...safe,...cors}});
const finish=(status:string)=>new Response(null,{status:303,headers:{...safe,Location:LANDING+'?status='+status}});
class Failure extends Error {
  kind:string;
  constructor(kind:string){super(kind);this.kind=kind;}
}
async function bounded(req:Request,max:number){
  const announced=req.headers.get('content-length');
  if(announced!==null&&(!/^\d+$/.test(announced)||Number(announced)>max))throw new Failure('too_large');
  const reader=req.body?.getReader();
  if(!reader)throw new Failure('invalid');
  const pieces:Uint8Array[]=[];
  let size=0;
  try{
    while(true){
      const {done,value}=await reader.read();
      if(done)break;
      size+=value.byteLength;
      if(size>max){void reader.cancel().catch(()=>{});throw new Failure('too_large');}
      pieces.push(value);
    }
  }finally{reader.releaseLock();}
  return new Blob(pieces as BlobPart[]);
}
export function handler(config:{url:string;service:string;anon:string;clientId:string;clientSecret:string;channel:string},fetcher=fetch){
 const {url,service,anon,clientId,clientSecret,channel}=config;
 const enabled=clientId.endsWith('.apps.googleusercontent.com')&&clientSecret.length>=16&&CHANNEL.test(channel);
 const binding=(uid:string)=>uid+'\0'+channel;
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
 async function token(args:Record<string,string>){
   const body=new URLSearchParams({client_id:clientId,client_secret:clientSecret,...args});
   const {res,data}=await request(TOKEN,{method:'POST',body});
   if(!res.ok)throw new Failure(data?.error==='invalid_grant'?'reauthorize':'temporary');
   if(typeof data.access_token!=='string'||!data.access_token||data.access_token.length>4096)throw new Failure('temporary');
   if((args.grant_type==='authorization_code'||typeof data.scope==='string')&&!hasScopes(data.scope))throw new Failure('permission');
   return data;
 }
 async function verify(access:string){
   const {res,data}=await request('https://www.googleapis.com/youtube/v3/channels?part=id&mine=true',{headers:{Authorization:'Bearer '+access}});
   if(!res.ok)throw new Failure(res.status===401?'reauthorize':res.status===403?'permission':'temporary');
   if(!channelMatches(data.items,channel))throw new Failure('wrong_channel');
 }
 return async (req:Request)=>{
   const uri=new URL(req.url);
   if(req.method==='GET'){
     const state=uri.searchParams.get('state');
     if(!goodState(state))return finish('invalid');
     if(!enabled)return finish('credentials');
     try {
       const stateHash=await hash(state as string), row=(await rpc('judith_youtube_state_take',{p_hash:stateHash}))?.[0];
       if(!row)return finish('invalid');
       if(uri.searchParams.has('error'))return finish('cancelled');
       const code=uri.searchParams.get('code');
       if(!code||code.length>3072)return finish('invalid');
       const granted=await token({grant_type:'authorization_code',code,code_verifier:row.verifier,redirect_uri:REDIRECT});
       await verify(granted.access_token);
       if(typeof granted.refresh_token!=='string'||!granted.refresh_token||granted.refresh_token.length>4096)return finish('offline');
       const encrypted=await seal(clientSecret,granted.refresh_token,binding(row.owner_id));
       if(await rpc('judith_youtube_connection',{p_owner:row.owner_id,p_action:'save',p_sealed:encrypted,p_state_hash:stateHash})!=='saved')return finish('invalid');
       return finish('connected');
     } catch(e){return finish(e instanceof Failure?e.kind:'temporary');}
   }
   if(req.headers.get('origin')!==APP)return new Response('Forbidden',{status:403,headers:safe});
   if(req.method==='OPTIONS')return new Response(null,{status:204,headers:{...cors,...safe}});
   if(req.method!=='POST')return json({status:'method'},405);
   try {
     const uid=await owner(req);
     if(!uid)return json({status:'owner'},403);
     const uploading=uri.searchParams.get('action')==='upload';
     let action='upload';
     if(!uploading){
       const body=await bounded(req,4096);
       try{action=JSON.parse(await body.text())?.action;}catch{return json({status:'invalid'},400);}
     }
     if(action==='remove'){
       await rpc('judith_youtube_connection',{p_owner:uid,p_action:'remove'});return json({status:'removed'});
     }
     if(!enabled)return json({status:'credentials'},503);
     if(action==='start'){
       const state=random(),verifier=random();
       if(await rpc('judith_youtube_state_start',{p_owner:uid,p_hash:await hash(state),p_verifier:verifier})!==true)return json({status:'owner'},403);
       return json({status:'redirect',url:consentUrl({clientId,redirect:REDIRECT,state,challenge:await hash(verifier)})});
     }
     if(!['status','check','upload'].includes(action)||action==='upload'&&!uploading)return json({status:'invalid'},400);
     const encrypted=await rpc('judith_youtube_connection',{p_owner:uid,p_action:'read'});
     if(!encrypted)return json({status:'not_connected'});
     if(action==='status')return json({status:'stored'});
     let refresh:string;
     try {refresh=await unseal(clientSecret,encrypted,binding(uid));}catch{return json({status:'reauthorize'},409);}
     const fresh=await token({grant_type:'refresh_token',refresh_token:refresh});
     await verify(fresh.access_token);
     if(action==='check')return json({status:'verified'});
     const contentType=req.headers.get('content-type');
     if(!contentType?.startsWith('multipart/form-data;'))return json({status:'invalid_file'},400);
     const input=await bounded(req,MAX_BYTES+65536);
     let form:FormData;
     // Blob normalizes the entire MIME type to lowercase, but multipart boundaries are case-sensitive.
     try {form=await new Response(input,{headers:{'Content-Type':contentType}}).formData();}catch{return json({status:'invalid_file'},400);}
     if([...form.keys()].sort().join(',')!=='description,file,madeForKids,title')return json({status:'invalid'},400);
     const file=form.get('file'),kids=form.get('madeForKids');
     const metadata=kids==='yes'||kids==='no'?uploadMetadata(form.get('title'),form.get('description'),kids==='yes'):null;
     if(!metadata||!(file instanceof File)||file.size>MAX_BYTES||file.type!=='video/mp4')return json({status:'invalid_file'},400);
     const bytes=new Uint8Array(await file.arrayBuffer());
     if(!mp4(bytes))return json({status:'invalid_file'},400);
     const contentHash=await digest(bytes);
     const key={p_owner:uid,p_channel:channel,p_digest:contentHash};
     const claimed=await rpc('judith_youtube_upload_claim',key);
     if(VIDEO.test(claimed??''))return json({status:'duplicate',videoId:claimed});
     if(claimed!=='claimed')return json({status:'unknown'},409);
     try{
       const boundary='pilot_'+random();
       const payload=new Blob([
         '--'+boundary+'\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n'+JSON.stringify(metadata)+'\r\n',
         '--'+boundary+'\r\nContent-Type: video/mp4\r\n\r\n',file,'\r\n--'+boundary+'--\r\n'
       ]);
       const {res,data}=await request('https://www.googleapis.com/upload/youtube/v3/videos?uploadType=multipart&part=snippet,status',
         {method:'POST',headers:{Authorization:'Bearer '+fresh.access_token,'Content-Type':'multipart/related; boundary='+boundary},body:payload},45000);
       const videoId=res.ok?uploadReceipt(data,channel):null;
       if(!videoId||await rpc('judith_youtube_upload_claim',{...key,p_receipt:videoId})!=='saved')return json({status:'unknown'},409);
       return json({status:'uploaded_private',videoId});
     }catch{return json({status:'unknown'},409);}
   }catch(e){if(e instanceof Failure&&e.kind==='too_large')return json({status:'invalid_file'},413);return json({status:e instanceof Failure?e.kind:'temporary'},502);}
 };
}
const env=(key:string)=>Deno.env.get(key)?.trim()??'';
if(import.meta.main&&typeof Deno!=='undefined')Deno.serve(handler({url:env('SUPABASE_URL'),service:env('SUPABASE_SERVICE_ROLE_KEY'),
 anon:env('SUPABASE_ANON_KEY'),clientId:env('JUDITH_YOUTUBE_CLIENT_ID'),clientSecret:env('JUDITH_YOUTUBE_CLIENT_SECRET'),channel:env('JUDITH_YOUTUBE_CHANNEL_ID')}));
