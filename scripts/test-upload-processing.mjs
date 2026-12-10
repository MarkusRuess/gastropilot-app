import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { isHobexPdfName } from '../friedrich-hobex-invoice.mjs';
import './test-friedrich-hobex-invoice.mjs';

const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const source = html.slice(html.indexOf('const uploadArchiveDirty='), html.indexOf('function review(doc'));
const grouping = html.slice(html.indexOf('async function recognizePhotoGroup'), html.indexOf('async function retrySavedPhotoGroup'));
const bankRouting = html.slice(html.indexOf('const FR_BANK_ID='), html.indexOf('const friedrichBankOwner='));
const names = ['BONit-1.jpg', 'Rechnung.jpg', 'BONit-2.jpg', 'BONit-3.jpg'];
function fixture(business, options = {}) {
  const files = names.map(name => ({name, type: 'image/jpeg'}));
  const payments = [];
  const bankFiles=[];
  const cash = [];
  const archiving = [];
  const nodes = new Map();
  const context = {
    BID: business, busy: false, queue: [...files], user: {id: 'test-user'},
    window: {addEventListener() {}}, setTimeout, console,
    E(id) {
      if (!nodes.has(id)) nodes.set(id, {textContent: '', replaceChildren() {}, append() {}});
      return nodes.get(id);
    },
    drawQueue() {}, isHobexPdfName, friedrichBankOwner:()=>!options.notOwner,
    previewFriedrichBank:async file=>bankFiles.push(file.name), payrollFileKind() {}, withTimeout: async promise => promise,
    secureOriginal: async file => {
      if (file.name === options.failOriginal) throw Error('Upload fehlgeschlagen');
      return {id: file.name, storage_path: business + '/' + (file.name === options.repeatOriginal ? names[0] : file.name), document_type: 'other'};
    },
    loadRecentUploads: () => new Promise(() => {}),
    image: async file => file.name, pages: async file => [file.name], b64: async name => name,
    archiveInvoiceWithUnclearDate: () => false, validCalendarDate: () => true,
    invoiceAlreadyArchived: async () => false, chooseInvoicePayment: async doc => {
      payments.push(doc.document_type);
      return 'bezahlt';
    },
    autoArchive: async (doc, input, _payment, principal) => {
      archiving.push(input.map(file => file.name));
      if (doc.document_type === 'cash_report') {
        doc.archive_original_files = input.map(file => business+'/'+file.name).reverse();
        if (options.previousPage) doc.archive_original_files.push(business+'/older.jpg');
      }
      return options.duplicateReport && principal.id === names[0] ? 'bereits vorhanden' : 'gespeichert';
    },
    finishCashReport: async (id, images) => cash.push({id, images: images && Array.from(images, image => image.image_base64)}),
    uploadFailureMessage: async error => error.message,
    document: {createElement: () => ({})},
    db: {
      functions: {async invoke(_name, {body}) {
        assert.equal(body.business_id, business);
        return {data:{documents:[
          {document_type: 'cash_report', date: '2026-11-28', image_indices: [1,3,4]},
          {document_type: 'invoice', date: '2026-11-28', image_indices: [2]},
        ]}};
      }},
      from() {
        const update = {update: () => update, eq: () => update, then: resolve => resolve({})};
        return update;
      },
    },
  };
  runInNewContext(bankRouting + grouping + source + ';this.runUpload=process;', context);
  return {context,cash,archiving,payments,bankFiles};
}
for (const [label,id] of [['Judith','87889eaf-f865-4e3a-8f9a-cd01db483e0e'],['Friedrich','6a5484d1-daf6-4263-897d-24cdf536aa29']]) {
  test(label+' processes a mixed four-photo batch and unlocks during stalled archive loading', {timeout: 2000}, async () => {
    const {context,cash,archiving,payments} = fixture(id);
    await context.runUpload();
    assert.equal(context.busy, false);
    assert.equal(context.queue.length, 0);
    assert.deepEqual(archiving.map(group => Array.from(group)), [[names[0],names[2],names[3]],[names[1]]]);
    assert.deepEqual(cash,[{id:names[0],images:[names[3],names[2],names[0]]}]);
    assert.deepEqual(payments,['invoice']);
  });
}
const friedrich = '6a5484d1-daf6-4263-897d-24cdf536aa29';
test('A failed page upload leaves the entire batch available for retry', async () => {
  const {context,cash,archiving} = fixture(friedrich, {failOriginal:names[2]});
  await context.runUpload();
  assert.equal(context.busy, false);
  assert.equal(context.queue.length, 4);
  assert.deepEqual(cash,[]);
  assert.deepEqual(archiving,[]);
});
test('A repeated photo is not accepted as a separate page', async () => {
  const {context,archiving} = fixture(friedrich, {repeatOriginal:names[2]});
  await context.runUpload();
  assert.equal(context.busy, false);
  assert.equal(context.queue.length, 4);
  assert.deepEqual(archiving,[]);
  assert.match(context.E('uploadStatus').textContent,/mehrfach/);
});
test('A known closing is not verified or booked again', async () => {
  const {context,cash} = fixture(friedrich, {duplicateReport:true});
  await context.runUpload();
  assert.deepEqual(cash,[]);
  assert.equal(context.queue.length, 0);
});
test('An earlier page forces verification from all stored originals', async () => {
  const {context,cash} = fixture(friedrich, {previousPage:true});
  await context.runUpload();
  assert.deepEqual(cash,[{id:names[0],images:undefined}]);
});

test('Friedrich PDF goes to owner-local preview and never the invoice archive or OCR',async()=>{
 const {context,bankFiles,archiving}=fixture(friedrich);
 context.queue=[{name:'Raiffeisen-Kontoauszug.pdf',type:'application/pdf'}];
 context.secureOriginal=()=>assert.fail('Private bank PDF must not be archived');
 context.db.functions.invoke=()=>assert.fail('No OCR or other server AI');
 await context.runUpload();
 assert.deepEqual(bankFiles,['Raiffeisen-Kontoauszug.pdf']);
 assert.deepEqual(archiving,[]);
 assert.equal(context.queue.length,0);
 assert.equal(context.busy,false);
 assert.match(context.E('uploadStatus').textContent,/Bankauszug.*geprüft/);
});
test('Friedrich team members do not preview or archive bank PDFs',async()=>{
 const {context,bankFiles}=fixture(friedrich,{notOwner:true});
 context.queue=[{name:'Raiffeisen-Kontoauszug.pdf',type:'application/pdf'}];
 context.secureOriginal=()=>assert.fail('Private bank PDF must not be archived');
 await context.runUpload();
 assert.deepEqual(bankFiles,[]);
 assert.equal(context.queue.length,1);
 assert.equal(context.busy,false);
});
