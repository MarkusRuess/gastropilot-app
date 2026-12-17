import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createOAuthReader} from '../integrations/x/oauth-reader.mjs';

const opts={enabled:true,clientId:'client_test',clientSecret:'secret_test',expectedHandle:'JudithWalli',callbackUrl:'https://example.test/x/callback'};
const now=123456;
const t={scope:'tweet.read users.read offline.access',access_token:'access_test',refresh_token:'refresh_test',token_type:'bearer',expires_in:7200};
const json=(body,status=200)=>Response.json(body,{status});
const active=(fetchImpl)=>createOAuthReader({...opts,fetchImpl});
function params(x, reserveRead=async()=>true){
  const init=x.begin(now);
  let read=false;
  return {state:init.serverOnly.state,code:'example-code',now,reserveRead,
    consumeState:async()=>{if(read)return null;read=true;return init.serverOnly;}};
}
test('disabled by default; requires confidential app configuration and HTTPS',()=>{
  assert.equal(createOAuthReader({...opts,enabled:false}).begin().status,'disabled');
  assert.equal(createOAuthReader({...opts,callbackUrl:'http://example.test'}).begin().status,'disabled');
  assert.equal(createOAuthReader({...opts,clientSecret:undefined}).begin().status,'disabled');
});
test('authorization URL requests read-only access plus renewal, with S256 and fresh state',()=>{
  const x=active(()=>assert.fail());
  const a=x.begin(now), b=x.begin(now);
  const u=new URL(a.url);
  assert.equal(u.origin,'https://x.com');
  assert.equal(u.searchParams.get('scope'),'tweet.read users.read offline.access');
  assert.equal(u.searchParams.get('code_challenge'),createHash('sha256').update(a.serverOnly.verifier).digest('base64url'));
  assert.notEqual(a.serverOnly.state,b.serverOnly.state);
  assert.ok(!a.url.includes(opts.clientSecret) && !a.url.includes(a.serverOnly.verifier));
});
test('expired or mismatched state never contacts X',async()=>{
  const x=active(()=>assert.fail());
  const expired=params(x); expired.now+=300000;
  assert.equal((await x.complete(expired)).status,'invalid_callback');
  const invalid=params(x); invalid.state='z'.repeat(43);
  assert.equal((await x.complete(invalid)).status,'invalid_callback');
});
test('no usage-budget approval means no token exchange or account read',async()=>{
  const x=active(()=>assert.fail());
  for(const reserve of [async()=>false,async()=>{throw Error('private');}]){
    assert.deepEqual(await x.complete(params(x,reserve)),{status:'budget_not_available'});
  }
});
test('single-use callback verifies the expected handle and stable account ID',async()=>{
  const requests=[];
  const x=active((url,init)=>{
    requests.push(url);
    assert.equal(init.redirect,'error');
    if (url.endsWith('/token')) {
      assert.equal(init.method,'POST');
      assert.equal(new URLSearchParams(init.body).get('grant_type'),'authorization_code');
      return json(t);
    }
    assert.equal(init.method,'GET');
    assert.equal(init.headers.Authorization,'Bearer access_test');
    return json({data:{id:'345',username:'judithwalli'}});
  });
  const a={...params(x),expectedId:'345'};
  const r=await x.complete(a);
  assert.equal(r.status,'account_verified');
  assert.deepEqual(r.account,{id:'345',handle:'judithwalli'});
  assert.equal((await x.complete(a)).status,'invalid_callback');
  assert.deepEqual(requests,['https://api.x.com/2/oauth2/token','https://api.x.com/2/users/me']);
});
test('wrong handle or recycled handle with different account ID never returns tokens',async()=>{
  for (const data of [{id:'345',username:'Other'},{id:'346',username:'JudithWalli'}]){
    const x=active(url=>json(url.endsWith('/token')?t:{data}));
    assert.deepEqual(await x.complete({...params(x),expectedId:'345'}),{status:'wrong_account'});
  }
});
test('refresh returns the rotated token, or an actionable reauthorization state',async()=>{
  const x=active((url,init)=>{
    assert.equal(url,'https://api.x.com/2/oauth2/token');
    const f=new URLSearchParams(init.body);
    assert.equal(f.get('grant_type'),'refresh_token');
    return f.get('refresh_token')==='refresh_test' ? json({...t,refresh_token:'rotated_test'}) :
      json({error:'invalid_grant',error_description:'not returned to UI'},400);
  });
  assert.equal((await x.refresh('refresh_test')).serverOnly.refreshToken,'rotated_test');
  assert.deepEqual(await x.refresh('revoked_test'),{status:'reauthorization_required'});
});
test('unexpected write scope or missing refresh token fails closed',async()=>{
  for (const body of [{...t, scope:t.scope+' tweet.write'},{...t,refresh_token:undefined}]){
    const x=active(url=>{assert.ok(url.endsWith('/token'));return json(body);});
    assert.deepEqual(await x.complete(params(x)),{status:'token_unavailable'});
  }
});
