import test from 'node:test';
import assert from 'node:assert/strict';
import {PARK,PARK_DRAFT} from '../supabase/functions/google-business-profile-oauth/park.mjs';
import {runParkJob} from '../supabase/functions/google-business-profile-oauth/park-worker.mjs';
const a='accounts/42',parent=a+'/'+PARK+'/localPosts';
const loc={name:PARK,title:'Friedrichpark',storefrontAddress:{postalCode:'2522',locality:'Oberwaltersdorf',addressLines:['Werkstraße 3']},profile:{description:'Bisher'}};
const post={name:parent+'/1',summary:'Alter Beitrag.',state:'LIVE',createTime:'2026-12-10T12:00:00Z',updateTime:'2026-12-10T12:00:00Z'};
function fixture({wrong=false,duplicate=false,missingDay=false,changed=false}={}){
 const calls=[];
 const io={allowWrite:true,now:new Date('2026-12-12T12:00Z'),
    claim:async hash=>{calls.push(['claim',hash]);return true;},claimDay:async()=>!missingDay,finish:async(h,s)=>calls.push(['finish',s]),
    get:async url=>{
      const u=new URL(url);
      if(u.pathname==='/v1/'+PARK)return {ok:true,data:wrong?{...loc,name:'locations/999'}:loc};
      if(u.pathname==='/v1/accounts')return {ok:true,data:{accounts:[{name:a}]}};
      if(u.pathname==='/v1/'+a+'/locations')return {ok:true,data:{locations:[{name:PARK}]}};
      if(u.pathname==='/v4/'+parent)return {ok:true,data:{localPosts:[duplicate?{...post,createTime:'2026-12-12T08:03:00Z'}:post]}};
      if(u.pathname==='/v4/'+parent+'/1')return {ok:true,data:changed?{...post,summary:'Später geändert'}:post};
      return assert.fail(u.href);
    },write:async(url,method,body)=>{
      calls.push([method,url,body]);
      return {ok:true,data:url.includes('profile.description')?{...loc,profile:body.profile}:
       {...post,summary:body.summary}};
    }};
 return {io,calls};
}
test('reads no other account, exposes only the assigned public profile and its posts',async()=>{
 const x=fixture();let r=await runParkJob({action:'posts'},x.io);
 assert.equal(r.posts[0].id,'1');assert.equal(r.today,false);assert.equal(r.parent,undefined);assert.equal(x.calls.length,0);
 r=await runParkJob({action:'profile'},x.io);assert.deepEqual(r,{status:'park_profile_ok',title:'Friedrichpark',description:'Bisher',website:''});
 const y=fixture({wrong:true});assert.equal((await runParkJob({action:'posts'},y.io)).status,'park_mismatch');
});
test('publishes with fixed URL and only once per day; fails closed when disabled',async()=>{
 const x=fixture();const s={action:'publish',payload:{summary:'Platz für Kartons.',ctaUrl:'https://example.invalid/'}};
 assert.equal((await runParkJob(s,x.io)).status,'park_post_accepted');
 assert.deepEqual(x.calls.find(q=>q[0]==='POST'),['POST','https://mybusiness.googleapis.com/v4/'+parent,{...PARK_DRAFT,summary:'Platz für Kartons.'}]);
 for(const y of [fixture({duplicate:true}),fixture({missingDay:true})]){
  assert.equal((await runParkJob(s,y.io)).status,'park_duplicate_post');assert.equal(y.calls.length,0);
 }
 assert.equal((await runParkJob(s,{...x.io,allowWrite:false})).status,'write_disabled');
});
test('preview binds fresh post and profile data; writes only exact fields',async()=>{
 const input={id:'1',summary:'Neuer Text.'};const x=fixture();
 const check=await runParkJob({action:'edit_preview',payload:input},x.io);
 assert.equal(check.status,'park_edit_preview');assert.equal(x.calls.length,0);
 const job={action:'edit',payload:{...input,confirmation:check.confirmation}};
 assert.equal((await runParkJob(job,fixture({changed:true}).io)).status,'stale_post');
 assert.equal((await runParkJob(job,x.io)).status,'park_edit_accepted');
 assert.deepEqual(x.calls.find(q=>q[0]==='PATCH'),['PATCH','https://mybusiness.googleapis.com/v4/'+parent+'/1?updateMask=summary',{summary:'Neuer Text.'}]);
 const y=fixture();
 const a=await runParkJob({action:'profile_preview',payload:input},y.io);
 assert.equal(a.current,'Bisher');
 assert.equal((await runParkJob({action:'profile_edit',payload:{...input,confirmation:a.confirmation}},y.io)).status,'park_profile_accepted');
 assert.deepEqual(y.calls.find(q=>q[0]==='PATCH'),['PATCH','https://mybusinessbusinessinformation.googleapis.com/v1/'+PARK+'?updateMask=profile.description',{name:PARK,profile:{description:'Neuer Text.'}}]);
});

test('uses only vetted original images and does not add a CTA to a greeting',async()=>{
 const x=fixture();const p={action:'publish',payload:{summary:'Guten Rutsch!',greeting:true,photoUrl:'https://friedrichpark.at/wp-content/uploads/self_storage_3.jpg'}};
 assert.equal((await runParkJob(p,x.io)).status,'park_post_accepted');
 assert.deepEqual(x.calls.find(q=>q[0]==='POST')[2],{languageCode:'de',summary:'Guten Rutsch!',topicType:'STANDARD',media:[{sourceUrl:'https://friedrichpark.at/wp-content/uploads/self_storage_3.jpg'}]});
 for(const photoUrl of ['https://else.invalid/image.jpg','https://friedrichpark.at/wp-content/uploads/other.jpg','https://friedrichpark.at/wp-content/uploads/self_storage_3.jpg?x=1']){
  const y=fixture();assert.equal((await runParkJob({...p,payload:{...p.payload,photoUrl}},y.io)).status,'invalid_post');assert.equal(y.calls.length,0);
 }
});
