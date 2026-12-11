import {test,mock} from 'node:test';
import assert from 'node:assert/strict';
import {GOOG_SCOPE,TARGET,SITE_LIST,SEARCH_ANALYTICS,hash,seal,unseal,reportingPeriods,normalizeRequest,queryRequest,hasProperty,metrics,topRows} from '../supabase/functions/judith-search-console/core.mjs';
import {handler} from '../supabase/functions/judith-search-console/index.ts';
const app='https://markusruess.github.io', url='https://project.stub.invalid', endpoint='https://function.stub.invalid';
const secret='local-fake-secret-123456789';
const factory=()=>handler({url,anon:'fake-anon',service:'fake-service',clientId:'fixture.apps.googleusercontent.com',clientSecret:secret});
const post=(args,origin=app,withToken=true)=>new Request(endpoint,{method:'POST',headers:{Origin:origin,...(withToken?{Authorization:'Bearer '+'a'.repeat(43)}:{}),'Content-Type':'application/json'},body:JSON.stringify(args)});
const j=(body,status=200)=>Response.json(body,{status});
const fixture={clicks:20,impressions:200,ctr:0.1,position:5.3};

test('uses fixed Judith property, read-only scope, Pacific days, and strictly allowed query dimensions',()=>{
 assert.equal(SEARCH_ANALYTICS,SITE_LIST+'/https%3A%2F%2Fjudithwalli.at%2F/searchAnalytics/query');
 const ref=new Date('2026-03-08T05:30:00Z');
 assert.deepEqual(reportingPeriods(7,ref),{current:{startDate:'2026-02-26',endDate:'2026-03-04'},previous:{startDate:'2026-02-19',endDate:'2026-02-25'}});
 assert.equal(normalizeRequest({days:'28',dimension:'date'},ref),null);
 assert.equal(normalizeRequest({days:28,dimension:'anything'},ref),null);
 assert.deepEqual(queryRequest({startDate:'2026-01-02',endDate:'2026-01-08'}),{startDate:'2026-01-02',endDate:'2026-01-08',type:'web',dataState:'final',rowLimit:1});
 assert.equal(queryRequest(reportingPeriods(90,ref).current,'date').rowLimit,90);
 assert.equal(hasProperty({siteEntry:[{siteUrl:TARGET+'evil',permissionLevel:'siteOwner'}]}),false);
 assert.equal(hasProperty({siteEntry:[{siteUrl:TARGET,permissionLevel:'siteUnverifiedUser'}]}),false);
 assert.equal(hasProperty({siteEntry:[{siteUrl:TARGET,permissionLevel:'siteFullUser'}]}),true);
});

test('missing or malformed report data is not invented, breakdown retains exact metrics',()=>{
 assert.equal(metrics(undefined),null);
 assert.equal(metrics({...fixture,ctr:1.02}),null);
 assert.deepEqual(metrics(fixture),fixture);
 assert.deepEqual(topRows({rows:[{...fixture,keys:['hochzeitstorte baden']},{...fixture,keys:[null]}]},'query'),[{key:'hochzeitstorte baden',...fixture}]);
});

test('authentication gates prevent any fetch for missing auth, wrong origin, and invalid callback',async()=>{
 const spy=mock.method(globalThis,'fetch',()=>{throw Error('must not fetch')});
 try{const h=factory();
   assert.equal((await h(post({action:'report'},app,false))).status,403);
   assert.equal((await h(post({action:'report'},'https://other.invalid'))).status,403);
   assert.match((await h(new Request(endpoint+'?state=no&code=fake'))).headers.get('Location'),/invalid$/);
   assert.equal(spy.mock.callCount(),0);
 }finally{spy.mock.restore();}
});

