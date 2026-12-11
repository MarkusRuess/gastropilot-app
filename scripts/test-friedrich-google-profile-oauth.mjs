import {test,mock} from 'node:test';
import assert from 'node:assert/strict';
import {GOOG_SCOPE,TARGET,hash,random,locate,seal,unseal} from '../supabase/functions/google-business-profile-oauth/core.mjs';
import {LOCAL_POSTS,normalizePost,publicPost} from '../supabase/functions/google-business-profile-oauth/posts.mjs';
import {handler,productionGooglePostsEnabled} from '../supabase/functions/google-business-profile-oauth/index.ts';
const app='https://markusruess.github.io', url='https://project.stub.invalid', endpoint='https://function.stub.invalid';
const secret='local-fake-secret-123456789';
const factory=(allowPostsWrite=false)=>handler({url,anon:'fake-anon',service:'fake-service',clientId:'fixture.apps.googleusercontent.com',clientSecret:secret,allowPostsWrite});
const post=(action, origin=app, withToken=true,extra={})=>new Request(endpoint,{method:'POST',headers:{Origin:origin,...(withToken?{Authorization:'Bearer '+'a'.repeat(43)}:{}),'Content-Type':'application/json'},body:JSON.stringify({action,...extra})});
const j=(body,status=200)=>Response.json(body,{status});
test('refresh token is authenticated and bound to the owner',async()=>{
 const ciphertext=await seal(secret,'refresh-01','owner');
 assert.notEqual(ciphertext,await seal(secret,'refresh-01','owner'));
 assert.equal(await unseal(secret,ciphertext,'owner'),'refresh-01');
 await assert.rejects(unseal(secret,ciphertext,'not-owner'));
 await assert.rejects(unseal('wrong',ciphertext,'owner'));
});
test('no bearer or cross-origin calls never access provider or database',async()=>{
 const spy=mock.method(globalThis,'fetch',()=>{throw Error('must not fetch');});
 try{const h=factory();
   assert.equal((await h(post('start',app,false))).status,403);
   assert.equal((await h(post('start','https://other.invalid'))).status,403);
   const bad=await h(new Request(endpoint+'?state=no&code=fake'));assert.match(bad.headers.get('Location'),/invalid$/);
   assert.equal(spy.mock.callCount(),0);
 }finally{spy.mock.restore();}
});
test('location check requests only names and ignores other sites',async()=>{
 const hits=[];
 const get=async u=>{hits.push(u);return u.pathname==='/v1/accounts'?{accounts:[{name:'accounts/123'}]}:{locations:[{name:'locations/456'},{name:TARGET}]};};
 assert.equal(await locate(get),true);
 assert.equal(hits[1].searchParams.get('readMask'),'name');
 assert.equal(await locate(async u=>u.pathname==='/v1/accounts'?{accounts:[{name:'accounts/123'}]}:{locations:[{name:'locations/456'}]}),false);
});
test('owner authorization, one-time callback, read proof, encrypted refresh and recheck',async()=>{
 let role='owner',stateRow,stored,calls=[];
 const h=factory();
 const spy=mock.method(globalThis,'fetch',async(input,init)=>{
   const u=new URL(input);calls.push(u.host+u.pathname);
   if(u.pathname==='/auth/v1/user')return j({id:'owner-1'});
   if(u.pathname==='/rest/v1/business_members')return j(role==='owner'?[{role}]:[]);
   if(u.pathname.endsWith('state_start')){const a=JSON.parse(init.body);stateRow=a;return j(true);}
   if(u.pathname.endsWith('state_take')){const a=JSON.parse(init.body);if(!stateRow||stateRow.p_hash!==a.p_hash)return j([]);const out=[{owner_id:stateRow.p_owner,verifier:stateRow.p_verifier}];stateRow=null;return j(out);}
   if(u.host==='oauth2.googleapis.com'){
     assert.equal(init.body.get('client_secret'),secret);
     if(init.body.get('grant_type')==='authorization_code')assert.match(init.body.get('code_verifier'),/^[a-zA-Z0-9_-]{43}$/);
     else assert.equal(init.body.get('refresh_token'),'fixture-refresh');
     return j({access_token:'fixture-access',refresh_token:'fixture-refresh',scope:GOOG_SCOPE});
   }
   if(u.pathname==='/v1/accounts')return j({accounts:[{name:'accounts/345'}]});
   if(u.pathname==='/v1/accounts/345/locations')return j({locations:[{name:TARGET}]});
   if(u.pathname.endsWith('connection')){
     const a=JSON.parse(init.body);assert.equal(a.p_owner,'owner-1');
     if(a.p_action==='save'){
       assert.notEqual(a.p_sealed,'fixture-refresh');assert.match(a.p_state_hash,/^[A-Za-z0-9_-]{43}$/);stored=a.p_sealed;return j('saved');
     }
     if(a.p_action==='read')return j(stored);
     if(a.p_action==='remove'){stored=null;return j('removed');}
   }
   throw Error('unexpected path');
 });
 try{
   role='non-owner';assert.equal((await h(post('start'))).status,403);
   assert.ok(!calls.some(s=>s.includes('state_start')));
   role='owner';const start=await (await h(post('start'))).json();
   const u=new URL(start.url);assert.equal(u.origin,'https://accounts.google.com');
   assert.equal(u.searchParams.get('access_type'),'offline');assert.equal(u.searchParams.get('code_challenge_method'),'S256');
   assert.equal(u.searchParams.get('code_challenge'),await hash(stateRow.p_verifier));
   assert.equal(stateRow.p_hash,await hash(u.searchParams.get('state')));
   const target=endpoint+'?state='+u.searchParams.get('state')+'&code=example';
   assert.match((await h(new Request(target))).headers.get('Location'),/connected$/);
   assert.match((await h(new Request(target))).headers.get('Location'),/invalid$/);
   assert.deepEqual(await (await h(post('check'))).json(),{status:'verified'});
   assert.deepEqual(await (await h(post('remove'))).json(),{status:'removed'});
   assert.deepEqual(await (await h(post('status'))).json(),{status:'not_connected'});
 }finally{spy.mock.restore();}
});
test('posts allow only the confirmed local listing and approved first-party URLs',()=>{
 const summary='  Neue Brötchen im Friedrich!\nZweite Zeile. ';
 assert.equal(normalizePost({summary,actionType:'ORDER',ctaUrl:'https://dasfriedrich.at/friedrich-shop/'}).summary,summary.trim());
 for(const ctaUrl of ['https://dasfriedrich.at.evil.invalid/friedrich-shop/','https://dasfriedrich.at/friedrich-shop/?redirect=offsite','https://dasfriedrich.at/wp-admin/']){
   assert.equal(normalizePost({summary,actionType:'ORDER',ctaUrl}),null);
 }
 assert.equal(normalizePost({summary,photoUrl:'https://evil.invalid/x.jpg'}),null);
 assert.equal(normalizePost({summary:'a'.repeat(1501)}),null);
 assert.equal(normalizePost({summary,actionType:'__proto__',ctaUrl:'https://dasfriedrich.at/'}),null);
 assert.equal(publicPost({name:'accounts/4/locations/1/localPosts/789'}),null);
});
test('direct listing, preview and owner-only confirmed submit deduplicate; disabled API is distinguishable',async()=>{
 const stored=await seal(secret,'fixture-refresh','owner-1');
 const providerName=LOCAL_POSTS.split('/v4/')[1]+'/42';
 const fake={name:providerName,state:'PROCESSING',summary:'Fixture'};
 let mutations=0,opened=false,claimed=false,failList=false,failWrite=false,results=[];
 const spy=mock.method(globalThis,'fetch',async(input,init)=>{
   const u=new URL(input);
   if(u.pathname==='/auth/v1/user')return j({id:'owner-1'});
   if(u.pathname==='/rest/v1/business_members')return j(opened?[{role:'owner'}]:[]);
   if(u.pathname.endsWith('connection'))return j(stored);
   if(u.host==='oauth2.googleapis.com')return j({access_token:'fixture-access',scope:GOOG_SCOPE});
   if(u.pathname==='/v1/accounts')return j({accounts:[{name:'accounts/118299593833418495329'}]});
   if(u.pathname==='/v1/accounts/118299593833418495329/locations')return j({locations:[{name:TARGET}]});
   if(u.pathname.endsWith('post_claim')){if(claimed)return j('duplicate');claimed=true;return j('claimed');}
   if(u.pathname.endsWith('post_result')){results.push(JSON.parse(init.body).p_state);return j(null);}
   if(u.origin+u.pathname===LOCAL_POSTS){
     assert.equal(init.headers.Authorization,'Bearer fixture-access');assert.equal(init.redirect,'error');
     if(init.method==='POST'){++mutations;if(failWrite)throw Error('timeout');assert.equal(JSON.parse(init.body).summary,'Fixture');return j(fake);}
     if(failList)return j({error:{details:[{reason:'SERVICE_DISABLED'}]}},403);
     return j({localPosts:[fake,{name:'accounts/4/locations/1/localPosts/789'}]});
   }
   throw Error('unexpected');
 });
 try{
   const h=factory(true);
   const invoke=async(action,extra={})=>(await h(post(action,app,true,extra))).json();
   assert.equal((await invoke('posts')).status,'owner');
   opened=true;
   const listing=await invoke('posts');
   assert.equal(listing.posts.length,1);assert.equal(listing.posts[0].id,'42');
   failList=true;assert.equal((await invoke('posts')).status,'posts_api_disabled');failList=false;
   const draft={summary:'Fixture'};
   const preview=await invoke('preview_post',{post:draft});assert.equal(preview.status,'preview_ok');
   assert.equal((await invoke('publish',{post:{summary:'not confirmed'},confirmation:preview.confirmation})).status,'invalid_post');
   assert.equal((await(await factory()(post('publish',app,true,{post:draft,confirmation:preview.confirmation}))).json()).status,'write_disabled');
   assert.equal(mutations,0);
   const approved={post:draft,confirmation:preview.confirmation};
   const two=await Promise.all([invoke('publish',approved),invoke('publish',approved)]);
   assert.deepEqual(two.map(x=>x.status).sort(),['duplicate_post','post_accepted']);assert.equal(mutations,1);
   assert.deepEqual(results,['accepted']);
   claimed=false;failWrite=true;
   assert.equal((await invoke('publish',approved)).status,'post_uncertain');
   assert.equal((await invoke('publish',approved)).status,'duplicate_post');
   assert.deepEqual(results,['accepted','uncertain']);assert.equal(mutations,2);
 }finally{spy.mock.restore();}
});

