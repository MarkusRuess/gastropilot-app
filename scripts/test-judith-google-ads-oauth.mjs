import {test,mock} from 'node:test';
import assert from 'node:assert/strict';
import {GOOG_SCOPE,hash,unseal,reportOptions} from '../supabase/functions/judith-google-ads/core.mjs';
import {handler} from '../supabase/functions/judith-google-ads/index.ts';
const app='https://markusruess.github.io', url='https://project.stub.invalid', endpoint='https://function.stub.invalid';
const secret='local-fake-secret-123456789',account='1234567890',access='fixture-ads-oauth-token';
const factory=(customerId=account)=>handler({url,anon:'fake-anon',service:'fake-service',clientId:'fixture.apps.googleusercontent.com',clientSecret:secret,customerId});
const req=(args,origin=app,withToken=true)=>new Request(endpoint,{method:'POST',headers:{Origin:origin,...(withToken?{Authorization:'Bearer '+'a'.repeat(43)}:{}),'Content-Type':'application/json'},body:JSON.stringify(args)});
const j=(body,status=200)=>Response.json(body,{status});
const status=async r=>(await r.json()).status;
test('bounds dates to last completed Vienna day, report types and allowed periods',()=>{
 assert.deepEqual(reportOptions({days:7,report:'campaigns'},new Date('2026-12-10T23:10:00Z')),
   {report:'campaigns',startDate:'2026-12-04',endDate:'2026-12-10',limit:50});
 assert.equal(reportOptions({days:1,report:'campaigns'}),null);
 assert.equal(reportOptions({days:7,report:'__proto__'}),null);
 assert.equal(reportOptions({days:'7',report:'search_terms'}),null);
});
test('origin, user and callback gate prevent any upstream fetch',async()=>{
 const spy=mock.method(globalThis,'fetch',()=>{throw Error('must not fetch')});
 try{const h=factory();
   assert.equal((await h(req({action:'report'},app,false))).status,403);
   assert.equal((await h(req({action:'report'},'https://other.invalid'))).status,403);
   const bad=await h(new Request(endpoint+'?state=no&code=fake'));assert.match(bad.headers.get('Location'),/invalid$/);
   assert.equal(spy.mock.callCount(),0);
 }finally{spy.mock.restore();}
});
test('owner OAuth exact account, Explorer check, encrypted token, report, remove; no write path',async()=>{
 let role='owner',stateRow,stored,calls=[],reports=[],mode='ok';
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
     else assert.equal(init.body.get('refresh_token'),'fixture-refresh-ads');
     return j({access_token:access,refresh_token:'fixture-refresh-ads',scope:mode==='scope'?GOOG_SCOPE+' https://www.googleapis.com/auth/business.manage':GOOG_SCOPE});
   }
   if(u.href===`https://googleads.googleapis.com/v26/customers/${account}/googleAds:searchStream`){
     assert.equal(init.method,'POST');assert.equal(init.redirect,'error');
     const headers=new Headers(init.headers);
     assert.equal(headers.get('Authorization'),'Bearer '+access);assert.equal(headers.has('developer-token'),false);
     const {query}=JSON.parse(init.body);
     if(mode==='explorer')return j({error:{details:[{errors:[{errorCode:{authorizationError:'CLOUD_PROJECT_NOT_APPROVED_FOR_PRODUCTION'}}]}]}},403);
     if(mode==='disabled')return j({error:{details:[{reason:'SERVICE_DISABLED'}]}},403);
     if(query==='SELECT customer.id FROM customer LIMIT 1')return j([{results:[{customer:{id:mode==='wrong'?'9999999999':account}}]}]);
     reports.push(query);
     return j([{results:[{customer:{id:account,currencyCode:'EUR'},campaign:{id:'42',name:'Beispiel'},
       campaignSearchTermView:{searchTerm:'hochzeitstorte'},metrics:{clicks:'5',costMicros:'2500000',conversions:1.5}}]}]);
   }
   if(u.pathname.endsWith('connection')){
     const a=JSON.parse(init.body);assert.equal(a.p_owner,'owner-1');
     if(a.p_action==='save'){
       assert.notEqual(a.p_sealed,'fixture-refresh-ads');assert.equal(await unseal(secret,a.p_sealed,'owner-1\0'+account),'fixture-refresh-ads');
       await assert.rejects(unseal(secret,a.p_sealed,'owner-1\0'+'0000000000'));
       assert.match(a.p_state_hash,/^[A-Za-z0-9_-]{43}$/);stored=a.p_sealed;return j('saved');
     }
     if(a.p_action==='read')return j(stored);
     if(a.p_action==='remove'){stored=null;return j('removed');}
   }
   throw Error('unexpected path');
 });
 const h=factory();
 try{
   assert.equal(await status(await factory('not-configured')(req({action:'status'}))),'credentials');
   role='non-owner';assert.equal((await h(req({action:'start'}))).status,403);
   assert.ok(!calls.some(s=>s.includes('state_start')));
   role='owner';
   const start=async()=>{
     const first=await (await h(req({action:'start'}))).json();
     const g=new URL(first.url);assert.equal(g.origin,'https://accounts.google.com');
     assert.equal(g.searchParams.get('scope'),GOOG_SCOPE);
     assert.equal(g.searchParams.get('include_granted_scopes'),'false');
     assert.equal(g.searchParams.get('access_type'),'offline');
     assert.equal(g.searchParams.get('code_challenge'),await hash(stateRow.p_verifier));
     assert.equal(stateRow.p_hash,await hash(g.searchParams.get('state')));
     return endpoint+'?state='+g.searchParams.get('state')+'&code=example';
   };
   for(const [m,expected] of [['wrong','missing'],['scope','permission'],['explorer','explorer_required'],['disabled','api_disabled']]){
     mode=m;const r=await h(new Request(await start()));
     assert.equal(r.headers.get('Location').split('=').at(-1),expected);assert.equal(stored,undefined);
   }
   mode='ok';const target=await start();
   const connected=await h(new Request(target));
   assert.match(connected.headers.get('Location'),/connected$/);
   assert.ok(!connected.headers.get('Location').includes('example'));
   assert.match((await h(new Request(target))).headers.get('Location'),/invalid$/);
   assert.deepEqual(await (await h(req({action:'check'}))).json(),{status:'verified'});
   assert.equal(await status(await h(req({action:'report',days:7,report:'campaigns',customerId:'9999999999'}))),'invalid');
   assert.equal(await status(await h(req({action:'mutate'}))),'invalid');
   const reply=await (await h(req({action:'report',days:7,report:'search_terms',query:'arbitrary'}))).json();
   assert.equal(reply.status,'report_ok');assert.equal(reply.report.rows[0].searchTerm,'hochzeitstorte');
   assert.equal(reply.report.rows[0].costMicros,2500000);assert.equal(reports.length,1);
   assert.match(reports[0],/FROM campaign_search_term_view/);assert.doesNotMatch(reports[0],/arbitrary/);
   assert.doesNotMatch(JSON.stringify(reply),new RegExp(account+'|'+access));
   assert.deepEqual(await (await h(req({action:'remove'}))).json(),{status:'removed'});
   assert.deepEqual(await (await h(req({action:'status'}))).json(),{status:'not_connected'});
 }finally{spy.mock.restore();}
});
