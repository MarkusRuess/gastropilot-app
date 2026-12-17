import test from 'node:test';
import assert from 'node:assert/strict';
import {createOwnerOAuthHandler} from '../integrations/x/owner-oauth-handler.mjs';
const origin='https://markusruess.github.io', state='b'.repeat(43), id='123';
const request=(action,{from=origin,auth='owner',extra={}}={})=>new Request('https://edge.example.test',{
  method:'POST',headers:{Origin:from,Authorization:auth,'Content-Type':'application/json'},
  body:JSON.stringify({action,...extra})
});
function demo({canVerify=true, reserve=true, stored=true, result='account_verified'}={}){
  const calls=[];
  const h=createOwnerOAuthHandler({
    authenticateOwner:r=>r.headers.get('authorization')==='owner'?'user-1':null,
    budget:{canVerify:()=>canVerify,reserveOneVerification:()=>reserve},
    store:{getVerifiedAccountId:(owner)=>{assert.equal(owner,'user-1');return id;},
      saveState:(owner,data)=>{calls.push(['state',owner,data]);return true;},
      consumeState:(owner,s)=>{calls.push(['consume',owner,s]);return {state:s};},
      saveVerifiedAccount:(owner,account,credentials)=>{calls.push(['save',owner,account,credentials]);return stored;}},
    oauth:{begin:()=>({status:'authorize',url:'https://x.com/i/oauth2/authorize',serverOnly:{state,verifier:'secret-state'}}),
      complete:async p=>{assert.equal(p.expectedId,id);await p.consumeState(p.state);
        if(!await p.reserveRead())return {status:'budget_not_available'};
        return {status:result,account:{id,handle:'JudithWalli'},serverOnly:{refreshToken:'secret-refresh'}};}}
  });
  return {h,calls};
}
test('wrong site, non-owner and undeclared action cannot alter the account',async()=>{
  const {h,calls}=demo();
  assert.equal((await h(request('start',{from:'https://other.example'}))).status,403);
  assert.equal((await h(request('start',{auth:'staff'}))).status,403);
  assert.equal((await h(request('publish'))).status,400);
  assert.deepEqual(calls,[]);
});
test('start stores the verifier for the owner and keeps it out of the web response',async()=>{
  const {h,calls}=demo();
  const r=await h(request('start'));
  assert.equal(r.headers.get('cache-control'),'no-store');
  assert.deepEqual(await r.json(),{status:'authorize',url:'https://x.com/i/oauth2/authorize',state});
  assert.deepEqual(calls,[['state','user-1',{state,verifier:'secret-state'}]]);
});
test('if verification is not authorized by budget, do not start or save',async()=>{
  let t=demo({canVerify:false});
  assert.equal((await t.h(request('start'))).status,409);
  assert.deepEqual(t.calls,[]);
  t=demo({reserve:false});
  assert.equal((await t.h(request('complete',{extra:{state,code:'code'}}))).status,409);
  assert.deepEqual(t.calls,[['consume','user-1',state]]);
});
test('success depends on persistence; never send tokens to the browser',async()=>{
  let t=demo();
  let r=await t.h(request('complete',{extra:{state,code:'code'}}));
  assert.deepEqual(await r.json(),{status:'verified',handle:'JudithWalli'});
  assert.equal(t.calls[1][3].refreshToken,'secret-refresh');
  t=demo({stored:false});
  r=await t.h(request('complete',{extra:{state,code:'code'}}));
  assert.deepEqual(await r.json(),{status:'temporary'});
});
test('wrong X account and invalid receipt cannot replace verified account',async()=>{
  const {h,calls}=demo({result:'wrong_account'});
  assert.equal((await h(request('complete',{extra:{state:'wrong',code:'code'}}))).status,400);
  assert.deepEqual(await (await h(request('complete',{extra:{state,code:'code'}}))).json(),{status:'wrong_account'});
  assert.deepEqual(calls,[['consume','user-1',state]]);
});
