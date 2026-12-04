import test from 'node:test';
import assert from 'node:assert/strict';
import {analyzePayroll,payrollLayout,payrollBatch,payrollRowState} from '../payroll-preview.mjs';

const f='Das Friedrich – Brot & Wasser RA GmbH',j='Judith und die Torten – J.W. GmbH';
const source='Brot & Wasser RA GmbH';
const salary=(company=source,month='November 2026',id='1',name='Anna Beispiel')=>`Lohn / Gehaltsabrechnung ${month}
Firma   : 123456   ${company}
Person   : ${id} ( 1 )   SV-Nr. :
${name}   Beruf : Verkauf
Brutto   1.000,00
Auszahlung   900,00
Der Gesamtaufwand Ihrer Lohn-/Gehaltskosten beträgt somit   1.200,00`;
const journal=(total='1.200,02',corp='300,02',net='900,00')=>`Auszahlungsjournal
November 2026   Seite: 1
Firma: 123456 Brot & Wasser RA GmbH
Anzahl Dienstnehmer   1   Summe Dienstnehmer   ${net}
Summe Körperschaften   ${corp}
Gesamt-Summe   ${total}`;
const corp=(total='300,02')=>`Überweisungsliste Körperschaften
November 2026   Seite: 1
Firma : 123456 Brot & Wasser RA GmbH
Anzahl: 3   Gesamtsumme   ${total}`;
test('geometrically sorts PDF text and keeps distinct columns',()=>{
 const at=(str,x,y,width=12)=>({str,transform:[1,0,0,1,x,y],width});
 assert.equal(payrollLayout([at('Beruf',80,20),at('Zweite Zeile',20,8),at('Anna',14,21),at('Beispiel',28,21,32)]),'Anna Beispiel   Beruf\nZweite Zeile');
});
test('officer can preview both tenants, wrong tenant or unknown company is blocked',()=>{
 for(const [doc,tenant] of [[source,f],['J.W. GmbH',j]]){
  const out=analyzePayroll([salary(doc)],tenant);
  assert.equal(out.month,'2026-11');
  assert.equal(out.rows[0].name,'Anna Beispiel');
  assert.deepEqual(out.sums,{gross:100000,net:90000,employer:20000,total:120000});
  assert.match(analyzePayroll([salary(doc)],tenant===f?j:f).error,/anderen Betrieb/);
 }
 assert.match(analyzePayroll([salary('Fremde GmbH')],j).error,/Firma/);
});
test('rejects mixed/missing dates, duplicate employees, empty pages and missing values',()=>{
 assert.match(analyzePayroll([salary(),salary(source,'Dezember 2026','2','Kim Beispiel')],f).error,/monat/);
 assert.match(analyzePayroll([salary(),salary()],f).error,/doppelt/);
 assert.ok(analyzePayroll([salary(),''],f).error);
 assert.ok(analyzePayroll([salary().replace('Auszahlung   900,00','Auszahlung -900,00')],f).error);
 assert.equal(analyzePayroll([salary(source,'Jänner 2027')],f).month,'2027-01');
});
test('journal and corporations are compared, and cent differences are visible',()=>{
 const s=analyzePayroll([salary()],f), r=analyzePayroll([journal()],f), c=analyzePayroll([corp()],f);
 const batch=payrollBatch([s,r,c]);
 assert.equal(batch.errors.length,0);
 assert.match(batch.warnings[0],/0,02/);
 assert.ok(payrollBatch([s,r,analyzePayroll([corp('300,01')],f)]).errors.length);
 assert.ok(payrollBatch([s,analyzePayroll([journal('1.190,02','300,02','890,00')],f)]).errors.length);
 assert.ok(payrollBatch([s,s]).errors.length);
 assert.deepEqual(payrollBatch([s,analyzePayroll([journal('1.200,00','300,00')],f),analyzePayroll([corp('300,00')],f)]),{warnings:[],errors:[]});
 assert.ok(analyzePayroll([journal('1.200,00')],f).error);
});
test('checks every amount; reuploads never overwrite existing records',()=>{
 const row=analyzePayroll([salary()],f).rows[0];
 const existing={employee_name:' ANNA Beispiel ',gross_salary:'1000.00',net_payable:'900.00',employer_costs:'200.00',total_costs:'1200.00',payment_status:'paid'};
 assert.equal(payrollRowState(row,[]),'new');
 assert.equal(payrollRowState(row,[existing]),'existing');
 assert.equal(payrollRowState(row,[existing,existing]),'conflict');
 for(const k of ['gross_salary','net_payable','employer_costs','total_costs'])assert.equal(payrollRowState(row,[{...existing,[k]:null}]),'conflict');
});