test('direct publishing is active only on the verified Friedrich production project, with kill switch',()=>{
 const production='https://sjnwfwcpgwsavygewwzb.supabase.co';
 assert.equal(productionGooglePostsEnabled(production,''),true);
 assert.equal(productionGooglePostsEnabled(production,'false'),false);
 assert.equal(productionGooglePostsEnabled('https://other.invalid','true'),false);
});
test('edit is previewed, targets only the current live Friedrich post and PATCHes only text',async()=>{
 const stored=await seal(secret,'fixture-refresh','owner-1');
 const providerName=LOCAL_POSTS.split('/v4/')[1]+'/42';
 let current={name:providerName,state:'LIVE',summary:'Original',updateTime:'2026-12-10T00:00:00Z',callToAction:{actionType:'ORDER',url:'https://dasfriedrich.at/friedrich-shop/'}};
 let patches=0,claimKey=null;
 const spy=mock.method(globalThis,'fetch',async(input,init)=>{
   const u=new URL(input);
   if(u.pathname==='/auth/v1/user')return j({id:'owner-1'});
   if(u.pathname==='/rest/v1/business_members')return j([{role:'owner'}]);
   if(u.pathname.endsWith('connection'))return j(stored);
   if(u.host==='oauth2.googleapis.com')return j({access_token:'fixture-access',scope:GOOG_SCOPE});
   if(u.pathname==='/v1/accounts')return j({accounts:[{name:'accounts/118299593833418495329'}]});
   if(u.pathname==='/v1/accounts/118299593833418495329/locations')return j({locations:[{name:TARGET}]});
   if(u.pathname.endsWith('post_claim')){const {p_hash}=JSON.parse(init.body);if(claimKey===p_hash)return j('duplicate');claimKey=p_hash;return j('claimed');}
   if(u.pathname.endsWith('post_result'))return j(null);
   if(u.origin+u.pathname===LOCAL_POSTS+'/42'){
     if(init.method==='PATCH'){
       patches++;assert.equal(u.searchParams.get('updateMask'),'summary');
       assert.deepEqual(JSON.parse(init.body),{summary:'Neuer Text.'});
       current={...current,summary:'Neuer Text.',updateTime:'2026-12-11T00:00:00Z'};return j(current);
     }
     return j({...current});
   }
   throw Error('unexpected');
 });
 try{
   const h=factory(true);
   const invoke=async(action,extra={})=>(await h(post(action,app,true,extra))).json();
   const draft={id:'42',summary:'Neuer Text.'};
   assert.equal((await invoke('preview_edit',{...draft,id:'42/other'})).status,'invalid_post');
   const preview=await invoke('preview_edit',draft);
   assert.equal(preview.current,'Original');assert.equal(preview.updated,draft.summary);assert.equal(patches,0);
   current.summary='Inzwischen extern geändert';
   assert.equal((await invoke('edit_post',{...draft,confirmation:preview.confirmation})).status,'stale_post');
   assert.equal(patches,0);
   current.state='PROCESSING';assert.equal((await invoke('preview_edit',draft)).status,'post_not_editable');
   current.state='LIVE';
   const newPreview=await invoke('preview_edit',draft);
   const result=await invoke('edit_post',{...draft,confirmation:newPreview.confirmation});
   assert.equal(result.status,'edit_accepted');assert.equal(result.post.summary,draft.summary);
   assert.equal(current.callToAction.actionType,'ORDER');assert.equal(patches,1);
   assert.equal((await invoke('edit_post',{...draft,confirmation:newPreview.confirmation})).status,'post_unchanged');
   assert.equal(patches,1);
 }finally{spy.mock.restore();}
});
