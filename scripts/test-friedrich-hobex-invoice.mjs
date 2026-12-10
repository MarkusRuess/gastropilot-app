import test from 'node:test';
import assert from 'node:assert/strict';
import {isHobexPdfName, parseHobexInvoice, inspectHobexPdf} from '../friedrich-hobex-invoice.mjs';

const lines = [
  'Brot & Wasser RA GmbH', 'Datum: 28.02.2026', 'Rechnung Nr. DIS2526-999 999',
  'Verarbeitungszeitraum Partner-ID Land Empfänger-UID',
  'Brand Umsatz Disagio TX- Gebühr Rechnungsbetrag Ust Rechnungsbetrag',
  'Visa 10 001,00 123,40 0,00 123,40 24,68 148,08',
  'Total EUR 123,40 24,68 148,08', 'Gesamt EUR 123,40 24,68 148,08',
];
test('reads labelled fee totals, never card sales; repeat is identical', () => {
  const expected = {number:'DIS2526-999 999',date:'2026-02-28',netCents:12340,vatCents:2468,grossCents:14808};
  assert.deepEqual(parseHobexInvoice([lines]), expected);
  assert.deepEqual(parseHobexInvoice([lines]), expected);
});
test('recognizes Hobex PDF names but not other files', () => {
  assert.equal(isHobexPdfName('Rechnung_000000_DIS2526-999 999.PDF'), true);
  assert.equal(isHobexPdfName('Hobex November.pdf'), true);
  assert.equal(isHobexPdfName('Hobex November.xls'), false);
  assert.equal(isHobexPdfName('Rechnung Nachbar.pdf'), false);
});
test('rejects inconsistencies, scans, other companies and documents', () => {
  for (const bad of [
    [], [...lines, 'Gesamt EUR 123,40 24,68 148,08'],
    lines.map(l=>l.replace('28.02.2026','30.02.2026')),
    lines.map(l=>l.replace('Brot & Wasser RA GmbH','Other GmbH')),
    lines.map(l=>l.replace('Total EUR 123,40 24,68 148,08','Total EUR 120,00 24,00 144,00')),
    lines.map(l=>l.replaceAll('148,08','148,09')),
    lines.filter(l=>!l.startsWith('Total EUR')), lines.filter(l=>!l.includes('Disagio')),
  ]) assert.throws(()=>parseHobexInvoice([bad]), /Nichts gespeichert oder gebucht/);
  assert.throws(()=>parseHobexInvoice([lines, []]), /PDF-Format/);
});
test('extracts PDF text in row order and destroys task on success and failure', async () => {
  let destroyed = 0, pages = 0;
  const renderer = {getDocument: ({data,isEvalSupported})=>{
    assert.equal(data.length, 3);
    assert.equal(isEvalSupported, false);
    return {
      promise:Promise.resolve({numPages:pages || 1,getPage:async()=>({getTextContent:async()=>({items:lines.map((str,i)=>({str,transform:[1,0,0,1,1,100-i]}))})})}),
      destroy:async()=>{destroyed++;}
    };
  }};
  const file = new Blob(['pdf']);
  assert.equal((await inspectHobexPdf(file,renderer)).grossCents,14808);
  pages=2;
  await assert.rejects(inspectHobexPdf(file,renderer), /PDF-Format/);
  assert.equal(destroyed,2);
});
