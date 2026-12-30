import {test} from 'node:test';
import assert from 'node:assert/strict';
import {handler} from '../supabase/functions/friedrich-meta/index.ts';
import {APP_ID,PAGE,IG,HANDLE,SCOPES,exactRelationship,seal,unseal} from '../supabase/functions/friedrich-meta/core.mjs';
const APP='https://markusruess.github.io', BASE='https://unit-test.invalid', UID='fake-owner';
const config={url:BASE,service:'fake-service',anon:'fake-anon',clientSecret:'fake-test-secret-no-prod-use',key:'A'.repeat(43),configId:'12345678901234',version:'v27.0'};
const expires=Math.floor(Date.now()/1000)+3600;
const binding=[UID,APP_ID,PAGE,IG].join('\0');
const req=(action)=>new Request(BASE+'/?action='+action,{method:'POST',headers:{Origin:APP,Authorization:'Bearer '+'A'.repeat(36)}});
const pair=()=>({id:PAGE,instagram_business_account:{id:IG}});
test('allows just Das Friedrich ID pair and exact handle; encrypted tokens are tenant-bound',async()=>{
  assert.equal(exactRelationship(pair(),{id:IG,username:HANDLE}),true);
  assert.equal(exactRelationship(pair(),{id:IG,username:'wrong'}),false);
  assert.equal(exactRelationship({id:'703380213053994',instagram_business_account:{id:IG}},{id:IG,username:HANDLE}),false);
  const sealed=await seal(config.key,'fixture-token',binding);
  assert.equal(await unseal(config.key,sealed,binding),'fixture-token');
  await assert.rejects(unseal(config.key,sealed,binding+'x'));
});
test('status inspector only reads fixed Graph destinations, owner-only, and fails closed on wrong linked account',async()=>{
  const encrypted=await seal(config.key,'fixture-token',binding);
  let owner=true,ig=IG;const seen=[];
  const h=handler(config,async(url,init)=>{
    const u=new URL(url),p=u.pathname;
    if(p==='/auth/v1/user')return Response.json({id:UID});
    if(p==='/rest/v1/business_members'){
      assert.equal(u.searchParams.get('business_id'),'eq.6a5484d1-daf6-4263-897d-24cdf536aa29');
      return Response.json(owner?[{role:'owner'}]:[]);
    }
    if(p==='/rest/v1/rpc/friedrich_direct_meta_connection'){
      assert.deepEqual(JSON.parse(init.body),{p_owner:UID,p_action:'read'});
      return Response.json(encrypted);
    }
    assert.equal(u.host,'graph.facebook.com');
    assert.equal(init.method,undefined);
    seen.push(p);
    if(p.endsWith('/debug_token'))return Response.json({data:{is_valid:true,app_id:APP_ID,type:'USER',scopes:SCOPES,expires_at:expires,data_access_expires_at:expires}});
    if(p.endsWith('/'+PAGE))return Response.json({id:PAGE,access_token:'fixture-page-token',instagram_business_account:{id:ig}});
    if(p.endsWith('/'+IG))return Response.json({id:IG,username:HANDLE});
    throw Error('unexpected path');
  });
  assert.deepEqual(await (await h(req('check'))).json(),{status:'verified',expiresAt:expires,dataAccessExpiresAt:expires});
  assert.deepEqual(seen,['/v27.0/debug_token','/v27.0/'+PAGE,'/v27.0/'+IG]);
  ig='17841403085810136';seen.length=0;
  assert.equal((await (await h(req('check'))).json()).status,'wrong_account');
  assert.equal(seen.length,2);
  owner=false;seen.length=0;
  assert.equal((await h(req('check'))).status,403);
  assert.equal(seen.length,0);
  assert.equal((await h(req('publish'))).status,403);
});
