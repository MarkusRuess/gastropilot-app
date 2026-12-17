import {createHash} from 'node:crypto';
import {createOAuthReader} from './oauth-reader.mjs';
import {createOwnerOAuthHandler} from './owner-oauth-handler.mjs';
import {sealConnection} from './sealed-connection.mjs';

const origin='https://markusruess.github.io';
const project='https://sjnwfwcpgwsavygewwzb.supabase.co';
const redirect=project+'/functions/v1/judith-x-oauth';
const business='87889eaf-f865-4e3a-8f9a-cd01db483e0e';
const uuid=/^[a-f\d]{8}(?:-[a-f\d]{4}){3}-[a-f\d]{12}$/i;
const validState=/^[A-Za-z0-9_-]{43}$/;
const validCode=/^[A-Za-z0-9._~+\/=-]{1,2048}$/;
const stableHash=v=>createHash('sha256').update(v).digest('base64url');

export function createJudithXRuntime({service,anon,clientId,clientSecret,encryptionKey,
  enabled=false,fetchImpl=globalThis.fetch}={}) {
  const ready=enabled===true && !!service && !!anon && !!clientId && !!clientSecret &&
    typeof encryptionKey==='string' && /^[A-Za-z0-9_-]{43}$/.test(encryptionKey);
  const headers={'cache-control':'no-store','referrer-policy':'no-referrer',
    'x-content-type-options':'nosniff','content-type':'text/plain; charset=utf-8'};
  const oauth=createOAuthReader({enabled:ready,clientId,clientSecret,callbackUrl:redirect,
    expectedHandle:'JudithWalli',fetchImpl});
  const elevated={apikey:service,Authorization:'Bearer '+service,'Content-Type':'application/json'};
  const isOwnerId=v=>typeof v==='string'&&uuid.test(v);

  async function rest(path,init){
    const res=await fetchImpl(project+path,{...init,redirect:'error',signal:AbortSignal.timeout(8000)});
    if(!res.ok)throw new Error('api_unavailable');
    return await res.json();
  }
  async function rpc(fn,args){
    return rest('/rest/v1/rpc/judith_x_'+fn,{method:'POST',headers:elevated,body:JSON.stringify(args)});
  }
  async function authenticateOwner(req){
    const auth=req.headers.get('authorization')||'';
    if(!/^Bearer [A-Za-z0-9._-]{30,4096}$/.test(auth))return null;
    const user=await rest('/auth/v1/user',{headers:{apikey:anon,Authorization:auth}});
    if(!isOwnerId(user?.id)||user.is_anonymous===true)return null;
    const qs=new URLSearchParams({select:'role',business_id:'eq.'+business,user_id:'eq.'+user.id,role:'eq.owner',limit:'1'});
    const members=await rest('/rest/v1/business_members?'+qs,{headers:elevated});
    return members?.[0]?.role==='owner'?user.id:null;
  }
  const storeFor=state=>({
    async getVerifiedAccountId(owner){return (await rpc('connection_status',{p_owner:owner}))?.[0]?.x_user_id??null;},
    saveState:(owner,data)=>rpc('state_start',{p_owner:owner,p_hash:stableHash(data.state),p_verifier:data.verifier}),
    async consumeState(owner,s){
      const row=(await rpc('state_take',{p_owner:owner,p_hash:stableHash(s)}))?.[0];
      return row?{state:s,verifier:row.verifier,expiresAt:Date.parse(row.expires_at)}:null;
    },
    saveVerifiedAccount(owner,account,pair){
      return rpc('connection_save',{p_owner:owner,p_hash:stableHash(state),p_x_id:account.id,p_handle:account.handle,
        p_sealed:sealConnection(encryptionKey,owner,account,pair)});
    }
  });
  const budget={
    canVerify:owner=>rpc('verification_gate',{p_owner:owner,p_consume:false}),
    reserveOneVerification:owner=>rpc('verification_gate',{p_owner:owner,p_consume:true})
  };
  const submit=createOwnerOAuthHandler({oauth,authenticateOwner,budget,origin,store:{
    ...storeFor(''),
    // Completion is handled only by the public callback with a single-use state.
    consumeState:async()=>null,saveVerifiedAccount:async()=>false
  }});

  function cleanResult(result){
    const landing=origin+'/gastropilot-app/x-judith/?status='+result;
    return new Response(null,{status:303,headers:{...headers,location:landing}});
  }
  return async request=>{
    if(!ready){
      return new Response(request.method==='HEAD'?null:
        'GastroPilot · Judith X: Ruecksprungadresse erreichbar. Anbindung noch nicht aktiviert.',
        {status: request.method==='GET'||request.method==='HEAD'?200:503,headers});
    }
    if(request.method!=='GET')return submit(request);
    const p=new URL(request.url).searchParams;
    if(!p.has('state')&&!p.has('code')&&!p.has('error'))
      return new Response('GastroPilot · Judith X: Ruecksprungadresse erreichbar.',{headers});
    const s=p.get('state'), code=p.get('code');
    if(p.getAll('state').length!==1||!validState.test(s||''))return cleanResult('invalid');
    if(p.has('error'))return cleanResult('cancelled');
    if(p.getAll('code').length!==1||!validCode.test(code||''))return cleanResult('invalid');
    try{
      const owner=await rpc('callback_owner',{p_hash:stableHash(s)});
      if(!isOwnerId(owner))return cleanResult('invalid');
      const store=storeFor(s);
      const verified=await oauth.complete({state:s,code,
        consumeState:value=>store.consumeState(owner,value),
        reserveRead:()=>budget.reserveOneVerification(owner),
        expectedId:(await store.getVerifiedAccountId(owner))??undefined
      });
      if(verified.status!=='account_verified'){
        const pub=new Set(['wrong_account','budget_not_available','reauthorization_required']);
        return cleanResult(pub.has(verified.status)?verified.status:'invalid');
      }
      return cleanResult(await store.saveVerifiedAccount(owner,verified.account,verified.serverOnly)===true?'verified':'temporary');
    }catch{return cleanResult('temporary');}
  };
}
