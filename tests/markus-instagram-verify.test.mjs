import test from 'node:test';
import assert from 'node:assert/strict';
import {config,loginUrl,oauthHash,freshState,matchesIdentity,verifyIdentity,seal,unseal} from '../supabase/functions/markus-instagram-verify/core.mjs';
const values={MARKUS_INSTAGRAM_OWNER_UUID:'aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee',MARKUS_INSTAGRAM_USER_ID:'123456789',MARKUS_INSTAGRAM_APP_ID:'123456789',MARKUS_INSTAGRAM_APP_SECRET:'test-placeholder',MARKUS_INSTAGRAM_TOKEN_KEY:btoa('x'.repeat(32))};
const cfg=config({get:k=>values[k]});
test('anonymous environment stays off',()=>assert.equal(config({get:()=>undefined}),null));
test('exact username and ID required',()=>{assert(matchesIdentity({id:cfg.account,username:'mrschwanberg'},cfg));assert(!matchesIdentity({id:cfg.account,username:'judithunddietorten'},cfg));assert(!matchesIdentity({id:'987654321',username:'mrschwanberg'},cfg));});
test('login requests only read scope',()=>{const u=new URL(loginUrl(cfg,freshState()));assert.equal(u.origin,'https://www.instagram.com');assert.equal(u.searchParams.get('scope'),'instagram_business_basic');});
test('state format and independent hashes',async()=>{const s=freshState();assert.match(await oauthHash(s),/^[a-f0-9]{64}$/);assert.notEqual(s,await oauthHash(s));assert.equal(await oauthHash('wrong'),null);});
test('encrypted access token bound to owner and account',async()=>{const cred={token:'a'.repeat(25),expiresAt:2000,issuedAt:1000,publishScope:false};const box=await seal(cfg,cred);assert.deepEqual(await unseal(cfg,box),cred);await assert.rejects(unseal({...cfg,account:'11111111'},box));});
test('read-only provider request rejects a mismatched account',async()=>{await assert.rejects(verifyIdentity(cfg,'a'.repeat(25),async (url,opts)=>{
 assert.match(url,/^https:\/\/graph\.instagram\.com\//);assert.equal(opts.method,undefined);
 return Response.json({id:cfg.account,username:'another'});
}),/instagram_wrong_account/);});
import {handler} from '../supabase/functions/markus-instagram-verify/index.ts';
test('foreign origin and malformed callback do not reach network',async()=>{
 const run=handler({get:()=>undefined},()=>{throw Error('network must not be used');});
 assert.equal((await run(new Request('https://example.com',{method:'POST',headers:{origin:'https://other.example'}}))).status,403);
 assert.match((await run(new Request('https://example.com/?state=wrong&code=malformed'))).headers.get('location'),/status=invalid$/);
});

test('owner entrypoint verifies exact provider account and exposes expiry but never token',async()=>{
 const token='x'.repeat(40),expiresAt=Date.now()+86_400_000;
 const sealed=await seal(cfg,{token,issuedAt:Date.now(),expiresAt,publishScope:false});
 const env={get:k=>({...values,SUPABASE_URL:'https://test-db.invalid',SUPABASE_SERVICE_ROLE_KEY:'test-admin',SUPABASE_ANON_KEY:'test-anon'})[k]};
 const calls=[];
 const run=handler(env,async(url,opt)=>{
   const u=new URL(url); calls.push([u.hostname,u.pathname,opt.method??'GET']);
   if(u.hostname==='test-db.invalid'&&u.pathname==='/auth/v1/user')return Response.json({id:cfg.business});
   if(u.hostname==='test-db.invalid'&&u.pathname==='/rest/v1/rpc/markus_ig_verify_connection'){
    assert.equal(JSON.parse(opt.body).p_action,'read');return Response.json(sealed);
   }
   assert.equal(u.hostname,'graph.instagram.com');assert.match(u.pathname,/\/me$/);
   assert.equal(opt.method,undefined);return Response.json({id:cfg.account,username:'mrschwanberg'});
 });
 const req=action=>new Request('https://edge.invalid/?action='+action,{method:'POST',
  headers:{origin:'https://markusruess.github.io',authorization:'Bearer '+'a'.repeat(35)}});
 const checked=await run(req('check'));
 assert.equal(checked.status,200);assert.deepEqual(await checked.json(),{status:'verified',expiresAt:new Date(expiresAt).toISOString()});
 assert.equal((await run(req('publish'))).status,400);
 assert.equal(calls.filter(([host])=>host==='graph.instagram.com').length,1);
});
