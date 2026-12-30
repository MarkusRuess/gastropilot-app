import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {INITIAL,FRESH_MS,parseHealth,controls,transition,requestHealth} from '../youtube-judith/health.mjs';
const root='https://sjnwfwcpgwsavygewwzb.supabase.co/functions/v1/judith-youtube';

test('a stored token, forged callback or bad HTTP cannot imply verification',()=>{
 assert.deepEqual(parseHealth('check',false,{status:'verified',refresh_token:'never'}),{status:'temporary'});
 assert.deepEqual(parseHealth('status',true,{status:'verified'}),{status:'temporary'});
 assert.deepEqual(parseHealth('check',true,{status:'stored'}),{status:'temporary'});
 const s=transition(INITIAL,'status','stored',1000);
 assert.equal(controls(s,1000).upload,false);
 assert.equal(controls(s,1000).check,true);
});
test('fresh exact account confirmation expires; every failed attempt closes upload',()=>{
 const verified=transition(INITIAL,'check','verified',1000);
 assert.equal(controls(verified,1000).upload,true);
 assert.equal(controls(verified,1000+FRESH_MS).upload,false);
 assert.equal(controls(verified,999).upload,false);
 for(const status of ['reauthorize','wrong_channel','permission','temporary','owner','not_connected','credentials','unknown']){
  const s=transition(verified,'check',status,1001);
  assert.equal(controls(s,1001).upload,false,status);
 }
 assert.equal(controls(transition(verified,'check','reauthorize',1001),1001).start,true);
 assert.equal(controls(transition(verified,'check','temporary',1001),1001).start,false);
 assert.equal(controls(transition(verified,'check','reauthorize',1001),1001).remove,true);
});
test('only actual successful private upload or duplicate receipt resumes verified state',()=>{
 for(const status of ['uploaded_private','duplicate']){
  assert.deepEqual(parseHealth('upload',true,{status,videoId:'12345AbC_xY',access_token:'never'}),{status,videoId:'12345AbC_xY'});
  assert.equal(controls(transition(INITIAL,'upload',status,1000),1000).upload,true);
 }
 assert.deepEqual(parseHealth('upload',false,{status:'uploaded_private',videoId:'12345AbC_xY'}),{status:'unknown'});
 assert.deepEqual(parseHealth('upload',true,{status:'uploaded_private',videoId:'evil'}),{status:'unknown'});
});
function consent(){
 const u=new URL('https://accounts.google.com/o/oauth2/v2/auth');
 u.search=new URLSearchParams({client_id:'test.apps.googleusercontent.com',redirect_uri:root,response_type:'code',
 scope:'https://www.googleapis.com/auth/youtube.readonly https://www.googleapis.com/auth/youtube.upload',
 access_type:'offline',prompt:'consent select_account',include_granted_scopes:'false',state:'x'.repeat(43),code_challenge:'y'.repeat(43),code_challenge_method:'S256'}).toString();
 return u;
}
test('consent redirect is fixed to official Google, exact Judith callback, scopes and PKCE',()=>{
 const good=consent();
 assert.equal(parseHealth('start',true,{status:'redirect',url:good.href}).url,good.href);
 const wrong=consent();wrong.searchParams.set('redirect_uri','https://foreign.example');
 const broader=consent();broader.searchParams.append('scope','https://www.googleapis.com/auth/adwords');
 const noPkce=consent();noPkce.searchParams.delete('code_challenge');
 for(const url of ['https://accounts.google.com.example/o/oauth2/v2/auth',wrong.href,broader.href,noPkce.href,good.href+'#token']){
  assert.equal(parseHealth('start',true,{status:'redirect',url}).status,'temporary');
 }
 assert.equal(parseHealth('check',true,{status:'redirect',url:good.href}).status,'temporary');
});
test('health network path is fixed to owner-protected Judith route and no mutation',async()=>{
 const calls=[];
 const r=await requestHealth('check','owner-fixture',undefined,async(url,request)=>{
  calls.push({url,action:JSON.parse(request.body).action});
  assert.equal(request.headers.Authorization,'Bearer owner-fixture');
  assert.equal(request.redirect,'error');assert.equal(request.cache,'no-store');
  return {ok:true,json:async()=>({status:'verified',secret:'must not leak'})};
 });
 assert.deepEqual(r,{status:'verified'});
 assert.deepEqual(calls,[{url:root,action:'check'}]);
});
test('missing owner, invalid action, inappropriate body never call provider',async()=>{
 const mustNotFetch=()=>assert.fail('provider called');
 assert.deepEqual(await requestHealth('check','',undefined,mustNotFetch),{status:'owner'});
 assert.deepEqual(await requestHealth('publish','fixture',undefined,mustNotFetch),{status:'invalid'});
 assert.deepEqual(await requestHealth('upload','fixture',undefined,mustNotFetch),{status:'invalid'});
 assert.deepEqual(await requestHealth('check','fixture',{},mustNotFetch),{status:'invalid'});
});
test('network uncertainty never invents success or retries uploads',async()=>{
 let calls=0;
 const fail=()=>{calls++;throw Error('private details');};
 assert.deepEqual(await requestHealth('check','fixture',undefined,fail),{status:'temporary'});
 assert.deepEqual(await requestHealth('upload','fixture',new FormData(),fail),{status:'unknown'});
 assert.equal(calls,2);
});

