import {test} from 'node:test';
import assert from 'node:assert/strict';
import {GOOGLE_ADS_VERSION,planGoogleAdsReport,createGoogleAdsReporter} from '../supabase/functions/_shared/google-ads-report.mjs';

const now=new Date('2026-12-10T23:10:00Z');
const SYNTHETIC_CUSTOMER='1234567890';
const token='synthetic-oauth-token-only-for-tests';
const input={report:'campaigns',startDate:'2026-12-01',endDate:'2026-12-11'};
const fetchGoogleAdsReport=(input,{fetcher,accessToken=token})=>
  createGoogleAdsReporter({customerId:SYNTHETIC_CUSTOMER,now:()=>now,fetcher})(input,{accessToken});
const config=fetcher=>({accessToken:token,fetcher});
const err=code=>({name:'GoogleAdsReportError',code});
const json=(value, status=200)=>Response.json(value,{status});
const row=extra=>({
 customer:{id:SYNTHETIC_CUSTOMER,currencyCode:'EUR',resourceName:'ignored'},
 campaign:{id:'402000',name:'Hochzeitstorten',other:'ignored'},
 metrics:{impressions:'100',clicks:'15',costMicros:'29800000',conversions:2.5},
 ...extra
});
test('exact ID, allowlist, genuine dates, bounded range and limits before transport',async()=>{
  for(const [delta,code] of [
    [{customerId:SYNTHETIC_CUSTOMER},'ACCOUNT_OVERRIDE_FORBIDDEN'],[{loginCustomerId:'1111111111'},'ACCOUNT_OVERRIDE_FORBIDDEN'],
    [{report:'constructor'},'INVALID_REPORT'],[{report:'ad_group'},'INVALID_REPORT'],
    [{startDate:'2026-02-29'},'INVALID_DATE'],[{startDate:'2026-12-00'},'INVALID_DATE'],
    [{startDate:"2026-12-01' OR TRUE"},'INVALID_DATE'],[{endDate:'2026-12-12'},'INVALID_DATE_RANGE'],
    [{startDate:'2026-12-11',endDate:'2026-12-10'},'INVALID_DATE_RANGE'],
    [{startDate:'2026-09-11'},'INVALID_DATE_RANGE'],[{limit:151},'INVALID_LIMIT'],[{limit:'10'},'INVALID_LIMIT'],
  ])await assert.rejects(fetchGoogleAdsReport({...input,...delta},config(()=>{assert.fail('provider called for invalid input');})),err(code));
  assert.throws(()=>createGoogleAdsReporter({customerId:'https://example.com/'}),err('INVALID_ACCOUNT_CONFIGURATION'));
  assert.doesNotThrow(()=>planGoogleAdsReport({...input,startDate:'2026-09-13'},now)); // 90 inclusive
  await assert.rejects(fetchGoogleAdsReport(input,{...config(()=>{assert.fail('unexpected');}),accessToken:'credential\r\nX: value'}),err('MISSING_ADS_AUTH'));
});
test('only scripted SearchStream to fixed Google endpoint; no legacy developer token or write path',async()=>{
  const r=await fetchGoogleAdsReport({...input,query:'DELETE',host:'https://example.com'},config(async (endpoint,opt)=>{
    assert.equal(endpoint,`https://googleads.googleapis.com/${GOOGLE_ADS_VERSION}/customers/${SYNTHETIC_CUSTOMER}/googleAds:searchStream`);
    assert.equal(opt.method,'POST');assert.equal(opt.redirect,'error');
    assert.deepEqual(Object.keys(opt.headers).sort(),['authorization','content-type']);
    assert.equal(opt.headers.authorization,'Bearer '+token);
    assert.deepEqual(JSON.parse(opt.body),{query:"SELECT customer.id, customer.currency_code, campaign.id, campaign.name, metrics.impressions, metrics.clicks, metrics.cost_micros, metrics.conversions FROM campaign WHERE segments.date BETWEEN '2026-12-01' AND '2026-12-11' ORDER BY metrics.clicks DESC LIMIT 51"});
    return json([{results:[row()]}]);
  }));
  assert.deepEqual(r.rows,[{campaignId:'402000',campaign:'Hochzeitstorten',currencyCode:'EUR',impressions:100,clicks:15,costMicros:29800000,conversions:2.5}]);
  assert.equal(r.truncated,false);
});
test('filter common contact identifiers; cap search terms; ignore arbitrary row fields',async()=>{
  const query=(searchTerm,extra)=>row({campaignSearchTermView:{searchTerm},...extra});
  const result=await fetchGoogleAdsReport({...input,report:'search_terms',limit:2},config(async (_url,opt)=>{
    const {query:g}=JSON.parse(opt.body);
    assert.match(g,/campaign_search_term_view\.search_term FROM campaign_search_term_view/);
    assert.match(g,/LIMIT 3$/);
    return json([{results:[query('torte bestellen baden'),query('mail markus@example.com'),query('hochzeitstorte wien')]}]);
  }));
  assert.equal(result.filteredRows,1);
  assert.equal(result.truncated,true);
  assert.deepEqual(result.rows.map(x=>x.searchTerm),['torte bestellen baden']);
  assert.ok(!JSON.stringify(result).includes('example.com'));
});
test('bounded streaming, unknown account or malformed provider payload fail closed',async()=>{
  await assert.rejects(fetchGoogleAdsReport(input,config(async()=>new Response('x'.repeat(1_000_001)))),err('REPORT_TOO_LARGE'));
  await assert.rejects(fetchGoogleAdsReport(input,config(async()=>json([{results:[row({customer:{id:'1111111111',currencyCode:'EUR'}})]}]))),err('MALFORMED_REPORT'));
  await assert.rejects(fetchGoogleAdsReport(input,config(async()=>json([{results:[row({metrics:{clicks:'9007199254740993'}})]}]))),err('MALFORMED_REPORT'));
  await assert.rejects(fetchGoogleAdsReport(input,config(async()=>json([{error:{message:token}}]))),err('MALFORMED_REPORT'));
});
test('only sanitized provider failure codes leave adapter; no retry on timeout or quota',async()=>{
  for(const [status, code] of [[401,'ADS_REAUTHORIZE'],[403,'ADS_ACCESS_NOT_READY'],[429,'ADS_RATE_LIMIT'],[500,'ADS_REQUEST_FAILED']]){
    let count=0;
    await assert.rejects(fetchGoogleAdsReport(input,config(async()=>{count++;return json({detail:token},status);})),err(code));
    assert.equal(count,1);
  }
  await assert.rejects(fetchGoogleAdsReport(input,config(async()=>{throw new Error(token);})),err('ADS_NOT_REACHABLE'));
});
test('empty result and default numeric metrics are distinct from transport error',async()=>{
  const noRows=await fetchGoogleAdsReport(input,config(async()=>json([])));
  assert.deepEqual(noRows.rows,[]);
  const defaults=await fetchGoogleAdsReport(input,config(async()=>json([{results:[row({metrics:undefined})]}])));
  assert.deepEqual(defaults.rows.map(({impressions,clicks,costMicros,conversions})=>[impressions,clicks,costMicros,conversions]),[[0,0,0,0]]);
});
