import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {planJudithBankLedger} from '../judith-bank-ledger.mjs';

const row = {booking_date:'2026-12-31',value_date:'2027-01-02',amount_cents:13500,payee:'Beispiel GmbH',description:'Vermerk 125123456'};
const noHistory = {ledger:[],legacy:[]};
const statement = (rows, account='Raika') => ({account,rows});

test('both banks preserve positive and negative movements across the year without passing on a memo', async ()=>{
  const deb={...row,booking_date:'2027-01-02',value_date:'2027-01-02',amount_cents:-4590,payee:'Beispiel AT00 0000 0000 0000 0000'};
  const r=await planJudithBankLedger(statement([row,deb]),noHistory);
  const v=await planJudithBankLedger(statement([row,deb],'Volksbank'),noHistory);
  assert.deepEqual(r.fresh.map(x=>[x.account_code,x.booking_date,x.amount_cents]),[['raika','2026-12-31',13500],['raika','2027-01-02',-4590]]);
  assert.notEqual(r.fresh[0].fingerprint,v.fresh[0].fingerprint);
  assert.match(r.fresh[1].counterparty,/Kontonummer entfernt/);
  assert.doesNotMatch(JSON.stringify(r),/125123456|AT00/);
});
test('exact replay is idempotent and an overlapping legacy row is reserved for review',async()=>{
  const existing=(await planJudithBankLedger(statement([row]),noHistory)).fresh;
  assert.deepEqual(await planJudithBankLedger(statement([{...row,payee:'  BEISPIEL   GMBH '}]),{ledger:existing,legacy:[]}),{fresh:[],review:[],duplicates:1});
  const old=await planJudithBankLedger(statement([row]),{ledger:[],legacy:[{booking_date:row.booking_date,amount:'135.00',account_name:'J.W. GmbH Girokonto'}]});
  assert.equal(old.fresh.length,0);
  assert.equal(old.review[0].reason,'possibly_in_existing_accounts');
});
test('identical input rows and changed references at the same amount are not guessed',async()=>{
  const same=await planJudithBankLedger(statement([row,row]),noHistory);
  assert.equal(same.fresh.length,0); assert.equal(same.review.length,2);
  const existing=(await planJudithBankLedger(statement([row]),noHistory)).fresh;
  const changed=await planJudithBankLedger(statement([{...row,description:'Abweichender Vermerk'}]),{ledger:existing,legacy:[]});
  assert.equal(changed.fresh.length,0); assert.equal(changed.review[0].reason,'possibly_in_bank_ledger');
});
test('missing history, unknown account, invalid dates or amounts fail closed',async()=>{
  await assert.rejects(planJudithBankLedger(statement([row]),{ledger:[]}),/nicht vollständig/);
  await assert.rejects(planJudithBankLedger(statement([row],'anderes Konto'),noHistory),/nicht vollständig/);
  for(const entry of [{...row,value_date:'2027-02-31'},{...row,amount_cents:0},{...row,amount_cents:0.01}]) {
    await assert.rejects(planJudithBankLedger(statement([entry]),noHistory),/nicht eindeutig/);
  }
  await assert.rejects(planJudithBankLedger(statement([row]),{ledger:[],legacy:[{booking_date:row.booking_date,amount:'ungültig'}]}),/nicht vollständig/);
});
test('all 555 synthetic movements are processed without a row limit',async()=>{
  const rows=Array.from({length:555},(_,i)=>({...row,amount_cents:i%2?-i-1:i+1,payee:'Muster '+i}));
  const r=await planJudithBankLedger(statement(rows),noHistory);
  assert.equal(r.fresh.length,555);
  assert.equal(new Set(r.fresh.map(x=>x.fingerprint)).size,555);
});
test('the isolated ledger is not used by the existing team payment endpoint',async()=>{
  const team=await readFile(new URL('../supabase/functions/judith-ai-payment-inflows/index.ts',import.meta.url),'utf8');
  assert.match(team,/from\('bank_transactions'\)/);
  assert.doesNotMatch(team,/gp_judith_bank_ledger/);
});

test('same-day same-party repeated movements with changed memos are held for review',async()=>{
 const p=await planJudithBankLedger(statement([row,{...row,description:'Neue Referenz'}]),noHistory);
 assert.equal(p.fresh.length,0);
 assert.deepEqual(p.review.map(x=>x.reason),['repeated_counterparty_in_statement','repeated_counterparty_in_statement']);
});
