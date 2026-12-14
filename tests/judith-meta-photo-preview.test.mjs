import test from 'node:test';
import assert from 'node:assert/strict';
import {approvedPhoto,fetchPhoto} from '../supabase/functions/judith-meta/preview-photo.mjs';
import {handler} from '../supabase/functions/judith-meta/index.ts';
const img='https://judithwalli.at/wp-content/uploads/2026/12/cake.jpg';
const jpg=new Uint8Array([255,216,255,1,2,3,255,217]);
test('photo origin is pinned and disallows redirects and unusual paths',()=>{
 assert.equal(approvedPhoto(img),img);
 for(const bad of ['https://judithwalli.at.evil.example/a.jpg','https://judithwalli.at:81/wp-content/uploads/2026/12/a.jpg',img+'?x=1',img.replace('cake','a%2fb')])assert.throws(()=>approvedPhoto(bad));
});
test('photo is served only for bounded JPEG bytes and hash matches fixture',async()=>{
 const good=await fetchPhoto(img,async(u,o)=>{assert.equal(o.redirect,'error');return new Response(jpg,{headers:{'Content-Type':'image/jpeg'}})});
 assert.deepEqual(good.bytes,jpg);assert.match(good.sha256,/^[a-f0-9]{64}$/);
 await assert.rejects(fetchPhoto(img,async()=>new Response('not image',{headers:{'Content-Type':'image/jpeg'}})));
 await assert.rejects(fetchPhoto(img,async()=>new Response(jpg,{headers:{'Content-Type':'image/jpeg','Content-Length':'9000000'}})));
});
test('preview endpoint reaches neither image nor provider for anonymous client',async()=>{
 const run=handler({},()=>{throw Error('network not allowed')});
 const r=await run(new Request('https://edge.example/?action=preview-photo&image='+encodeURIComponent(img),{method:'POST',headers:{Origin:'https://markusruess.github.io'}}));
 assert.equal(r.status,403);
});
test('authenticated Judith owner gets photo, but no publishing action exists',async()=>{
 let imageChecks=0;
 const run=handler({url:'https://db.example'},async endpoint=>{
  if(endpoint.includes('/auth/v1/user'))return Response.json({id:'verified-owner'});
  if(endpoint.includes('/business_members?'))return Response.json([{role:'owner'}]);
  assert.equal(endpoint,img);imageChecks++;return new Response(jpg,{headers:{'Content-Type':'image/jpeg'}});
 });
 const make=path=>new Request('https://edge.example/?'+path,{method:'POST',headers:{Origin:'https://markusruess.github.io',Authorization:'Bearer '+ 'x'.repeat(35)}});
 const r=await run(make('action=preview-photo&image='+encodeURIComponent(img)));
 assert.equal(r.status,200);assert.equal(r.headers.get('Content-Type'),'image/jpeg');assert.equal(imageChecks,1);
 assert.notEqual((await run(make('action=publish'))).status,200);assert.equal(imageChecks,1);
});
