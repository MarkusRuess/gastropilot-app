/** Backend orchestration only. A deployment must provide real owner verification,
 * encrypted storage, an atomic state store, and a durable read-budget reservation. */
export function createOwnerOAuthHandler({
  oauth, authenticateOwner, store, budget, origin = 'https://markusruess.github.io'
}) {
  const security = {'Cache-Control':'no-store','Referrer-Policy':'no-referrer',
    'X-Content-Type-Options':'nosniff',Vary:'Origin','Access-Control-Allow-Origin':origin,
    'Access-Control-Allow-Headers':'authorization, apikey, content-type',
    'Access-Control-Allow-Methods':'POST, OPTIONS'};
  const json=(status,code=200,extra={})=>Response.json({status,...extra},{status:code,headers:security});
  const readable = new Set(['not_connected','verified','account_unavailable','token_unavailable',
    'invalid_callback','budget_not_available','wrong_account','reauthorization_required','disabled']);
  const opaque = /^[a-zA-Z0-9._~+\/=-]{1,2048}$/;
  const statePattern = /^[a-zA-Z0-9._~-]{43,128}$/;
  return async request => {
    if(request.headers.get('origin')!==origin) return new Response(null,{status:403});
    if(request.method==='OPTIONS')return new Response(null,{status:204,headers:security});
    if(request.method!=='POST')return json('method',405);
    try {
      const owner=await authenticateOwner(request);
      if(!owner || typeof owner!=='string')return json('owner_required',403);
      if(!/^application\/json(?:;|$)/i.test(request.headers.get('content-type')||''))return json('invalid',400);
      const stream=request.body?.getReader();
      if(!stream)return json('invalid',400);
      let bytes=0, input='';
      const decoder=new TextDecoder('utf-8',{fatal:true});
      try{
        for(;;){
          const {done,value}=await stream.read();
          if(done)break;
          if((bytes+=value.byteLength)>4096){void stream.cancel().catch(()=>{});return json('invalid',400);}
          input+=decoder.decode(value,{stream:true});
        }
        input+=decoder.decode();
      }finally{stream.releaseLock();}
      let cmd;
      try{cmd=JSON.parse(input);}catch{return json('invalid',400);}
      if(!cmd || typeof cmd!=='object' || Array.isArray(cmd))return json('invalid',400);
      const keys=Object.keys(cmd);
      if(cmd.action==='status' && keys.length===1){
        const id=await store.getVerifiedAccountId(owner);
        return json(id?'verified':'not_connected');
      }
      if(cmd.action==='start' && keys.length===1){
        if(!await budget.canVerify(owner))return json('budget_not_available',409);
        const a=oauth.begin();
        if(a.status!=='authorize')return json('disabled',503);
        if(await store.saveState(owner,a.serverOnly)!==true)return json('temporary',503);
        return json('authorize',200,{url:a.url,state:a.serverOnly.state});
      }
      if(cmd.action!=='complete'||keys.length!==3||!statePattern.test(cmd.state||'')||!opaque.test(cmd.code||''))
        return json('invalid',400);
      const result=await oauth.complete({
        state:cmd.state,code:cmd.code,
        consumeState:(state)=>store.consumeState(owner,state),
        reserveRead:()=>budget.reserveOneVerification(owner),
        expectedId:(await store.getVerifiedAccountId(owner))??undefined
      });
      if(result.status!=='account_verified')return json(readable.has(result.status)?result.status:'temporary',409);
      if(await store.saveVerifiedAccount(owner,result.account,result.serverOnly)!==true)return json('temporary',503);
      return json('verified',200,{handle:result.account.handle});
    }catch{return json('temporary',503);}
  };
}
