export const GOOG_SCOPE='https://www.googleapis.com/auth/business.manage';
export const TARGET='locations/17368256798566606201';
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
    access_type:'offline',prompt:'consent select_account',login_hint:'office@dasfriedrich.at',
    state,code_challenge:challenge,code_challenge_method:'S256'}).toString();
  return u.href;
}
async function key(secret){
  const input=await crypto.subtle.importKey('raw',enc.encode(secret),'HKDF',false,['deriveKey']);
  return crypto.subtle.deriveKey({name:'HKDF',hash:'SHA-256',salt:enc.encode('gastropilot/friedrich'),info:enc.encode('google-business-profile/refresh/v1')},input,{name:'AES-GCM',length:256},false,['encrypt','decrypt']);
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
export async function locate(get){
  const acct='https://mybusinessaccountmanagement.googleapis.com/v1/accounts';
  let token;let total=0;let accountPages=0;
  do{
    const u=new URL(acct);u.searchParams.set('pageSize','20');if(token)u.searchParams.set('pageToken',token);
    const j=await get(u);
    for(const a of j.accounts??[]){
      if(!/^accounts\/\d+$/.test(a.name??''))continue;
      let locationToken;let pages=0;
      do{
        // Filter for the verified location ID locally and never return other listings.
        const loc=new URL('https://mybusinessbusinessinformation.googleapis.com/v1/'+a.name+'/locations');
        loc.searchParams.set('readMask','name');loc.searchParams.set('pageSize','100');
        if(locationToken)loc.searchParams.set('pageToken',locationToken);
        const result=await get(loc);
        if((result.locations??[]).some(l=>l.name===TARGET))return true;
        locationToken=result.nextPageToken;
      }while(locationToken&&++pages<5);
      if(++total>=20)return false;
    }
    token=j.nextPageToken;
  }while(token&&++accountPages<3&&total<20);
  return false;
}
