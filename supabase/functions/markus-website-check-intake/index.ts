import {createHandler} from './core.mjs';
const url=Deno.env.get('SUPABASE_URL')??'';
const service=Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')??'';
// No third-party website fetch or outbound mail, and no credentials leave the server.
export default {fetch:createHandler(async(v)=>{
 if(!url||!service)return 'backend_unavailable';
 const res=await fetch(url+'/rest/v1/rpc/markus_website_check_intake',{
  method:'POST',redirect:'error',signal:AbortSignal.timeout(8000),
  headers:{apikey:service,Authorization:'Bearer '+service,'Content-Type':'application/json'},
  body:JSON.stringify({p_company:v.company,p_website:v.website,p_domain:v.domain,p_contact_email:v.email,p_consent_version:v.consent_version})
 });
 if(!res.ok)return 'backend_unavailable';
 const status=await res.json();
 return typeof status==='string'?status:'backend_unavailable';
})}
