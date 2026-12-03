import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createJudithLedgerReview} from '../judith-bank-ledger-review.mjs';
import {planJudithBankLedger} from '../judith-bank-ledger.mjs';

const JUDITH='87889eaf-f865-4e3a-8f9a-cd01db483e0e';
const row={booking_date:'2026-12-31',value_date:'2027-01-02',payee:'Muster Verein',description:'Vermerk 125123456',amount_cents:3800};
const fixture={account:'Volksbank',firstDate:'2026-12-31',lastDate:'2026-12-31',rows:[row]};
function stub(){
 const state={stored:[],legacy:[],writes:[],queries:[],fail:null,allowed:true,afterRead:null};
 const db={from(table){
  assert.ok(['gp_judith_bank_ledger','bank_transactions'].includes(table));
  const spec={table,filters:[],orders:[]};state.queries.push(spec);
  const api={
   select(fields){spec.fields=fields;return api;},
   order(k){spec.orders.push(k);return api;},
   eq(k,v){spec.filters.push(['eq',k,v]);return api;},neq(k,v){spec.filters.push(['neq',k,v]);return api;},
   gte(k,v){spec.filters.push(['gte',k,v]);return api;},lte(k,v){spec.filters.push(['lte',k,v]);return api;},
   async range(a,b){spec.range=[a,b];if(state.fail===table)return {error:Error('not available')};const data=(table==='bank_transactions'?state.legacy:state.stored).slice(a,b+1);state.afterRead?.();return {data};},
   upsert(rows,options){state.writes.push({table,rows,options});return {async select(){const before=new Set(state.stored.map(x=>x.fingerprint));const fresh=rows.filter(x=>!before.has(x.fingerprint));state.stored.push(...fresh);return {data:fresh.map(x=>({fingerprint:x.fingerprint}))};}};}
  };return api;
 }};
 return {state,db};
}
const make=s=>createJudithLedgerReview({db:s.db,statement:fixture,access:()=>s.state.allowed});

test('preview never saves; one explicit confirmation writes only minimal Judith ledger rows',async()=>{
 const s=stub(),r=make(s);
 await assert.rejects(r.confirm(),/zuerst neu prüfen/);
 const p=await r.prepare();assert.equal(p.fresh.length,1);assert.equal(s.state.writes.length,0);
 for(const q of s.state.queries){assert.deepEqual(q.filters[0],['eq','business_id',JUDITH]);}
 const done=await r.confirm();assert.deepEqual(done,{saved:1,alreadySaved:0});
 assert.equal(s.state.writes[0].table,'gp_judith_bank_ledger');
 assert.deepEqual(s.state.writes[0].options,{onConflict:'business_id,account_code,fingerprint',ignoreDuplicates:true,defaultToNull:false});
 assert.doesNotMatch(JSON.stringify(s.state.writes),/125123456|description|bank_transactions/);
 await assert.rejects(r.confirm(),/zuerst neu prüfen/);
 assert.equal((await r.prepare()).duplicates,1);
});
test('a later duplicate or ambiguous legacy match requires a fresh confirmation',async()=>{
 const s=stub(),r=make(s);await r.prepare();
 s.state.legacy=[{booking_date:row.booking_date,amount:'38.00'}];
 assert.equal((await r.confirm()).changed,true);
 assert.equal(s.state.writes.length,0);
});
test('both histories are paginated fully and a missing table prevents all writes',async()=>{
 const s=stub();
 s.state.legacy=Array.from({length:501},(_,i)=>({booking_date:row.booking_date,amount:i===500?'38.00':'5.00'}));
 const r=make(s);const p=await r.prepare();assert.equal(p.review.length,1);
 assert.deepEqual(s.state.queries.filter(q=>q.table==='bank_transactions').map(q=>q.range),[[0,249],[250,499],[500,749]]);
 s.state.fail='gp_judith_bank_ledger';
 await assert.rejects(r.prepare(),/not available/);
 await assert.rejects(r.confirm(),/zuerst neu prüfen/);
 assert.equal(s.state.writes.length,0);
});
test('an exact replay by another tab or changed session never writes twice',async()=>{
 const s=stub(),r=make(s);await r.prepare();
 s.state.stored=(await planJudithBankLedger(fixture,{ledger:[],legacy:[]})).fresh;
 assert.equal((await r.confirm()).plan.duplicates,1);assert.equal(s.state.writes.length,0);
 const b=stub(),v=make(b);await v.prepare();
 b.state.afterRead=()=>{b.state.allowed=false;};
 await assert.rejects(v.confirm(),/Betrieb wurde gewechselt|Judith-Inhaberzugriff ist nicht mehr aktiv/);assert.equal(b.state.writes.length,0);
});
test('the existing upload entry links the new controls only from the Judith owner preview',async()=>{
 const app=await readFile(new URL('../index.html',import.meta.url),'utf8');
 const block=app.slice(app.indexOf('const JUDITH_PREVIEW_BANK_ID='),app.indexOf('async function importJudithBankPdf(file,intake){'));
 assert.match(block,/addJudithLedgerControls\(\{panel,statement,db,access:\(\)=>judithBankOwner\(\)&&reviewer===user\?\.id/);
 assert.match(block,/showJudithLedger\(\{box,db,access:\(\)=>judithBankOwner\(\)&&reviewer===user\?\.id/);
 assert.doesNotMatch(block,/\.upsert\(|\.insert\(|\.update\(|functions\.invoke/);
});
