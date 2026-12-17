import test from 'node:test';
import assert from 'node:assert/strict';
import {randomBytes} from 'node:crypto';
import {createJudithXRuntime} from '../integrations/x/supabase-adapter.mjs';
const endpoint='https://sjnwfwcpgwsavygewwzb.supabase.co/functions/v1/judith-x-oauth';
const config={service:'test-service-value',anon:'test-anon-value',clientId:'client_test',clientSecret:'secret_test',
 encryptionKey:randomBytes(32).toString('base64url'),enabled:true};
const state='a'.repeat(43), owner='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const json=(value,status=200)=>Response.json(value,{status});
test('inactive state never makes calls and never exposes callback inputs',async()=>{
 const h=createJudithXRuntime({...config,enabled:false,fetchImpl:()=>assert.fail()});
 assert.doesNotMatch(await (await h(new Request(endpoint+'?code=sensitive'))).text(),/sensitive/);
 assert.equal((await h(new Request(endpoint,{method:'POST'}))).status,503);
});
test('callback rejects malformed and duplicate data without external requests',async()=>{
 const h=createJudithXRuntime({...config,fetchImpl:()=>assert.fail()});
 for(const query of ['?state=bad&code=x','?state='+state+'&code=x&code=y']){
   const response=await h(new Request(endpoint+query));
   assert.match(response.headers.get('location'),/status=invalid$/);
 }
});
test('zero paid-read approval prevents even the token exchange in a valid callback',async()=>{
 const calls=[];
 const h=createJudithXRuntime({...config,fetchImpl:(url,init)=>{
   assert.ok(url.startsWith('https://sjnwfwcpgwsavygewwzb.supabase.co/rest/v1/rpc/'));
   const method=url.split('/').at(-1); calls.push(method);
   if(method==='judith_x_callback_owner')return json(owner);
   if(method==='judith_x_connection_status')return json([]);
   if(method==='judith_x_state_take')return json([{verifier:'b'.repeat(43),expires_at:new Date(Date.now()+120000).toISOString()}]);
   if(method==='judith_x_verification_gate'){assert.equal(JSON.parse(init.body).p_consume,true);return json(false);}
   assert.fail('Unexpected outbound call');
 }});
 const r=await h(new Request(endpoint+'?state='+state+'&code=test-code'));
 assert.equal(r.status,303);
 assert.match(r.headers.get('location'),/status=budget_not_available$/);
 assert.equal(calls.length,4);
});
test('authenticated Judith owner gets an explicit budget gate, not a misleading setup success',async()=>{
 const h=createJudithXRuntime({...config,fetchImpl:url=>{
   if(url.includes('/auth/v1/user'))return json({id:owner});
   if(url.includes('/business_members?'))return json([{role:'owner'}]);
   if(url.endsWith('/judith_x_verification_gate'))return json(false);
   assert.fail('Unexpected outbound call');
 }});
 const r=await h(new Request(endpoint,{method:'POST',headers:{Origin:'https://markusruess.github.io',
    Authorization:'Bearer '+'a'.repeat(32),'Content-Type':'application/json'},body:'{"action":"start"}'}));
 assert.equal(r.status,409);
 assert.deepEqual(await r.json(),{status:'budget_not_available'});
});
