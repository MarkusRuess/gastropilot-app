import test from 'node:test';
import assert from 'node:assert/strict';
import {APP_ID,PAGE,IG,SCOPES,authorized,exactAccounts,consentUrl,seal,unseal,hash,random,goodState} from '../supabase/functions/judith-meta/core.mjs';
test('only exact page-to-Instagram pair',()=>{
 const pair={id:PAGE,instagram_business_account:{id:IG}};
 assert.equal(exactAccounts({data:[pair]}),true);
 assert.equal(exactAccounts({data:[{...pair,id:'other'}]}),false);
 assert.equal(exactAccounts({data:[{id:PAGE,instagram_business_account:{id:'other'}}]}),false);
 assert.equal(exactAccounts({data:[pair,pair]}),false);
});
test('right app, full scopes, non-expiring-soon user token',()=>{
 const p={is_valid:true,app_id:APP_ID,type:'USER',scopes:SCOPES,expires_at:1800,data_access_expires_at:1900};
 assert(authorized(p,1000));assert(!authorized({...p,app_id:'0'},1000));
 assert(!authorized({...p,type:'PAGE'},1000));assert(!authorized({...p,expires_at:1050},1000));
 assert(!authorized({...p,data_access_expires_at:1050},1000));assert(!authorized({...p,scopes:SCOPES.slice(1)},1000));
});
test('code requested, specific app and configuration, hashed state',async()=>{
 const state=random(),u=new URL(consentUrl('v24.0','123','https://example.com',state));
 assert.equal(u.origin,'https://www.facebook.com');assert.equal(u.searchParams.get('response_type'),'code');
 assert.equal(u.searchParams.get('config_id'),'123');assert.equal(u.searchParams.get('client_id'),APP_ID);
 assert(goodState(state));assert(goodState(await hash(state)));assert(!goodState('wrong'));
});
test('auth token encrypted and bound to owner',async()=>{
 const secret=random(), encrypted=await seal(secret,'fixture-token','owner-a');
 assert(!encrypted.includes('fixture-token'));assert.equal(await unseal(secret,encrypted,'owner-a'),'fixture-token');
 await assert.rejects(unseal(secret,encrypted,'owner-b'));
});

import {handler} from '../supabase/functions/judith-meta/index.ts';
test('untrusted origins and unrecognized callback state stop without any backend request',async()=>{
 const run=handler({},()=>{throw new Error('unexpected network')});
 assert.equal((await run(new Request('https://example.com',{method:'POST',headers:{origin:'https://example.org'}}))).status,403);
 assert.match((await run(new Request('https://example.com/?code=fixture&state=bad'))).headers.get('location'),/status=invalid$/);
});
test('non-owner cannot start or remove authorization',async()=>{
 let calls=0;
 const run=handler({url:'https://db.example'},async endpoint=>{
  calls++;
  if(endpoint.includes('/auth/v1/user'))return Response.json({id:'fixture'});
  if(endpoint.includes('/business_members?'))return Response.json([]);
  throw new Error('unexpected network');
 });
 const res=await run(new Request('https://example.com/?action=start',{method:'POST',
  headers:{origin:'https://markusruess.github.io',authorization:'Bearer '+ 'a'.repeat(35)}}));
 assert.equal(res.status,403);assert.equal(calls,2);
});

test('callback verifies fixed page with a Page token if Meta omits the linked account in account listing',async()=>{
 const state=random();let saved=false;
 const run=handler({url:'https://db.example',clientSecret:'fixture-app-secret-1234',configId:'123456789012345',key:random(),version:'v24.0'},async(endpoint,options)=>{
  const u=new URL(endpoint);const path=u.pathname;
  if(path.endsWith('/judith_meta_state_take'))return Response.json([{owner_id:'fixture-owner'}]);
  if(path.endsWith('/judith_meta_connection')){
   const p=JSON.parse(options.body);assert.notEqual(p.p_sealed,'long');saved=true;return Response.json('saved');
  }
  if(path.endsWith('/oauth/access_token'))return Response.json({access_token:u.searchParams.has('fb_exchange_token')?'long':'short'});
  if(path.endsWith('/debug_token'))return Response.json({data:{is_valid:true,app_id:APP_ID,type:'USER',scopes:SCOPES,expires_at:Math.floor(Date.now()/1000)+3600,data_access_expires_at:0}});
  if(path.endsWith('/me/accounts'))return Response.json({data:[{id:PAGE}]});
  if(path.endsWith('/'+PAGE))return Response.json(options.headers.Authorization==='Bearer pinned'?
   {id:PAGE,connected_instagram_account:{id:IG}}:{id:PAGE,access_token:'pinned'});
  if(path.endsWith('/'+IG)){assert.equal(options.headers.Authorization,'Bearer pinned');return Response.json({id:IG,username:'judithunddietorten'});}
  throw new Error('unexpected path');
 });
 const res=await run(new Request('https://edge.example/?code=fixture&state='+state));
 assert.match(res.headers.get('location'),/status=connected$/);assert(saved);
});

test('provider-valid token may omit a fixed expiry as zero, but not be expired or invalid',()=>{
 const p={is_valid:true,app_id:APP_ID,type:'USER',scopes:SCOPES,expires_at:0,data_access_expires_at:1900};
 assert(authorized(p,1000));assert(!authorized({...p,is_valid:false},1000));assert(!authorized({...p,expires_at:999},1000));assert(!authorized({...p,data_access_expires_at:999},1000));
});
