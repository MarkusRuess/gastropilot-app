import test from 'node:test';
import assert from 'node:assert/strict';
import {connectors,checkConnection} from './connections.mjs';
test('every API path stays scoped to the intended account',async()=>{
 const expected=[['judith','meta','judith-meta?action=check'],['judith','youtube','judith-youtube'],['friedrich','meta','friedrich-meta?action=check'],['friedrich','google','google-business-profile-oauth'],['park','google','google-business-profile-oauth']];
 for(const [brand,id,endpoint] of expected){
  const out=await checkConnection(brand,id,'test-token',async(url,request)=>{
   assert.equal(url,'https://sjnwfwcpgwsavygewwzb.supabase.co/functions/v1/'+endpoint);
   assert.equal(request.headers.Authorization,'Bearer test-token');
   assert.equal(request.redirect,'error');
   if(id==='google')assert.equal(JSON.parse(request.body).action,brand==='park'?'check_park':'check');
   if(id==='youtube')assert.equal(JSON.parse(request.body).action,'check');
   return {ok:true,json:async()=>({status:brand==='park'?'park_posts_ok':'verified',secret:'must not leak'})};
  });
  assert.equal(out.state,brand==='park'?'park_posts_ok':'verified');assert.ok(!('secret' in out));
 }
});
test('no account crossover, no unsupported/direct paid provider call',async()=>{
 for(const [brand,id] of [['dynastie','youtube'],['markus','meta'],['judith','tiktok'],['friedrich','youtube'],['judith','x'],['park','meta'],['constructor','meta']]){
  assert.deepEqual(await checkConnection(brand,id,'token',()=>{throw Error('must not fetch')}),{state:'unavailable'});
 }
 assert.deepEqual(await checkConnection('judith','meta','',()=>assert.fail()),{state:'owner'});
 assert.equal(connectors('dynastie').find(r=>r.id==='google').link,null);
});
test('positive response requires successful HTTP, unknown errors are not displayed',async()=>{
 for(const result of [{ok:false,status:'verified'},{ok:true,status:'malicious message'}]){
  assert.equal((await checkConnection('judith','meta','token',async()=>({ok:result.ok,json:async()=>({status:result.status})}))).state,'temporary');
 }
 assert.equal((await checkConnection('judith','meta','token',async()=>({ok:false,json:async()=>({status:'wrong_account'})}))).state,'wrong_account');
});
