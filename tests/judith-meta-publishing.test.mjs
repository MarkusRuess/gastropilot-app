import test from 'node:test';
import assert from 'node:assert/strict';
import {PAGE,IG,random} from '../supabase/functions/judith-meta/core.mjs';
import {makeJudithPublishing,photoAdapter} from '../supabase/functions/judith-meta/publishing-draft.mjs';
const a='12345678-4321-1234-1234-123456789012', b='87654321-4321-1234-1234-123456789012';
const d={mode:'instagram_photo',target:IG,image:'https://judithwalli.at/wp-content/uploads/2026/12/cake.jpg',sha256:'f'.repeat(64),caption:'Eine Hochzeitstorte.'};
const id='17841422345678900';
function fixture(overrides={}){
 const claims=new Map(), timer={value:1000000}, calls=[];
 const h=makeJudithPublishing({secret:random(),enabled:true,requireOwner:async t=>[a,b].includes(t)?t:null,
  clock:()=>timer.value,verifyAsset:async()=>true,
  claim:async ({digest})=>{if(claims.has(digest))return claims.get(digest);claims.set(digest,'unknown');return 'claimed';},
  record:async ({digest})=>{claims.set(digest,'already_claimed');return 'recorded';},
  provider:async x=>{calls.push(x);return id;},...overrides});
 return {h,calls,timer};
}
test('publishing off by default and non-owners cannot prepare or deliver',async()=>{
 const {h}=fixture({enabled:undefined});
 await assert.rejects(h.prepare('staff',d),/owner_required/);
 await assert.rejects(h.deliver(a,{...await h.prepare(a,d),approved:true}),/publishing_disabled/);
 await assert.rejects(fixture().h.deliver('staff',{}),/owner_required/);
});
test('confirmation binds owner, caption, image URL, digest, placement and expiry',async()=>{
 const {h,calls,timer}=fixture();const p=await h.prepare(a,d);
 await assert.rejects(h.deliver(a,p),/approval_required/);
 for(const changed of [{caption:'Anderer Text'},{image:d.image.replace('cake','changed')},{sha256:'a'.repeat(64)},{mode:'instagram_story',caption:''}]){
  await assert.rejects(h.deliver(a,{...p,approved:true,draft:{...d,...changed}}),/approval_required/);
 }
 await assert.rejects(h.deliver(b,{...p,approved:true}),/approval_required/);
 timer.value=p.expires;
 await assert.rejects(h.deliver(a,{...p,approved:true}),/approval_required/);
 assert.equal(calls.length,0);
});
test('refuses different accounts, external hosts, path tricks and story captions',async()=>{
 const {h}=fixture();
 for(const x of [{target:'999'},{image:d.image.replace('judithwalli.at','evil.example')},{image:d.image.replace('/wp-content','/x/wp-content')},{image:d.image+'?v=1'},{mode:'instagram_story'}])
  await assert.rejects(h.prepare(a,{...d,...x}));
});
test('asset change aborts before claim and provider',async()=>{
 const {h,calls}=fixture({verifyAsset:async()=>false,claim:async()=>{throw Error('not reached')}});
 await assert.rejects(h.deliver(a,{...await h.prepare(a,d),approved:true}),/asset_changed/);
 assert.equal(calls.length,0);
});
test('parallel approvals only call Meta once',async()=>{
 const {h,calls}=fixture();const p={...await h.prepare(a,d),approved:true};
 const outcomes=await Promise.all([h.deliver(a,p),h.deliver(a,p)]);
 assert.equal(calls.length,1);assert.equal(outcomes.filter(x=>x.status==='accepted').length,1);
 assert.equal((await h.deliver(a,p)).status,'already_claimed');
});
test('uncertain response is non-retryable, even on a new preview',async()=>{
 let calls=0; const {h}=fixture({provider:async()=>{calls++;throw Error('timeout')}});
 assert.equal((await h.deliver(a,{...await h.prepare(a,d),approved:true})).status,'unknown');
 assert.equal((await h.deliver(a,{...await h.prepare(a,d),approved:true})).status,'unknown');
 assert.equal(calls,1);
});
test('four candidate adapters use only fixed Page or Instagram paths and correct placement',async()=>{
 for(const mode of ['facebook_photo','facebook_story','instagram_photo','instagram_story']){
  const calls=[];const target=mode.startsWith('facebook')?PAGE:IG;
  const adapter=photoAdapter(async(path,args)=>{calls.push([path,args]);return {id,post_id:id,success:true};});
  const payload={...d,mode,target,caption:mode.endsWith('story')?'':d.caption};
  assert.equal(await adapter(payload),id);
  assert(calls.every(([path])=>path.startsWith(target+'/')));
  if(mode==='facebook_story'){assert.equal(calls[0][1].published,'false');assert.equal(calls[1][0],PAGE+'/photo_stories');}
  if(mode==='instagram_story'){assert.equal(calls[0][1].media_type,'STORIES');assert.equal(calls[1][0],IG+'/media_publish');}
 }
});
