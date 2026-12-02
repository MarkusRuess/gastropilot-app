import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readBankPages,parseBankPages,planBankRows} from '../friedrich-bank-pdf.mjs';
const HEADER='IBAN: AT00 0000 0000 0000 0000';
const as = name => ({resolveAccount:async()=>name});
const fixture=()=>Array.from({length:16},(_,i)=>{
 const d=String(i+1).padStart(2,'0')+'.12.2026';
 const prev=i===0?[HEADER]:[];
 return [...prev,d+' Buchung '+i+' '+d+' '+(i===0?'-5,00':'10,00')+' EUR',
  ...(i===15?['Kontostand per 30.11.2026 100,00 EUR','Kontostand per 16.12.2026 18:00 245,00 EUR']:[]),'Seite '+(i+1)+' / 16'];
});
test('all 16 PDF pages are visited, with x-order and signed bank movements', async()=>{
 const source=fixture();
 const requested=[];
 const pdf={numPages:source.length,async getPage(n){
  requested.push(n);
  return {async getTextContent(){return {items:source[n-1].flatMap((line,j)=>line.split(' ').map((str,k)=>({str,transform:[1,0,0,1,k*12,900-j*10]})).reverse())}}};
 }};
 const statement=await parseBankPages(await readBankPages(pdf),as('Raika'));
 assert.deepEqual(requested,Array.from({length:16},(_,i)=>i+1));
 assert.equal(statement.rows.length,16);
 assert.equal(statement.checked,1);
 assert.equal(statement.net,14500);
 assert.equal(statement.reportedBalance,24500);
});
test('rejects unknown account, missing pages, malformed booking and balance difference',async()=>{
 await assert.rejects(parseBankPages(fixture()),/nicht als Friedrich/);
 await assert.rejects(parseBankPages(fixture().filter((_,i)=>i!==7),as('Raika')),/Seitennummern/);
 const blank=fixture(); blank[7]=[];
 await assert.rejects(parseBankPages(blank,as('Raika')),/nicht als Text/);
 const broken=fixture();broken[6][0]=broken[6][0].replace('10,00','12,00');
 await assert.rejects(parseBankPages(broken,as('Raika')),/Anfangs- und Endsaldo/);
 broken[6][0]='07.12.2026 Undeutliche Buchung';
 await assert.rejects(parseBankPages(broken,as('Raika')),/keine eindeutigen Buchungszeilen/);
});
test('Volksbank reconciles signed changes over year boundary; balances are not movements',async()=>{
 const statement=await parseBankPages([[
  HEADER+' Saldo: 100,00 EUR','01.01.2027 100,00 EUR',
  '10 01.01.2027 Bareinzahlung 01.01.2027 15,00 EUR',
  '10 01.01.2027 SEPA Sammelüberweisung 01.01.2027 -5,00 EUR',
  '31.12.2026 90,00 EUR','9 31.12.2026 Miete 31.12.2026 -10,00 EUR','Seite 1 / 1'
 ]],as('Volksbank'));
 assert.equal(statement.checked,1);
 assert.equal(statement.rows.length,3);
 assert.deepEqual((await planBankRows(statement,[])).fresh.map(x=>x.category),['cash_deposit','sepa_batch','rent']);
});
test('dedupe preserves 13 exact legacy records, repeats, and an ambiguous alias; other accounts never match',async()=>{
 const statement=await parseBankPages(fixture(),as('Raika'));
 const existing=statement.rows.slice(0,13).map(x=>({account_name:'Raika',booking_date:x.booking_date,payee:x.payee,amount:x.amount_cents/100}));
 existing.push({...existing[0],booking_date:statement.rows[13].booking_date,payee:'Legacy alias',amount:10});
 existing.push({...existing[0],account_name:'Volksbank',booking_date:statement.rows[14].booking_date,payee:statement.rows[14].payee,amount:10});
 const first=await planBankRows(statement,existing);
 assert.equal(first.duplicates,13);assert.equal(first.ambiguous.length,1);assert.equal(first.fresh.length,2);
 const again=await planBankRows(statement,[...existing,...first.fresh]);
 assert.equal(again.duplicates,15);assert.equal(again.ambiguous.length,1);assert.equal(again.fresh.length,0);
 const repeated={...statement,rows:[statement.rows[0],statement.rows[0]]};
 const plan=await planBankRows(repeated,[]);
 assert.equal(new Set(plan.fresh.map(x=>x.source_hash)).size,2);
 assert.equal((await planBankRows(repeated,plan.fresh)).fresh.length,0);
});
test('known bank PDFs take the owner-local path before the generic uploader',async()=>{
 const {readFile}=await import('node:fs/promises');
 const app=await readFile(new URL('../index.html',import.meta.url),'utf8');
 const start=app.indexOf('async function process(){');
 assert.ok(start>=0);
 const process=app.slice(start,app.indexOf('function review(',start));
 assert.ok(process.indexOf('await previewFriedrichBank(file)')>0);
 assert.ok(process.indexOf('await previewFriedrichBank(file)')<process.indexOf('secureOriginal(file)'));
 assert.match(app,/bank_transactions'\)\.upsert\(rows,\{onConflict:'business_id,source_hash',ignoreDuplicates:true\}/);
 assert.match(app,/FR_BANK_ID&&authorizedBusinesses\.some\(m=>m\.business_id===FR_BANK_ID&&m\.role==='owner'\)/);
});
