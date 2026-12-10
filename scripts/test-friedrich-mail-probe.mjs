import test from 'node:test';
import assert from 'node:assert/strict';
import {createFriedrichProbe} from '../supabase/functions/friedrich-mail-probe/probe.mjs';

const target='friedrich-demo@fixture.resend.app',probeSubject='Friedrich-Test-AbCdEf987654';
const base={type:'email.received',data:{to:[target],subject:probeSubject,email_id:'fixture-message',text:'not stored'}};
const verify=(body,headers)=>{
 assert.equal(headers['svix-signature'],'fixture-ok');
 return JSON.parse(body);
};
const handler=createFriedrichProbe({target,probeSubject,verify});
const call=(event=base,headers={'svix-id':'fixture-id','svix-timestamp':'1','svix-signature':'fixture-ok'})=>
 new Request('https://fixture.invalid',{method:'POST',headers,body:JSON.stringify(event)});
test('signed test envelope acknowledges only the expected synthetic probe',async()=>{
 const r=await handler(call());assert.equal(r.status,200);
 assert.deepEqual(await r.json(),{outcome:'probe_received'});
});
test('unsigned, invalid signature and missing configuration are closed',async()=>{
 assert.equal((await handler(call(base,{}))).status,401);
 assert.equal((await handler(call(base,{'svix-id':'id','svix-timestamp':'1','svix-signature':'bad'}))).status,401);
 assert.equal((await createFriedrichProbe({target,probeSubject})(call())).status,503);
 assert.equal((await createFriedrichProbe({target:'office@mail.judithwalli.at',probeSubject,verify})(call())).status,503);
});
test('other addresses, regular mails and unrelated events are ignored',async()=>{
 for(const event of [
   {...base,data:{...base.data,to:['office@mail.judithwalli.at']}},
   {...base,data:{...base.data,to:[target,'other@fixture.resend.app']}},
   {...base,data:{...base.data,subject:'Bestellung'}},
   {...base,type:'email.sent'},
 ])assert.deepEqual(await (await handler(call(event))).json(),{outcome:'ignored'});
});
test('oversized payload is refused before verification',async()=>{
 const r=await handler(call({...base,data:{...base.data,text:'x'.repeat(65*1024)}}));assert.equal(r.status,413);
});