test('owner-only end-to-end: one-time permission, encrypted refresh, direct current/prior/breakdown',async()=>{
 const h=factory();
 let role='owner',stateRow,stored,calls=[],reports=[],wrongTarget=false,apiDisabled=false,broadScope=false;
 const spy=mock.method(globalThis,'fetch',async(input,init)=>{
   const u=new URL(input);calls.push(u.host+u.pathname);
   if(u.pathname==='/auth/v1/user')return j({id:'owner-1'});
   if(u.pathname==='/rest/v1/business_members'){
     assert.equal(u.searchParams.get('business_id'),'eq.87889eaf-f865-4e3a-8f9a-cd01db483e0e');
     return j(role==='owner'?[{role}]:[]);
   }
   if(u.pathname.endsWith('state_start')){const a=JSON.parse(init.body);stateRow=a;return j(true);}
   if(u.pathname.endsWith('state_take')){const a=JSON.parse(init.body);if(!stateRow||stateRow.p_hash!==a.p_hash)return j([]);const out=[{owner_id:stateRow.p_owner,verifier:stateRow.p_verifier}];stateRow=null;return j(out);}
   if(u.host==='oauth2.googleapis.com'){
     assert.equal(init.body.get('client_secret'),secret);
     if(init.body.get('grant_type')==='authorization_code')assert.match(init.body.get('code_verifier'),/^[a-zA-Z0-9_-]{43}$/);
     else assert.equal(init.body.get('refresh_token'),'fixture-refresh');
     return j({access_token:'fixture-access',refresh_token:'fixture-refresh',scope:broadScope?GOOG_SCOPE+' https://www.googleapis.com/auth/business.manage':GOOG_SCOPE});
   }
   if(u.href===SITE_LIST){assert.equal(init.method,undefined);return j({siteEntry:[{siteUrl:wrongTarget?'https://dasfriedrich.at/':TARGET,permissionLevel:'siteOwner'}]});}
   if(u.href===SEARCH_ANALYTICS){
     assert.equal(init.method,'POST');assert.equal(init.headers.Authorization,'Bearer fixture-access');assert.equal(init.redirect,'error');
     const p=JSON.parse(init.body);reports.push(p);
     if(apiDisabled)return j({error:{details:[{reason:'SERVICE_DISABLED'}]}},403);
     return j({rows:[{...fixture,...(p.dimensions?{keys:['/hochzeitstorten/']}:{})}]});
   }
   if(u.pathname.endsWith('connection')){
     const a=JSON.parse(init.body);assert.equal(a.p_owner,'owner-1');
     if(a.p_action==='save'){
       assert.notEqual(a.p_sealed,'fixture-refresh');assert.equal(await unseal(secret,a.p_sealed,'owner-1'),'fixture-refresh');
       assert.match(a.p_state_hash,/^[A-Za-z0-9_-]{43}$/);stored=a.p_sealed;return j('saved');
     }
     if(a.p_action==='read')return j(stored);
     if(a.p_action==='remove'){stored=null;return j('removed');}
   }
   throw Error('unexpected path');
 });
 try{
   role='non-owner';assert.equal((await h(post({action:'start'}))).status,403);
   assert.ok(!calls.some(s=>s.includes('state_start')));
   role='owner';const start=await (await h(post({action:'start'}))).json();
   const u=new URL(start.url);assert.equal(u.origin,'https://accounts.google.com');
   assert.equal(u.searchParams.get('scope'),GOOG_SCOPE);
   assert.equal(u.searchParams.get('include_granted_scopes'),'false');
   assert.equal(u.searchParams.get('code_challenge'),await hash(stateRow.p_verifier));
   assert.equal(stateRow.p_hash,await hash(u.searchParams.get('state')));
   let target=endpoint+'?state='+u.searchParams.get('state')+'&code=example';
   wrongTarget=true;assert.match((await h(new Request(target))).headers.get('Location'),/missing$/);
   assert.equal(stored,undefined);
   wrongTarget=false;let second=new URL((await (await h(post({action:'start'}))).json()).url);
   target=endpoint+'?state='+second.searchParams.get('state')+'&code=example';
   assert.match((await h(new Request(target))).headers.get('Location'),/connected$/);
   assert.match((await h(new Request(target))).headers.get('Location'),/invalid$/);
   assert.deepEqual(await (await h(post({action:'check'}))).json(),{status:'verified'});
   const reply=await (await h(post({action:'report',days:7,dimension:'page',site:'https://dasfriedrich.at/'}))).json();
   assert.equal(reply.status,'report_ok');assert.deepEqual(reply.report.current,fixture);assert.deepEqual(reply.report.previous,fixture);
   assert.equal(reply.report.rows[0].key,'/hochzeitstorten/');assert.equal(reports.length,3);
   assert.equal(reports.filter(x=>x.dimensions).length,1);assert.equal(reports[2].dimensions[0],'page');
   assert.notEqual(reports[0].endDate,reports[1].endDate);
   assert.equal((await h(post({action:'report',days:7,dimension:'__proto__'}))).status,400);
   broadScope=true;assert.equal((await (await h(post({action:'report',days:7,dimension:'page'}))).json()).status,'permission');
   broadScope=false;apiDisabled=true;
   assert.equal((await (await h(post({action:'report',days:7,dimension:'page'}))).json()).status,'api_disabled');
   assert.deepEqual(await (await h(post({action:'remove'}))).json(),{status:'removed'});
   assert.deepEqual(await (await h(post({action:'status'}))).json(),{status:'not_connected'});
 }finally{spy.mock.restore();}
});
