import test from 'node:test';
import assert from 'node:assert/strict';
import {PARK,PARK_DRAFT,submitParkDraft} from '../supabase/functions/google-business-profile-oauth/park.mjs';
const a='accounts/42',parent=a+'/'+PARK+'/localPosts';
const now=new Date('2026-12-13T00:15:00+01:00');
const harness=({posts=[], nextPageToken, timeout=false,alreadyClaimed=false,mismatched=false}={})=>{
 let n=0,writes=0,claims=0;
 const completed=[];
 return {stats:()=>({reads:n,writes,claims,completed}),io:{
  now,confirmation:'confirmed',expectedConfirmation:'confirmed',
  get:async url=>{
   n++;const u=new URL(url);
   if(u.pathname==='/v1/'+PARK)return {ok:true,data:{name:PARK,title:'Friedrichpark',storefrontAddress:{postalCode:'2522',locality:'Oberwaltersdorf',addressLines:['Werkstraße 3']}}};
   if(u.pathname==='/v1/accounts')return {ok:true,data:{accounts:[{name:a}]}};
   if(u.pathname==='/v1/'+a+'/locations')return {ok:true,data:{locations:[{name:PARK}]}};
   assert.equal(u.pathname,'/v4/'+parent);
   return {ok:true,data:{localPosts:posts,nextPageToken}};
  },
  claim:async()=>{claims++;return !alreadyClaimed;},
  write:async(url,body)=>{
   writes++;
   assert.equal(url,'https://mybusiness.googleapis.com/v4/'+parent);
   assert.equal(body.callToAction.url,'https://friedrichpark.at/#kontakt');
   assert.equal(body.summary,PARK_DRAFT.summary);
   if(timeout)throw Error('fixture transport');
   return {ok:true,data:{name:mismatched?'accounts/42/locations/999/localPosts/1':parent+'/1',summary:body.summary,state:'PROCESSING'}};
  },
  finish:async s=>completed.push(s)
 }};
};
test('submits one fixed post only after confirmation and scope verification',async()=>{
 const x=harness();assert.deepEqual(await submitParkDraft(x.io),{status:'park_post_accepted',state:'PROCESSING'});
 assert.deepEqual(x.stats(),{reads:4,writes:1,claims:1,completed:['accepted']});
 const y=harness();assert.equal((await submitParkDraft({...y.io,confirmation:'wrong'})).status,'invalid_post');
 assert.equal(y.stats().reads,0);assert.equal(y.stats().writes,0);
});
test('existing post in Vienna, existing text, truncated history or claim prevents retry',async()=>{
 for(const [spec,status] of [
  [{posts:[{name:parent+'/2',createTime:'2026-12-12T23:10:00Z'}]},'park_duplicate_post'],
  [{posts:[{name:parent+'/4',summary:PARK_DRAFT.summary,createTime:'2026-12-12T15:00:00Z'}]},'park_duplicate_post'],
  [{posts:[{name:parent+'/3',createTime:'2026-12-10T12:00:00Z',scheduledTime:'2026-12-12T23:10:00Z'}]},'park_duplicate_post'],
  [{nextPageToken:'unknown'},'park_duplicate_check_unavailable'],
  [{posts:[{name:parent+'/9'}]},'park_duplicate_check_unavailable'],
  [{alreadyClaimed:true},'park_duplicate_post']
 ]){
  const x=harness(spec);
  assert.equal((await submitParkDraft(x.io)).status,status);
  assert.equal(x.stats().writes,0);
 }
});
test('uncertain response is not a second attempt',async()=>{
 for(const spec of [{timeout:true},{mismatched:true}]){
  const x=harness(spec);assert.equal((await submitParkDraft(x.io)).status,'park_write_uncertain');
  assert.equal(x.stats().writes,1);assert.deepEqual(x.stats().completed,['uncertain']);
 }
});
