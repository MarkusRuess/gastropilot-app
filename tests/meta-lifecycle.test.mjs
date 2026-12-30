import test from 'node:test';
import assert from 'node:assert/strict';
import * as F from '../supabase/functions/friedrich-meta/core.mjs';
import * as J from '../supabase/functions/judith-meta/core.mjs';
import {handler as fHandler} from '../supabase/functions/friedrich-meta/index.ts';
import {handler as jHandler} from '../supabase/functions/judith-meta/index.ts';

const fixtures=[
 {brand:'friedrich',core:F,handler:fHandler,business:'6a5484d1-daf6-4263-897d-24cdf536aa29',rpc:'friedrich_direct_meta_connection',handle:'_dasfriedrich'},
 {brand:'judith',core:J,handler:jHandler,business:'87889eaf-f865-4e3a-8f9a-cd01db483e0e',rpc:'judith_meta_connection',handle:'judithunddietorten'}
];
const now=Math.floor(Date.now()/1000);
const CFG={url:'https://unit-test.invalid',service:'fixture-service',anon:'fixture-anon',clientSecret:'fixture-app-secret-1234',key:'A'.repeat(43),configId:'12345678901234',version:'v27.0'};
const OWNER='fixture-owner', APP='https://markusruess.github.io';
const request=(action='check',origin=APP)=>new Request(CFG.url+'/?action='+action,{method:'POST',headers:{Origin:origin,Authorization:'Bearer '+'A'.repeat(36)}});

for(const f of fixtures){
 const good={is_valid:true,app_id:f.core.APP_ID,type:'USER',scopes:f.core.SCOPES,expires_at:now+3600,data_access_expires_at:now+7200};
 test(f.brand+' distinguishes revoked, expired, missing permission and wrong app without asset access',async()=>{
  for(const [proof,expected] of [
   [{is_valid:false,error:{message:'do not expose'}},'reauthorize'],
   [{...good,expires_at:now-1},'reauthorize'],
   [{...good,data_access_expires_at:now+200},'reauthorize'],
   [{...good,expires_at:undefined},'permission'],
   [{...good,app_id:'0'},'permission'],
   [{...good,type:'PAGE'},'permission'],
   [{...good,scopes:good.scopes.slice(1)},'permission']
  ]){
   assert.equal(f.core.authorizationStatus(proof,now),expected);
   assert.equal(f.core.authorized(proof,now),false);
  }
  assert.equal(f.core.authorizationStatus({...good,expires_at:0},now),'verified');
  assert.deepEqual(f.core.expiryDetails({...good,unexpected:'private'}),{expiresAt:good.expires_at,dataAccessExpiresAt:good.data_access_expires_at});
 });
 test(f.brand+' browser-independent read verifies exact Page/IG and returns only safe time metadata',async()=>{
  let proof=good, name=f.handle, authorized=true, graphError=null;
  const seen=[];
  const binding=[OWNER,f.core.APP_ID,f.core.PAGE,f.core.IG].join('\0');
  const encrypted=await f.core.seal(CFG.key,'fixture-token',binding);
  const h=f.handler(CFG,async(url,init)=>{
   const u=new URL(url),p=u.pathname;
   if(p==='/auth/v1/user')return Response.json({id:OWNER});
   if(p==='/rest/v1/business_members'){
    assert.equal(u.searchParams.get('business_id'),'eq.'+f.business);
    assert.equal(u.searchParams.get('user_id'),'eq.'+OWNER);
    return Response.json(authorized?[{role:'owner'}]:[]);
   }
   if(p==='/rest/v1/rpc/'+f.rpc){assert.deepEqual(JSON.parse(init.body),{p_owner:OWNER,p_action:'read'});return Response.json(encrypted);}
   assert.equal(u.host,'graph.facebook.com');
   assert.equal(init.method,undefined);
   seen.push(p);
   if(p.endsWith('/debug_token'))return graphError?Response.json({error:{message:'raw private'}},{status:graphError}):Response.json({data:proof});
   if(p.endsWith('/'+f.core.PAGE))return Response.json({id:f.core.PAGE,access_token:'fixture-page-token',instagram_business_account:{id:f.core.IG}});
   if(p.endsWith('/'+f.core.IG))return Response.json({id:f.core.IG,username:name});
   assert.fail('Unexpected path '+p);
  });
  const result=async()=>await (await h(request())).json();
  assert.deepEqual(await result(),{status:'verified',expiresAt:good.expires_at,dataAccessExpiresAt:good.data_access_expires_at});
  assert.deepEqual(seen,['/v27.0/debug_token','/v27.0/'+f.core.PAGE,'/v27.0/'+f.core.IG]);
  seen.length=0; proof={is_valid:false};
  assert.deepEqual(await result(),{status:'reauthorize'});
  assert.deepEqual(seen,['/v27.0/debug_token']);
  seen.length=0; proof=good; name='wrong-account';
  assert.deepEqual(await result(),{status:'wrong_account'});
  seen.length=0; name=f.handle; graphError=429;
  assert.deepEqual(await result(),{status:'temporary'});assert.deepEqual(seen,['/v27.0/debug_token']);
  seen.length=0; graphError=503;
  assert.deepEqual(await result(),{status:'temporary'});
  seen.length=0; graphError=null; authorized=false;
  assert.deepEqual(await result(),{status:'owner'});assert.deepEqual(seen,[]);
  assert.equal((await h(request('check','https://foreign.example'))).status,403);
 });
}
