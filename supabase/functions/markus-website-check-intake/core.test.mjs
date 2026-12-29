import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createHandler,validate,CONSENT_VERSION} from './core.mjs';
const origin='https://markusruess.at';
const valid={company:'Probe GmbH',website:'https://www.example.org/kontakt?secret=x#private',email:'OFFICE@example.org',consent:true,consent_version:CONSENT_VERSION,honeypot:''};
const post=(data,extra={})=>new Request('https://api.example.org/markus-website-check-intake',{method:'POST',headers:{Origin:origin,'Content-Type':'application/json',...extra},body:JSON.stringify(data)});
test('normalize only public root URL, business email, and explicit contact consent',()=>{
 assert.deepEqual(validate(valid),{company:'Probe GmbH',website:'https://www.example.org/',domain:'example.org',email:'office@example.org',consent_version:CONSENT_VERSION});
 for(const value of ['file:///tmp/test','javascript:alert(1)','http://localhost','https://127.0.0.1','https://[::1]','https://10.2.3.4','https://0x7f000001','https://user:pass@example.org','https://a.internal','https://a..example.org','https://a.example.org:8080'])assert.equal(validate({...valid,website:value}),null,value);
 for(const value of ['', 'a@localhost','a@b.c@d.org','a..b@example.org','x@example.org\nBcc:spam@example.org'])assert.equal(validate({...valid,email:value}),null,value);
 assert.equal(validate({...valid,consent:false}),null);assert.equal(validate({...valid,consent_version:'marketing'}),null);
 assert.equal(validate({...valid,business_id:'other-tenant'}),null);
 assert.equal(validate({...valid,owner_user_id:'other-owner'}),null);
 assert.equal(validate({...valid,company:'x'.repeat(151)}),null);
});
test('only approved origin and POST JSON; strict response no lead ID or contact data',async()=>{
 let calls=0;
 const handle=createHandler(async(v)=>{calls++;assert.equal(v.email,'office@example.org');return 'accepted'});
 const pre=await handle(new Request('https://api.example.org',{method:'OPTIONS',headers:{Origin:origin}}));
 assert.equal(pre.status,204);assert.equal(pre.headers.get('access-control-allow-origin'),origin);
 const no=await handle(post(valid,{Origin:'https://not-our-site.example.org'}));assert.equal(no.status,403);assert.equal(no.headers.get('access-control-allow-origin'),null);
 const get=await handle(new Request('https://api.example.org',{headers:{Origin:origin}}));assert.equal(get.status,405);
 const form=await handle(post(valid,{'Content-Type':'text/plain'}));assert.equal(form.status,415);
 const out=await handle(post(valid));assert.equal(out.status,202);assert.deepEqual(await out.json(),{status:'accepted'});assert.equal(calls,1);
});
test('invalid inputs, oversized body and honeypot perform no insert',async()=>{
 let calls=0;const handle=createHandler(async()=>{calls++;return 'accepted'});
 assert.equal((await handle(post({...valid,consent:false}))).status,400);
 assert.equal((await handle(post({...valid,company:'x'.repeat(5000)}))).status,400);
 assert.equal((await handle(post({...valid,honeypot:'Bot'}))).status,202);
 assert.equal(calls,0);
});
test('duplicate responses, rate limit and service errors are safe',async()=>{
 let seen=false,calls=0;
 const h=createHandler(async()=>{calls++;if(seen)return 'accepted';seen=true;return 'accepted'});
 const a=await h(post(valid)),b=await h(post(valid));assert.equal(a.status,202);assert.equal(b.status,202);assert.deepEqual(await a.json(),await b.json());assert.equal(calls,2);
 const blocked=await createHandler(async()=> 'unavailable')(post(valid));assert.equal(blocked.status,429);assert.deepEqual(await blocked.json(),{status:'unavailable'});
 const failure=await createHandler(async()=>{throw new Error('confidential token')})(post(valid));assert.equal(failure.status,503);assert.deepEqual(await failure.json(),{status:'unavailable'});
});
