/** Server-only adapter; inject an OAuth access token from the future owner-gated connection. */
export const GOOGLE_ADS_VERSION = 'v26'; // v26.3 is current Dec 11, 2026; REST path uses the major version.
const DAY = 864e5;
const MAX_ROWS = 150;
const MAX_BYTES = 1_000_000;
const HOST = 'https://googleads.googleapis.com';
const definitions = Object.freeze({
  campaigns: { resource: 'campaign', fields: [] },
  search_terms: { resource: 'campaign_search_term_view', fields: ['campaign_search_term_view.search_term'] },
});
const fields = ['customer.id','customer.currency_code','campaign.id','campaign.name',
  'metrics.impressions','metrics.clicks','metrics.cost_micros','metrics.conversions'];

export class GoogleAdsReportError extends Error {
  constructor(code) { super(code); this.name = 'GoogleAdsReportError'; this.code = code; }
}
const fail = code => { throw new GoogleAdsReportError(code); };
function parseDay(s) {
  if(typeof s!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(s)||s.slice(0,4)<'2000')fail('INVALID_DATE');
  const ms=Date.parse(s+'T00:00:00.000Z');
  if(!Number.isFinite(ms)||new Date(ms).toISOString().slice(0,10)!==s)fail('INVALID_DATE');
  return ms;
}
function asDate(time) {
  if(!(time instanceof Date)||!Number.isFinite(time.valueOf())) fail('INVALID_CLOCK');
  // Latest accepted date is the current Austrian calendar day, which may be partial.
  const parts=new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Vienna',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(time);
  const k=Object.fromEntries(parts.map(({type,value})=>[type,value]));
  return k.year+'-'+k.month+'-'+k.day;
}
export function planGoogleAdsReport(input={}, now=new Date()) {
  if(!input||typeof input!=='object'||Array.isArray(input))fail('INVALID_REPORT');
  if(Object.hasOwn(input,'customerId')||Object.hasOwn(input,'loginCustomerId'))fail('ACCOUNT_OVERRIDE_FORBIDDEN');
  const {report,startDate,endDate,limit=50}=input;
  if(typeof report!=='string'||!Object.hasOwn(definitions,report))fail('INVALID_REPORT');
  const a=parseDay(startDate), b=parseDay(endDate);
  if(a>b||b-a>89*DAY||endDate>asDate(now))fail('INVALID_DATE_RANGE');
  if(!Number.isSafeInteger(limit)||limit<1||limit>MAX_ROWS)fail('INVALID_LIMIT');
  const d=definitions[report];
  return {report,startDate,endDate,limit,
    query:`SELECT ${[...fields,...d.fields].join(', ')} FROM ${d.resource} WHERE segments.date BETWEEN '${startDate}' AND '${endDate}' ORDER BY metrics.clicks DESC LIMIT ${limit+1}`};
}
function int(value, {mayBeZero=true}={}) {
  if(value===undefined&&mayBeZero)return 0; // ProtoJSON omits default metrics.
  if(typeof value==='string'&&!/^\d{1,20}$/.test(value))fail('MALFORMED_REPORT');
  if(typeof value!=='string'&&typeof value!=='number')fail('MALFORMED_REPORT');
  const n=Number(value);
  if(!Number.isSafeInteger(n)||n<0||(!mayBeZero&&n===0))fail('MALFORMED_REPORT');
  return n;
}
function label(value) {
  if(typeof value!=='string'||!value.trim()||[...value].length>256||/[\x00-\x1f\x7f]/.test(value))return null;
  // Avoid echoing obvious contact identifiers from search queries. Not a complete PII detector.
  if(/@|(?:https?:\/\/|www\.)|(?:\d[ ()+./-]*){7,}/i.test(value))return null;
  return value;
}
function project(row, report, customerId) {
  if(!row||row.customer?.id!==customerId||!/^[A-Z]{3}$/.test(row.customer.currencyCode??''))fail('MALFORMED_REPORT');
  if(typeof row.campaign?.id!=='string'||!/^\d{1,20}$/.test(row.campaign.id))fail('MALFORMED_REPORT');
  const m=row.metrics??{};
  if(!m||typeof m!=='object'||Array.isArray(m))fail('MALFORMED_REPORT');
  const conversions=m.conversions===undefined?0:m.conversions;
  if(typeof conversions!=='number'||!Number.isFinite(conversions)||conversions<0)fail('MALFORMED_REPORT');
  const out={ campaignId:row.campaign.id, campaign:label(row.campaign.name)??'(Name nicht angezeigt)',
    currencyCode:row.customer.currencyCode, impressions:int(m.impressions),clicks:int(m.clicks),
    costMicros:int(m.costMicros), conversions };
  if(report!=='search_terms')return out;
  const searchTerm=label(row.campaignSearchTermView?.searchTerm);
  return searchTerm===null?null:{...out,searchTerm};
}
async function boundedJSON(response) {
  const size=response.headers.get('content-length');
  if(size!==null&&Number(size)>MAX_BYTES)fail('REPORT_TOO_LARGE');
  if(!response.body)fail('MALFORMED_REPORT');
  const reader=response.body.getReader(), decoder=new TextDecoder('utf-8',{fatal:true});
  let bytes=0, json='';
  try {
    for(;;) {
      const {value,done}=await reader.read();
      if(done)break;
      bytes+=value.byteLength;
      if(bytes>MAX_BYTES){void reader.cancel().catch(()=>{});fail('REPORT_TOO_LARGE');}
      json+=decoder.decode(value,{stream:true});
    }
    return JSON.parse(json+decoder.decode());
  } catch(e) { if(e instanceof GoogleAdsReportError)throw e; fail('MALFORMED_REPORT'); }
  finally { reader.releaseLock(); }
}
/**
 * Create a single-account, server-only report runner. customerId must come from trusted
 * deployment configuration (never params/form input). No HTTP entry point is supplied.
 */
