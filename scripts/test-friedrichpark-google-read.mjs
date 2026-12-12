import test from 'node:test';
import assert from 'node:assert/strict';
import {PARK,parkStatus} from '../supabase/functions/google-business-profile-oauth/park.mjs';
const a='accounts/42';
const good={name:PARK,title:'Friedrichpark',storefrontAddress:{postalCode:'2522',locality:'Oberwaltersdorf',addressLines:['Werkstraße 3']}};
const parent=a+'/'+PARK+'/localPosts';
const now=new Date('2026-12-13T00:15:00+01:00');
const serve=({loc=good,postsOk=true,latest='2026-12-12T23:10:00Z'}={})=>{
 const requested=[];
 return {requested,get:async url=>{
  const u=new URL(url);requested.push(u.href);
  if(u.pathname==='/v1/'+PARK)return {ok:true,data:loc};
  if(u.pathname==='/v1/accounts')return {ok:true,data:{accounts:[{name:'bad.example'},{name:a}]}};
  if(u.pathname==='/v1/'+a+'/locations')return {ok:true,data:{locations:[{name:'locations/9'},{name:PARK}]}};
  assert.equal(u.pathname,'/v4/'+parent);
  return {ok:postsOk,data:{localPosts:[
    {name:parent+'/1',createTime:latest,summary:'should never leave server'},
    {name:'accounts/42/locations/9/localPosts/99',createTime:latest}
  ]}};
 }};
};
test('Park is read by exact ID and same parent; outputs an aggregate only, with Vienna date',async()=>{
 const x=serve();assert.deepEqual(await parkStatus(x.get,now),{status:'park_posts_ok',count:1,today:true});
 assert.equal(x.requested.length,4);assert.match(x.requested[3],new RegExp(PARK+'/localPosts'));
 const old=serve({latest:'2026-12-12T22:15:00Z'});
 assert.deepEqual(await parkStatus(old.get,now),{status:'park_posts_ok',count:1,today:false});
});
test('wrong site, wrong address or Google denial are not a successful link',async()=>{
 for(const loc of [{...good,name:'locations/9'},{...good,title:'Das Friedrich'},{...good,storefrontAddress:{...good.storefrontAddress,addressLines:['Werkstraße 30']}},{...good,storefrontAddress:{...good.storefrontAddress,addressLines:['Werkstraße 3-99']}}]){
  const x=serve({loc});assert.deepEqual(await parkStatus(x.get),{status:'park_mismatch'});assert.equal(x.requested.length,1);
 }
 const x=serve({postsOk:false});assert.deepEqual(await parkStatus(x.get),{status:'park_posts_denied'});
});

test('accepts the official site street range and display title',async()=>{
 const x=serve({loc:{...good,title:'Friedrichpark Oberwaltersdorf',storefrontAddress:{...good.storefrontAddress,addressLines:['Werkstraße 3–5']}}});
 assert.equal((await parkStatus(x.get,now)).status,'park_posts_ok');
});
