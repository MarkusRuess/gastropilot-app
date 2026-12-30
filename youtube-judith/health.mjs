// Client-side gate for the existing Judith-only YouTube owner route.
// Never store a Google token in this browser; the Edge Function refreshes it server-side.
const ROOT='https://sjnwfwcpgwsavygewwzb.supabase.co/functions/v1/judith-youtube';
const CALLBACK=ROOT;
const SCOPES=['https://www.googleapis.com/auth/youtube.readonly','https://www.googleapis.com/auth/youtube.upload'];
const ALPH=/^[A-Za-z0-9_-]{43}$/;
const VIDEO=/^[A-Za-z0-9_-]{11}$/;
const FAILURE=new Set(['owner','credentials','not_connected','cancelled','invalid','invalid_file','wrong_channel','permission','offline','temporary','reauthorize','unknown']);
const POSITIVE={status:['stored'],check:['verified'],start:['redirect'],remove:['removed'],upload:['uploaded_private','duplicate']};
export const FRESH_MS=10*60*1000;
export const INITIAL=Object.freeze({status:'loading',stored:false,verifiedAt:null});

function validConsent(raw){
 if(typeof raw!=='string'||raw.length>4096)return null;
 try{
  const url=new URL(raw);
  if(url.origin!=='https://accounts.google.com'||url.pathname!=='/o/oauth2/v2/auth'||url.username||url.password||url.hash)return null;
  const p=url.searchParams;
  const exactly=(key,value)=>p.getAll(key).length===1&&p.get(key)===value;
  if(!exactly('redirect_uri',CALLBACK)||!exactly('response_type','code')||
    !exactly('access_type','offline')||!exactly('code_challenge_method','S256')||
    !exactly('include_granted_scopes','false')||
    p.getAll('client_id').length!==1||!p.get('client_id')?.endsWith('.apps.googleusercontent.com')||
    p.getAll('state').length!==1||!ALPH.test(p.get('state')??'')||
    p.getAll('code_challenge').length!==1||!ALPH.test(p.get('code_challenge')??'')||
    p.getAll('scope').length!==1||
    [...new Set((p.get('scope')??'').trim().split(/\s+/))].sort().join(' ')!==SCOPES.join(' '))return null;
  return url.href;
 }catch{return null;}
}

// Only documented responses from this exact action are accepted. Ignore all
// other provider detail and never trust a callback query string as evidence.
export function parseHealth(action,ok,data){
 const status=typeof data?.status==='string'?data.status:'temporary';
 if(!Object.hasOwn(POSITIVE,action))return {status:'temporary'};
 if(FAILURE.has(status))return {status};
 if(ok!==true||!POSITIVE[action].includes(status))return {status:action==='upload'?'unknown':'temporary'};
 if(status==='redirect'){
  const url=validConsent(data.url);return url?{status,url}:{status:'temporary'};
 }
 if(['uploaded_private','duplicate'].includes(status)){
  return VIDEO.test(data?.videoId??'')?{status,videoId:data.videoId}:{status:'unknown'};
 }
 return {status};
}
export function transition(previous=INITIAL,action,status,now=Date.now()){
 let stored=Boolean(previous.stored),verifiedAt=null;
 if(['owner','not_connected','removed','credentials'].includes(status))stored=false;
 if(action==='status'&&status==='stored')stored=true;
 if(action==='check'&&['wrong_channel','permission','reauthorize'].includes(status))stored=true;
 if((action==='check'&&status==='verified')||(action==='upload'&&['uploaded_private','duplicate'].includes(status))){
  stored=true;
  verifiedAt=now;
 }
 return {status,stored,verifiedAt};
}
export function controls(state=INITIAL,now=Date.now()){
 const blocked=['loading','owner'].includes(state.status);
 const fresh=Number.isFinite(state.verifiedAt)&&now>=state.verifiedAt&&now-state.verifiedAt<FRESH_MS;
 return {
  check:!blocked,
  start:!blocked&&['not_connected','wrong_channel','permission','reauthorize','offline','removed','cancelled','invalid'].includes(state.status),
  remove:!blocked&&state.stored===true,
  upload:!blocked&&state.stored===true&&fresh
 };
}

export async function requestHealth(action,accessToken,body,fetcher=fetch){
 if(!Object.hasOwn(POSITIVE,action))return {status:'invalid'};
 if(typeof accessToken!=='string'||!accessToken)return {status:'owner'};
 if((action==='upload')!==Boolean(body))return {status:'invalid'};
 const controller=new AbortController();
 const timeout=setTimeout(()=>controller.abort(),action==='upload'?75000:35000);
 try {
  const headers={Authorization:'Bearer '+accessToken,apikey:'sb_publishable__tucXG-IQGUhibMqMSUzCw_5RnH_sbQ'};
  if(!body)headers['Content-Type']='application/json';
  const response=await fetcher(ROOT+(body?'?action=upload':''),{
   method:'POST',headers,body:body||JSON.stringify({action}),redirect:'error',cache:'no-store',signal:controller.signal
  });
  return parseHealth(action,response.ok,await response.json());
 }catch{return {status:action==='upload'?'unknown':'temporary'};}
 finally{clearTimeout(timeout);}
}
