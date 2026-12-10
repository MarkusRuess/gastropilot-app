import test from 'node:test';
import assert from 'node:assert/strict';
import {ownerInboxHandler,prepareRecentUids,decodeSubject,decodeAddressHeaders} from '../supabase/functions/friedrich-owner-inbox/core.mjs';
const request=(origin='https://markusruess.github.io',auth='Bearer a.b.c')=>new Request('https://fixture.invalid',{method:'POST',headers:{origin,authorization:auth}});
test('subject decoding renders text without controls and caps recent mail UID range',()=>{
 assert.equal(decodeSubject('Subject: =?UTF-8?B?QnLDtnRjaGVu?=\r\n\r\n'),'Brötchen');
 assert.equal(decodeSubject('Subject: Teil 1\r\n Teil 2\r\n'),'Teil 1 Teil 2');
 assert.deepEqual(prepareRecentUids(['* SEARCH 0 1 43 90 98 99 100 4294967296','* SEARCH 98'],100),[99,98,90,43]);
 assert.deepEqual(prepareRecentUids(['* SEARCH 9'],1),[]);
});
test('reads one sender and distinct Reply-To without trusting display name',()=>{
 const raw='From: =?UTF-8?Q?J=C3=B6rg?= <orders@example.invalid>\r\nReply-To:\r\n contact@example.invalid\r\nSubject: Test\r\n\r\n';
 assert.deepEqual(decodeAddressHeaders(raw),{sender:{name:'Jörg',address:'orders@example.invalid'},replyTo:'contact@example.invalid'});
 assert.deepEqual(decodeAddressHeaders('From: A <sender@example.invalid>\r\nReply-To: SENDER@example.invalid'),{sender:{name:'A',address:'sender@example.invalid'},replyTo:null});
 for(const from of ['A <one@example.invalid>, B <two@example.invalid>', 'A <a@bad..invalid>', 'one@example.invalid\r\nFrom: two@example.invalid']){
   assert.deepEqual(decodeAddressHeaders('From: '+from),{sender:null,replyTo:null});
 }
 assert.deepEqual(decodeAddressHeaders('From: "Muster, Anna" <a+fred@example.invalid>'),
  {sender:{name:'Muster, Anna',address:'a+fred@example.invalid'},replyTo:null});
});
test('anonymous, unauthorized origin and wrong tenant are denied without reading IMAP',async()=>{
 let opened=0;
 const handler=ownerInboxHandler({projectUrl:'https://fixture.invalid',apiKey:'anon',
   fetcher:async url=>url.includes('/auth/v1/user')?Response.json({id:'10000000-0000-0000-0000-000000000001'}):Response.json([]),
   readInbox:async()=>{opened++;return{count:0,rows:[]};}});
 assert.equal((await handler(request('https://other.invalid'))).status,403);
 assert.equal((await handler(request('https://markusruess.github.io',''))).status,401);
 assert.equal((await handler(request())).status,403);assert.equal(opened,0);
});
test('Friedrich owner sees only the dedicated inbox, service errors do not leak credentials',async()=>{
 let reads=0;
 const handler=ownerInboxHandler({projectUrl:'https://fixture.invalid',apiKey:'anon',
  fetcher:async url=>{
   if(url.includes('/auth/v1/user'))return Response.json({id:'10000000-0000-0000-0000-000000000001'});
   assert.match(url,/business_id=eq.6a5484d1-daf6-4263-897d-24cdf536aa29/);
   assert.match(url,/role=eq.owner/);return Response.json([{role:'owner'}]);
  },readInbox:async()=>{if(++reads>1)throw Error('Test secret');return{count:1,rows:[{uid:1,subject:'Test'}]};}});
 let response=await handler(request());assert.equal(response.status,200);
 assert.equal((await response.json()).source,'pilot-eingang@dasfriedrich.at');
 response=await handler(request());assert.equal(response.status,503);assert.doesNotMatch(await response.text(),/secret/);
});
