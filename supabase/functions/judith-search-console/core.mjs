export const GOOG_SCOPE='https://www.googleapis.com/auth/webmasters.readonly';
export const TARGET='https://judithwalli.at/';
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
  u.search=new URLSearchParams({client_id:clientId,redirect_uri:redirect,response_type:'code',scope:GOOG_SCOPE,
    access_type:'offline',prompt:'consent select_account',include_granted_scopes:'false',
    state,code_challenge:challenge,code_challenge_method:'S256'}).toString();
  return u.href;
}
async function key(secret){
  const input=await crypto.subtle.importKey('raw',enc.encode(secret),'HKDF',false,['deriveKey']);
  return crypto.subtle.deriveKey({name:'HKDF',hash:'SHA-256',salt:enc.encode('gastropilot/judith'),info:enc.encode('google-search-console/refresh/v1')},input,{name:'AES-GCM',length:256},false,['encrypt','decrypt']);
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
export const SITE_LIST='https://www.googleapis.com/webmasters/v3/sites';
export const SEARCH_ANALYTICS=SITE_LIST+'/'+encodeURIComponent(TARGET)+'/searchAnalytics/query';
const dimensions=new Set(['query','page','device','country','date','searchAppearance']);
const periods=new Set([7,28,90]);
const pacific=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Los_Angeles',year:'numeric',month:'2-digit',day:'2-digit'});
const day=86400000;
function iso(utcMs){return new Date(utcMs).toISOString().slice(0,10);}
export function reportingPeriods(days,now=new Date()){
  if(!periods.has(days))return null;
  const parts=Object.fromEntries(pacific.formatToParts(now).filter(v=>v.type!=='literal').map(v=>[v.type,Number(v.value)]));
  const finalDay=Date.UTC(parts.year,parts.month-1,parts.day)-3*day;
  return {current:{startDate:iso(finalDay-(days-1)*day),endDate:iso(finalDay)},previous:{startDate:iso(finalDay-(2*days-1)*day),endDate:iso(finalDay-days*day)}};
}
export function normalizeRequest(args,now){
  if(!dimensions.has(args?.dimension))return null;
  const periods=reportingPeriods(args.days,now);
  return periods?{dimension:args.dimension,periods}:null;
}
export function queryRequest(period,dimension){
  return {...period,type:'web',dataState:'final',rowLimit:dimension?(dimension==='date'?90:25):1,
    ...(dimension?{dimensions:[dimension]}:{})};
}
export function hasProperty(response){
  return Array.isArray(response?.siteEntry)&&response.siteEntry.some(
    s=>s?.siteUrl===TARGET&&['siteOwner','siteFullUser','siteRestrictedUser'].includes(s.permissionLevel));
}
const num=(n,lo=0,hi=Number.MAX_SAFE_INTEGER)=>typeof n==='number'&&Number.isFinite(n)&&n>=lo&&n<=hi;
export function metrics(row){
  if(!row||!num(row.clicks)||!num(row.impressions)||!num(row.ctr,0,1)||!num(row.position))return null;
  return {clicks:row.clicks,impressions:row.impressions,ctr:row.ctr,position:row.position};
}
export function topRows(data,dim){
  const limit=dim==='date'?90:25;
  return (Array.isArray(data?.rows)?data.rows:[]).slice(0,limit).flatMap(row=>{
    const value=metrics(row),key=row?.keys?.[0];
    return value&&typeof key==='string'?[{key:key.slice(0,2048),...value}]:[];
  });
}