// Exercise the actual browser entry module with a fake DOM/session and a fake
// network response (not a live provider call, and no new login).
const source=await readFile(new URL('../youtube-judith/setup.mjs',import.meta.url),'utf8');
const healthUrl=new URL('../youtube-judith/health.mjs',import.meta.url).href;
const fakeClient='data:text/javascript;base64,'+Buffer.from("export const createClient=()=>globalThis.__ytFixture.db").toString('base64');
const sourceLocal=source.replace('https://esm.sh/@supabase/supabase-js@2.57.0',fakeClient).replace('./health.mjs',healthUrl);
let nonce=0;
async function entry({status,ok=true,token='owner-fixture',search='?status=verified'}){
 const elements=Object.fromEntries(['upload','start','check','remove','submit','receipt','status'].map(id=>[id,{hidden:false,disabled:false,textContent:''}]));
 const calls=[],historyCalls=[];
 const original=Object.fromEntries(['document','location','history','fetch','__ytFixture'].map(k=>[k,Object.getOwnPropertyDescriptor(globalThis,k)]));
 try {
  globalThis.__ytFixture={db:{auth:{getSession:async()=>({data:{session:token?{access_token:token}:null}})}}};
  globalThis.document={getElementById:id=>elements[id],addEventListener:()=>{}};
  globalThis.location={search,pathname:'/gastropilot-app/youtube-judith/',assign:()=>assert.fail('unexpected authorization')};
  globalThis.history={replaceState:(...args)=>historyCalls.push(args)};
  globalThis.fetch=async(url,req)=>{calls.push({url,action:JSON.parse(req.body).action});return {ok,json:async()=>({status})};};
  const u='data:text/javascript;base64,'+Buffer.from(sourceLocal+'\n// test '+(++nonce)).toString('base64');
  await import(u);
  await new Promise(resolve=>setImmediate(resolve));
  return {elements,calls,historyCalls};
 } finally {
  for(const [k,d] of Object.entries(original)){if(d)Object.defineProperty(globalThis,k,d);else delete globalThis[k];}
 }
}
test('entry load checks provider and ignores forged query success',async()=>{
 const result=await entry({status:'not_connected'});
 assert.deepEqual(result.calls,[{url:root,action:'check'}]);
 assert.equal(result.historyCalls.length,1);
 assert.equal(result.elements.upload.hidden,true);
 assert.equal(result.elements.submit.disabled,true);
 assert.match(result.elements.status.textContent,/Kein Zugang gespeichert/);
 assert.equal(result.elements.start.disabled,false);
});
test('entry grants private upload only on fresh provider success',async()=>{
 const result=await entry({status:'verified',search:''});
 assert.equal(result.elements.upload.hidden,false);
 assert.equal(result.elements.submit.disabled,false);
 assert.match(result.elements.status.textContent,/Kanal bestätigt/);
 const bad=await entry({status:'verified',ok:false});
 assert.equal(bad.elements.upload.hidden,true);
 assert.equal(bad.elements.submit.disabled,true);
});
test('entry exposes clear reconnect on revoked access, no automatic consent',async()=>{
 const result=await entry({status:'reauthorize',ok:false});
 assert.equal(result.elements.upload.hidden,true);
 assert.equal(result.elements.start.disabled,false);
 assert.match(result.elements.status.textContent,/erneute Freigabe/);
 assert.equal(result.calls.length,1);
});
test('entry without owner session performs no network check and enables no upload',async()=>{
 const result=await entry({status:'verified',token:''});
 assert.equal(result.calls.length,0);
 assert.equal(result.elements.upload.hidden,true);
 assert.equal(result.elements.submit.disabled,true);
 assert.equal(result.elements.start.disabled,true);
 assert.match(result.elements.status.textContent,/Inhaber/);
});
