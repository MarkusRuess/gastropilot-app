import {test,mock} from 'node:test';
import assert from 'node:assert/strict';
import {GOOG_SCOPE,TARGET,hash,random,locate,seal,unseal} from '../supabase/functions/google-business-profile-oauth/core.mjs';
import {handler} from '../supabase/functions/google-business-profile-oauth/index.ts';
const app='https://markusruess.github.io', url='https://project.stub.invalid', endpoint='https://function.stub.invalid';
const secret='local-fake-secret-123456789';
const factory=()=>handler({url,anon:'fake-anon',service:'fake-service',clientId:'fixture.apps.googleusercontent.com',clientSecret:secret});
const post=(action, origin=app, withToken=true)=>new Request(endpoint,{method:'POST',headers:{Origin:origin,...(withToken?{Authorization:'Bearer '+'a'.repeat(43)}:{}),'Content-Type':'application/json'},body:JSON.stringify({action})});
const j=(body,status=200)=>Response.json(body,{status});
test('refresh token is authenticated and bound to the owner',async()=>{
 const ciphertext=await seal(secret,'refresh-01','owner');
 assert.notEqual(ciphertext,await seal(secret,'refresh-01','owner'));
 assert.equal(await unseal(secret,ciphertext,'owner'),'refresh-01');
 await assert.rejects(unseal(secret,ciphertext,'not-owner'));
 await assert.rejects(unseal('wrong',ciphertext,'owner'));
});
test('no bearer or cross-origin calls never access provider or database',async()=>{
 const spy=mock.method(globalThis,'fetch',()=>{throw Error('must not fetch');});
 try{const h=factory();
   assert.equal((await h(post('start',app,false))).status,403);
   assert.equal((await h(post('start','https://other.invalid'))).status,403);
   const bad=await h(new Request(endpoint+'?state=no&code=fake'));assert.match(bad.headers.get('Location'),/invalid$/);
   assert.equal(spy.mock.callCount(),0);
 }finally{spy.mock.restore();}
});
test('location check requests only names and ignores other sites',async()=>{
 const hits=[];
 const get=async u=>{hits.push(u);return u.pathname==='/v1/accounts'?{accounts:[{name:'accounts/123'}]}:{locations:[{name:'locations/456'},{name:TARGET}]};};
 assert.equal(await locate(get),true);
 assert.equal(hits[1].searchParams.get('readMask'),'name');
 assert.equal(await locate(async u=>u.pathname==='/v1/accounts'?{accounts:[{name:'accounts/123'}]}:{locations:[{name:'locations/456'}]}),false);
});
test('owner authorization, one-time callback, read proof, encrypted refresh and recheck',async()=>{
 let role='owner',stateRow,stored,calls=[];
 const h=factory();
 const spy=mock.method(globalThis,'fetch',async(input,init)=>{
   const u=new URL(input);calls.push(u.host+u.pathname);
   if(u.pathname==='/auth/v1/user')return j({id:'owner-1'});
   if(u.pathname==='/rest/v1/business_members')return j(role==='owner'?[{role}]:[]);
   if(u.pathname.endsWith('state_start')){const a=JSON.parse(init.body);stateRow=a;return j(true);}
   if(u.pathname.endsWith('state_take')){const a=JSON.parse(init.body);if(!stateRow||stateRow.p_hash!==a.p_hash)return j([]);const out=[{owner_id:stateRow.p_owner,verifier:stateRow.p_verifier}];stateRow=null;return j(out);}
   if(u.host==='oauth2.googleapis.com'){
     assert.equal(init.body.get('client_secret'),secret);
     if(init.body.get('grant_type')==='authorization_code')assert.match(init.body.get('code_verifier'),/^[a-zA-Z0-9_-]{43}$/);
     else assert.equal(init.body.get('refresh_token'),'fixture-refresh');
     return j({access_token:'fixture-access',refresh_token:'fixture-refresh',scope:GOOG_SCOPE});
   }
   if(u.pathname==='/v1/accounts')return j({accounts:[{name:'accounts/345'}]});
   if(u.pathname==='/v1/accounts/345/locations')return j({locations:[{name:TARGET}]});
   if(u.pathname.endsWith('connection')){
     const a=JSON.parse(init.body);assert.equal(a.p_owner,'owner-1');
     if(a.p_action==='save'){
       assert.notEqual(a.p_sealed,'fixture-refresh');assert.match(a.p_state_hash,/^[A-Za-z0-9_-]{43}$/);stored=a.p_sealed;return j('saved');
     }
     if(a.p_action==='read')return j(stored);
     if(a.p_action==='remove'){stored=null;return j('removed');}
   }
   throw Error('unexpected path');
 });
 try{
   role='non-owner';assert.equal((await h(post('start'))).status,403);
   assert.ok(!calls.some(s=>s.includes('state_start')));
   role='owner';const start=await (await h(post('start'))).json();
   const u=new URL(start.url);assert.equal(u.origin,'https://accounts.google.com');
   assert.equal(u.searchParams.get('access_type'),'offline');assert.equal(u.searchParams.get('code_challenge_method'),'S256');
   assert.equal(u.searchParams.get('code_challenge'),await hash(stateRow.p_verifier));
   assert.equal(stateRow.p_hash,await hash(u.searchParams.get('state')));
   const target=endpoint+'?state='+u.searchParams.get('state')+'&code=example';
   assert.match((await h(new Request(target))).headers.get('Location'),/connected$/);
   assert.match((await h(new Request(target))).headers.get('Location'),/invalid$/);
   assert.deepEqual(await (await h(post('check'))).json(),{status:'verified'});
   assert.deepEqual(await (await h(post('remove'))).json(),{status:'removed'});
   assert.deepEqual(await (await h(post('status'))).json(),{status:'not_connected'});
 }finally{spy.mock.restore();}
});
