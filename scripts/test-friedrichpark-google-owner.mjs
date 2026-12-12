import assert from 'node:assert/strict';
import {handler} from '../supabase/functions/google-business-profile-oauth/index.ts';
import {seal} from '../supabase/functions/google-business-profile-oauth/core.mjs';
import {PARK_DRAFT} from '../supabase/functions/google-business-profile-oauth/park.mjs';
const seed='not-a-real-fixture-client-secret';
const enc=await seal(seed,'not-a-real-refresh-token','test-owner');
const request=(o,origin='https://markusruess.github.io',authenticated=true)=>new Request('https://fixture.invalid',{method:'POST',headers:{origin,...authenticated?{authorization:'Bearer '+'a'.repeat(48)}:{}},body:JSON.stringify(o)});
const app=handler({url:'https://fixture.invalid',anon:'not-a-real-anon-key',service:'not-a-real-service-key',clientId:'fixture.apps.googleusercontent.com',clientSecret:seed,allowPostsWrite:true});
let calls=[], already=false;
globalThis.fetch=async (url,opt)=>{
 const u=new URL(url); calls.push([u.pathname,opt?.method??'GET']);
 assert.notEqual(opt?.method,'PATCH');
 if(u.pathname==='/auth/v1/user')return Response.json({id:'test-owner'});
 if(u.pathname==='/rest/v1/business_members')return Response.json([{role:'owner'}]);
 if(u.pathname==='/rest/v1/rpc/friedrich_google_connection'){assert.equal(JSON.parse(opt.body).p_action,'read');return Response.json(enc);}
 if(u.pathname.endsWith("/friedrichpark_claim_today"))return Response.json(true);
 if(u.pathname.endsWith('/friedrich_google_post_claim')){if(already)return Response.json('duplicate');already=true;return Response.json('claimed');}
 if(u.pathname.endsWith('/friedrich_google_post_result')){assert.equal(JSON.parse(opt.body).p_state,'accepted');return Response.json(true);}
 if(u.hostname==='oauth2.googleapis.com')return Response.json({access_token:'fixture-access'});
 if(u.pathname==='/v1/locations/265936116531881661')return Response.json({name:'locations/265936116531881661',title:'Friedrichpark',storefrontAddress:{postalCode:'2522',locality:'Oberwaltersdorf',addressLines:['Werkstraße 3']}});
 if(u.pathname==='/v1/accounts')return Response.json({accounts:[{name:'accounts/42'}]});
 if(u.pathname==='/v1/accounts/42/locations')return Response.json({locations:[{name:'locations/265936116531881661'}]});
 if(u.pathname==='/v4/accounts/42/locations/265936116531881661/localPosts'){if(opt.method==='POST'){assert.deepEqual(JSON.parse(opt.body),PARK_DRAFT);return Response.json({name:u.pathname.slice(4)+'/33',summary:PARK_DRAFT.summary,state:'PROCESSING'});}assert.equal(opt.method,undefined);return Response.json({localPosts:[]});}
 assert.fail(u.href);
};
assert.equal((await app(request({action:'check_park'},'https://unknown.invalid'))).status,403);
assert.equal((await app(request({action:'check_park'},undefined,false))).status,403);
assert.equal(calls.length,0);
const {confirmation,draft,...safe}=await (await app(request({action:'check_park',location:'9'}))).json();
assert.deepEqual(safe,{status:'park_posts_ok',count:0,today:false});
assert.deepEqual(draft,PARK_DRAFT);
assert.equal(calls.length,8);
assert.equal((await app(request({action:'publish_park',confirmation},undefined,false))).status,403);
assert.deepEqual(await (await app(request({action:'publish_park',confirmation:'wrong'}))).json(),{status:'invalid_post'});
assert.deepEqual(await (await app(request({action:'publish_park',confirmation,post:{summary:'override'}}))).json(),{status:'park_post_accepted',state:'PROCESSING'});
assert.deepEqual(await (await app(request({action:'publish_park',confirmation}))).json(),{status:'park_duplicate_post'});
assert.equal(calls.filter(([p,m])=>p.endsWith('/localPosts')&&m==='POST').length,1);
