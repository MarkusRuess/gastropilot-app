const ORIGINS=new Set(['https://markusruess.at','https://www.markusruess.at']);
export const CONSENT_VERSION='website-check-contact-v1';
const MAX_BODY=4096;
const clean=(s,max)=>typeof s==='string'&&s===s.normalize('NFC')&&s.length<=max&&!/[\x00-\x1f\x7f]/.test(s)?s.trim():null;
const domainOk=(v)=>typeof v==='string'&&v.length>=3&&v.length<=253&&v.split('.').length>=2&&v.split('.').every(x=>/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(x))&&/[a-z]/.test(v.split('.').at(-1))&&!/\.(?:local|localhost|test|invalid|example|internal|onion|lan|home)$/.test(v);
export function validate(data){
 if(!data||typeof data!=='object'||Array.isArray(data))return null;
 const fields=['company','website','email','consent','consent_version','honeypot'];
 if(Object.keys(data).some(k=>!fields.includes(k)))return null;
 if(data.consent!==true||data.consent_version!==CONSENT_VERSION)return null;
 const company=clean(data.company,150),raw=clean(data.website,500),email=clean(data.email,254)?.toLowerCase();
 if(!company||!raw||!email||email.length<5||! /^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-z0-9.-]+$/.test(email))return null;
 const [mailbox,mailDomain]=email.split('@');
 if(mailbox.length>64||mailbox.startsWith('.')||mailbox.endsWith('.')||mailbox.includes('..')||!domainOk(mailDomain))return null;
 let url;try{url=new URL(/^https?:\/\//i.test(raw)?raw:'https://'+raw)}catch{return null}
 if(!['http:','https:'].includes(url.protocol)||url.username||url.password||url.port||!domainOk(url.hostname))return null;
 // Only the origin is retained: never keep query strings, paths or private tokens.
 const domain=url.hostname.replace(/^www\./,'');
 const website=url.protocol+'//'+url.hostname+'/';
 if(website.length>500||!domainOk(domain))return null;
 return {company,website,domain,email,consent_version:CONSENT_VERSION};
}
const headers=(origin)=>({'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Vary':'Origin',...(ORIGINS.has(origin)?{'Access-Control-Allow-Origin':origin,'Access-Control-Allow-Methods':'POST, OPTIONS','Access-Control-Allow-Headers':'Content-Type'}:{})});
const reply=(origin,status,code)=>new Response(JSON.stringify({status:code}),{status,headers:headers(origin)});
async function body(req){
 const length=req.headers.get('content-length');if(length!==null&&(!/^\d+$/.test(length)||Number(length)>MAX_BODY))return null;
 if(!req.body)return null;
 const reader=req.body.getReader(),chunks=[];let total=0;
 try{for(;;){const {done,value}=await reader.read();if(done)break;total+=value.byteLength;if(total>MAX_BODY){await reader.cancel();return null}chunks.push(value)}}
 catch{return null}
 finally{reader.releaseLock()}
 const bytes=new Uint8Array(total);let offset=0;for(const c of chunks){bytes.set(c,offset);offset+=c.byteLength}
 try{return JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes))}catch{return null}
}
export function createHandler(submit){
 return async req=>{
  const origin=req.headers.get('origin')??'';
  if(!ORIGINS.has(origin))return reply(origin,403,'forbidden');
  if(req.method==='OPTIONS')return new Response(null,{status:204,headers:headers(origin)});
  if(req.method!=='POST')return reply(origin,405,'method_not_allowed');
  if(!/^application\/json(?:\s*;|$)/i.test(req.headers.get('content-type')??''))return reply(origin,415,'json_required');
  let data=await body(req);
  if(data&&typeof data==='object'&&typeof data.honeypot==='string'&&data.honeypot.trim())return reply(origin,202,'accepted');
  let v=validate(data);if(!v)return reply(origin,400,'invalid');
  try{
   const status=await submit(v);
   if(status==='accepted')return reply(origin,202,'accepted');
   if(status==='invalid')return reply(origin,400,'invalid');
   if(status==='unavailable')return reply(origin,429,'unavailable');
   return reply(origin,503,'unavailable');
  }catch{return reply(origin,503,'unavailable')}
 }
}