export function createGoogleAdsReporter({customerId,fetcher=globalThis.fetch,now=()=>new Date()}={}) {
  if(typeof customerId!=='string'||!/^\d{10}$/.test(customerId))fail('INVALID_ACCOUNT_CONFIGURATION');
  if(typeof fetcher!=='function'||typeof now!=='function')fail('INVALID_SERVER_CONFIGURATION');
  return async function fetchGoogleAdsReport(input, {accessToken}={}) {
    const plan=planGoogleAdsReport(input,now());
    if(typeof accessToken!=='string'||!/^[-A-Za-z0-9._~+/=]{20,8192}$/.test(accessToken))fail('MISSING_ADS_AUTH');
    let response;
    try {
      response=await fetcher(`${HOST}/${GOOGLE_ADS_VERSION}/customers/${customerId}/googleAds:searchStream`,{
        method:'POST', redirect:'error', signal:AbortSignal.timeout(10_000),
        headers:{ authorization:'Bearer '+accessToken, 'content-type':'application/json' },
        body:JSON.stringify({query:plan.query})
      });
    } catch { fail('ADS_NOT_REACHABLE'); }
    if(!response.ok) {
      // Don't read/forward Google error bodies: these may contain request details.
      try { await response.body?.cancel(); } catch {}
      const code={401:'ADS_REAUTHORIZE',403:'ADS_ACCESS_NOT_READY',429:'ADS_RATE_LIMIT'}[response.status]??'ADS_REQUEST_FAILED';
      fail(code);
    }
    const batches=await boundedJSON(response);
    if(!Array.isArray(batches))fail('MALFORMED_REPORT');
    let received=0,filtered=0;
    const rows=[];
    for(const batch of batches){
      if(!batch||typeof batch!=='object'||Array.isArray(batch)||batch.error||(batch.results!==undefined&&!Array.isArray(batch.results)))fail('MALFORMED_REPORT');
      for(const row of batch.results??[]){
        if(++received>plan.limit)break;
        const clean=project(row,plan.report,customerId);
        if(clean===null)filtered++; else rows.push(clean);
      }
      if(received>plan.limit)break;
    }
    return { report:plan.report,startDate:plan.startDate,endDate:plan.endDate,
      limit:plan.limit, truncated:received>plan.limit, filteredRows:filtered, rows };
  };
}
