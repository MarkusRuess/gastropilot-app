import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {parseJudithStatement} from '../judith-bank-statement.mjs';
const HEADER='IBAN: AT00 0000 0000 0000 0000';
const asRaika={resolveAccount:async iban=>{
 assert.equal(iban,'AT000000000000000000');return 'Raika';
}};
function fixture(){
 return Array.from({length:15},(_,i)=>{
  const d=i===0?'31.12.2026':String(i).padStart(2,'0')+'.01.2027';
  return [
   ...(i===0?[HEADER,'Zahlungsreferenz: IBAN: AT99 1111 1111 1111 1111']:[]),
   d+' Beispiel '+i+' '+d+' '+(i===0?'-25,00':'10,00')+' EUR',
   ...(i===0?['31.12.2026 siehe 30.12.2026 Vermerk der Bank']:[]),
   ...(i===14?['Kontostand per 30.12.2026 200,00 EUR','Kontostand per 14.01.2027 18:00 315,00 EUR']:[]),
   'Seite '+(i+1)+' / 15'
  ];
 });
}
test('reads all 15 Raika pages and signed values across the year without using a counterparty account',async()=>{
 const x=await parseJudithStatement(fixture(),asRaika);
 assert.equal(x.pages,15);assert.equal(x.rows.length,15);assert.equal(x.firstDate,'2026-12-31');assert.equal(x.lastDate,'2027-01-14');
 assert.equal(x.rows[0].amount_cents,-2500);assert.equal(x.net,11500);assert.equal(x.reportedBalance,31500);assert.equal(x.checked,1);
});
test('refuses unknown accounts, incomplete pages and a bad balance',async()=>{
 await assert.rejects(parseJudithStatement(fixture()),/gehört nicht/);
 await assert.rejects(parseJudithStatement(fixture().filter((_,i)=>i!==4),asRaika),/Seitennummern/);
 const broken=fixture();broken[5][0]=broken[5][0].replace('10,00','12,00');
 await assert.rejects(parseJudithStatement(broken,asRaika),/nicht mit Anfangs- und Endsaldo/);
});
test('preserves Volksbank balance rows and unnumbered dated memo',async()=>{
 const x=await parseJudithStatement([[
  HEADER+' Saldo: 100,00 EUR','01.01.2027 100,00 EUR',
  '10 01.01.2027 Gutschrift 01.01.2027 15,00 EUR',
  '01.01.2027 Referenz 123,00',
  '10 01.01.2027 Bezug 01.01.2027 -5,00 EUR',
  '31.12.2026 90,00 EUR','9 31.12.2026 Bezug 31.12.2026 -10,00 EUR','Seite 1 / 1'
 ]],{resolveAccount:async()=> 'Volksbank'});
 assert.equal(x.checked,1);assert.equal(x.rows.length,3);assert.match(x.rows[0].description,/123,00/);
});
test('preview is Judith owner-only, local and cannot save rows or call Judith AI',async()=>{
 const app=await readFile(new URL('../index.html',import.meta.url),'utf8');
 const block=app.slice(app.indexOf('const JUDITH_PREVIEW_BANK_ID='),app.indexOf('async function importJudithBankPdf(file,intake){'));
 assert.match(block,/BID===JUDITH_PREVIEW_BANK_ID.*role==='owner'/);
 assert.match(block,/readJudithStatement\(pdf\)/);
 assert.doesNotMatch(block,/db\.|\.upsert\(|\.insert\(|\.update\(|functions\.invoke|fetch\(/);
});
