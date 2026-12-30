import assert from 'node:assert/strict';
import test from 'node:test';
import {friedrichHealth,HEALTH_URL} from '../supabase/functions/google-business-profile-oauth/health.mjs';
import {TARGET} from '../supabase/functions/google-business-profile-oauth/core.mjs';
import {connectionResponse,probeGoogleConnection,connectionControls} from '../google-unternehmensprofil/connection-health.mjs';
const ok=status=>({ok:true,data:{status}});
test('fixed health reads only the known Friedrich resource, confirms exact resource and strips provider data',async()=>{
 const calls=[];const live=await friedrichHealth(async endpoint=>{calls.push(endpoint);return {ok:true,status:200,data:{name:TARGET,title:'Das Friedrich',access_token:'synthetic-secret'}};});
 assert.deepEqual(live,{status:'verified'});assert.deepEqual(calls,[HEALTH_URL]);
 assert.equal(new URL(HEALTH_URL).pathname,'/v1/'+TARGET);
 assert.equal(new URL(HEALTH_URL).searchParams.get('readMask'),'name,title');
});
test('wrong or missing resource never succeeds',async()=>{
 for(const data of [{name:'locations/265936116531881661',title:'Friedrichpark'}, {name:'locations/5567936124063388049',title:'Judith'}, {name:'locations/419268382396318752',title:'Markus'},{}])
 assert.notEqual((await friedrichHealth(async()=>({ok:true,status:200,data}))).status,'verified');
 assert.deepEqual(await friedrichHealth(async()=>({ok:true,status:200,data:{name:TARGET}})),{status:'temporary'});
});
for(const [http,status] of [[401,'reauthorize'],[403,'permission'],[404,'missing'],[429,'limit'],[503,'temporary']])test('health handles '+http,async()=>{
 assert.deepEqual(await friedrichHealth(async()=>({ok:false,status:http,data:{error:{message:'do not expose'}}})),{status});
});
test('network failure is not a revoked grant or live green',async()=>{
 assert.deepEqual(await friedrichHealth(async()=>{throw new Error('test');}),{status:'temporary'});
});
test('initial browser flow automatically refresh-verifies when stored; no publishing action',async()=>{
 const calls=[];const r=await probeGoogleConnection(async a=>{calls.push(a);return ok(a==='status'?'stored':'verified');});
 assert.deepEqual(r,{status:'verified',stored:true});assert.deepEqual(calls,['status','check']);
 assert.equal(connectionControls(r).friedrichPosts,true);assert.equal(connectionControls(r).parkCheck,true);
});
test('stored but refused or expired does not show writing controls',async()=>{
 for(const status of ['reauthorize','permission','limit','temporary','missing']){
 const r=await probeGoogleConnection(async a=>ok(a==='status'?'stored':status));
 assert.equal(r.status,status);assert.equal(connectionControls(r).friedrichPosts,false);
 }
});
test('signed out, not connected or credentials missing does not fetch again',async()=>{
 for(const status of ['owner','not_connected','credentials']){
 const calls=[];const r=await probeGoogleConnection(async a=>{calls.push(a);return ok(status);});
 assert.deepEqual(r,{status,stored:false});assert.deepEqual(calls,['status']);
 assert.equal(connectionControls(r).friedrichPosts,false);assert.equal(connectionControls(r).parkCheck,false);
 }
});
test('forged status and HTTP failure do not make a positive verification',()=>{
 assert.equal(connectionResponse('status',ok('verified')),'temporary');
 assert.equal(connectionResponse('check',ok('stored')),'temporary');
 assert.equal(connectionResponse('check',{ok:false,data:{status:'verified'}}),'temporary');
 assert.equal(connectionResponse('status',{ok:false,data:{status:'stored'}}),'temporary');
});
test('failed direct probe retains independent Park check only where appropriate',async()=>{
 const r=await probeGoogleConnection(async a=>a==='status'?ok('stored'):Promise.reject(new Error('offline')));
 assert.deepEqual(r,{status:'temporary',stored:true});assert.equal(connectionControls(r).parkCheck,true);
 assert.equal(connectionControls({status:'reauthorize',stored:true}).parkCheck,false);
});

import {readFile} from 'node:fs/promises';
// Smoke the actual setup.mjs entry point with a synthetic owner login and a
// stubbed provider (no secrets, no network, no write). Use the exact deployed
// script, not a second hand-written version of the UI logic.
async function entry({signedIn,answers,query=''}){
 const elements=new Map(),calls=[];
 const saved={document:globalThis.document,location:globalThis.location,history:globalThis.history,fetch:globalThis.fetch,db:globalThis.__googleHealthFakeDb};
 globalThis.document={getElementById(id){
   if(!elements.has(id))elements.set(id,{textContent:'',value:'',hidden:true,disabled:true,replaceChildren(){},focus(){}});
   return elements.get(id);
 }};
 globalThis.location={search:query,pathname:'/gastropilot-app/google-unternehmensprofil/',assign(){throw new Error('Unexpected redirect');}};
 globalThis.history={replaceState(){}};
 globalThis.__googleHealthFakeDb={auth:{async getSession(){return {data:{session:signedIn?{access_token:'synthetic-fixture'}:null}};}}};
 globalThis.fetch=async(url,request)=>{
   assert.equal(url,'https://sjnwfwcpgwsavygewwzb.supabase.co/functions/v1/google-business-profile-oauth');
   const {action}=JSON.parse(request.body);calls.push(action);
   assert.ok(['status','check'].includes(action),'Unexpected write or OAuth action');
   const reply=answers[action];
   return {ok:reply.ok,json:async()=>reply.data};
 };
 try{
   const source=await readFile(new URL('../google-unternehmensprofil/setup.mjs',import.meta.url),'utf8');
   const moduleUrl=new URL('../google-unternehmensprofil/connection-health.mjs',import.meta.url).href;
   const fakeDb='data:text/javascript,'+encodeURIComponent('export const createClient=()=>globalThis.__googleHealthFakeDb;');
   const code=source.replace("'https://esm.sh/@supabase/supabase-js@2.57.0'",JSON.stringify(fakeDb))
     .replace("'./connection-health.mjs?v=20261230-offline-health'",JSON.stringify(moduleUrl));
   await import('data:text/javascript,'+encodeURIComponent(code+'\n// smoke nonce '+(entry.nonce=(entry.nonce??0)+1)));
   // UI go() contains a finite asynchronous probe; drain its microtasks.
   await new Promise(setImmediate);
   return {elements,calls};
 }finally{
   globalThis.document=saved.document;globalThis.location=saved.location;globalThis.history=saved.history;
   globalThis.fetch=saved.fetch;globalThis.__googleHealthFakeDb=saved.db;
 }
}
test('real Google page automatically verifies stored grant; only then enables Friedrich posts',async()=>{
 const {elements,calls}=await entry({signedIn:true,answers:{status:ok('stored'),check:ok('verified')}});
 assert.deepEqual(calls,['status','check']);assert.equal(elements.get('google-posts').hidden,false);
 assert.equal(elements.get('park-connection').hidden,false);assert.equal(elements.get('start').disabled,true);
 assert.match(elements.get('status').textContent,/live geprüft/);
});
test('real page keeps the post section hidden if Google permission is denied',async()=>{
 const {elements,calls}=await entry({signedIn:true,answers:{status:ok('stored'),check:{ok:false,data:{status:'permission'}}}});
 assert.deepEqual(calls,['status','check']);assert.equal(elements.get('google-posts').hidden,true);
 assert.equal(elements.get('status').textContent.includes('live geprüft'),false);
});
test('real page ignores a forged positive callback when Pilot owner is signed out',async()=>{
 const {elements,calls}=await entry({signedIn:false,answers:{},query:'?status=connected'});
 assert.deepEqual(calls,[]);assert.equal(elements.get('google-posts').hidden,true);
 assert.equal(elements.get('park-connection').hidden,true);assert.match(elements.get('status').textContent,/Inhaber/);
});
