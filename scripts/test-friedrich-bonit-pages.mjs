import {test} from 'node:test';import assert from 'node:assert/strict';import {validatePages,combinePageReads,pageRowsPrompt,pageSummaryPrompt,freeReceiptBreakdown,summarizeFreeReceiptCounts,choosePaymentRead,combineSummaryReads,reconcileFriedrichSummary} from '../supabase/functions/analyze-receipt/friedrich-pages.mjs';
const expected={date:'2026-11-03',z_number:'1855',gross_total:12,net_total:10,cash_total:5,card_total:7,receipt_count:3};
const good={...expected,printed_payment_lines:[{label:'BAR Rechnung',count:1,amount:5},{label:'Kreditkarte',count:1,amount:7},{label:'Personal / Einladung mit 0',count:1,amount:0}],vat_total:2,cash_count:1,card_count:1,free_count:1,pages:[{image_index:1,printed_page:1,processed:true,continues:true,unreadable_rows:0,article_row_count:2},{image_index:2,printed_page:2,processed:true,continues:false,unreadable_rows:0,article_row_count:0}],sales_items:[{source_page:1,row_index:1,article_number:'1400',name:'Kaffee',quantity:3,unit_price:4,gross_amount:12,tax_rate:20},{source_page:1,row_index:2,article_number:'1400',name:'Kaffee',quantity:1,unit_price:0,gross_amount:0,tax_rate:20}],tax_breakdown:[{rate:20,gross:12,net:10,vat:2}]};
const validate=x=>validatePages(x,expected,2);
test('valid Z, all photos, repeated free row preserved',()=>assert.deepEqual(validate(good),{errors:[],warnings:[]}));
for(const [name,mutate] of [
 ['missing photo',x=>x.pages.pop()],['missing middle printed page',x=>x.pages[1].printed_page=3],['duplicate printed page',x=>x.pages[1].printed_page=1],['duplicate image',x=>x.pages[1].image_index=1],['unreadable row',x=>x.pages[0].unreadable_rows=1],['unprocessed photo',x=>x.pages[0].processed=false],['missing zero-price row',x=>x.sales_items.pop()],['row duplicated',x=>x.sales_items[1].row_index=1],['bad quantity arithmetic',x=>x.sales_items[0].quantity=4],['wrong gross',x=>x.gross_total=13],['wrong cash',x=>x.cash_total=6],['wrong tax summary',x=>x.tax_breakdown[0].vat=3],['wrong date',x=>x.date='2026-11-04'],['missing payment evidence',x=>x.printed_payment_lines=[]],['wrong Z',x=>x.z_number='1856'],['missing continuation',x=>x.pages[1].continues=true]
])test(name,()=>{const x=structuredClone(good);mutate(x);assert.ok(validate(x).errors.length);});
test('unnumbered last photo is included without inventing a printed number',()=>{const x=structuredClone(good);x.pages[1].printed_page=null;assert.equal(validate(x).errors.length,0);});
test('row tax discrepancy is a warning, never replaces printed taxes',()=>{const x=structuredClone(good);x.sales_items[0].tax_rate=10;assert.equal(validate(x).errors.length,0);assert.ok(validate(x).warnings.length);});
test('separate page reads retain all article rows and their sources',()=>{
 const summary=structuredClone(good);delete summary.pages;delete summary.sales_items;
 const first={...good.pages[0],sales_items:good.sales_items.map(({source_page,...row})=>row)};
 const last={...good.pages[1],sales_items:[]};
 const combined=combinePageReads(summary,[first,last]);
 assert.deepEqual(combined.sales_items,good.sales_items);
 assert.deepEqual(validate(combined),{errors:[],warnings:[]});
 assert.match(pageRowsPrompt(expected,1,2),/ausschließlich Foto 1/);
 assert.match(pageSummaryPrompt(expected,2),/Upload-Datum nicht verwenden/);
});
test('separate page reads with a lost row remain blocked',()=>{
 const summary=structuredClone(good);delete summary.pages;delete summary.sales_items;
 const first={...good.pages[0],sales_items:[good.sales_items[0]]};
 const combined=combinePageReads(summary,[first,{...good.pages[1],sales_items:[]}]);
 assert.ok(validate(combined).errors.some(x=>x.includes('Artikel fehlen')));
});
test('Z 1866: header, totals and payment pages remain distinct',()=>{
 const header={date:'2026-11-16',booking_from:'16.11.2026 10:31',booking_until:'16.11.2026 21:35',z_number:'1866'};
 const totals={gross_total:1581.10,net_total:1366.40,cash_total:1125.10,card_total:456,receipt_count:70,tax_breakdown:[{rate:10,gross:644.40,net:585.82,vat:58.58},{rate:20,gross:936.70,net:780.58,vat:156.12}]};
 const payment={printed_payment_lines:[{label:'BAR Rechnung',count:53,amount:1125.10},{label:'Kreditkarte',count:16,amount:456},{label:'Personal / Einladung mit 0',count:1,amount:0}]};
 const chosen=choosePaymentRead([{printed_payment_lines:[]},payment],totals.gross_total);
 const read=combineSummaryReads(header,totals,chosen);
 assert.equal(read.date,'2026-11-16');assert.equal(read.z_number,'1866');
 assert.deepEqual(reconcileFriedrichSummary(read,{gross_total:1581.10}),[]);
 assert.equal(read.cash_count+read.card_count+read.free_count,70);
 assert.equal(combineSummaryReads({...header,booking_until:'17.11.2026'},totals,payment).date,null);
 assert.equal(choosePaymentRead([{printed_payment_lines:[{label:'BAR Rechnung',count:53,amount:456}]},payment],1581.10).printed_payment_lines.length,0);
});
test('Z 1867: payments split across pages 2 and 3 are combined once',()=>{
 const totals={gross_total:1513.60,net_total:1304.31,cash_total:1088.70,card_total:424.90,receipt_count:79,tax_breakdown:[{rate:10,gross:567.30,net:515.73,vat:51.57},{rate:20,gross:946.30,net:788.58,vat:157.72}]};
 const last={printed_payment_lines:[{label:'Personal / Einladung mit 0',count:1,amount:0},{label:'Teilbetrag bar',count:0,amount:0}]};
 const middle={printed_payment_lines:[{label:'BAR Rechnung',count:63,amount:1088.70},{label:'Kreditkarte',count:15,amount:424.90}]};
 const header={date:'17.11.2026',booking_from:'17.11.2026 10:23',booking_until:'17.11.2026 22:19',z_number:'1867'};
 const read=combineSummaryReads(header,totals,choosePaymentRead([last,middle],totals.gross_total));
 assert.deepEqual(reconcileFriedrichSummary(read,{gross_total:1513.60}),[]);
 assert.equal(read.cash_count+read.card_count+read.free_count,read.receipt_count);
 assert.equal(read.printed_payment_lines.length,4);
 assert.equal(choosePaymentRead([last,{printed_payment_lines:[{label:'BAR Rechnung',count:63,amount:1088.70},{label:'Kreditkarte',count:15,amount:424.80}]}],1513.60).printed_payment_lines.length,0);
 assert.equal(choosePaymentRead([last,middle,{printed_payment_lines:[{label:'BAR Rechnung',count:63,amount:1088.60}]}],1513.60).printed_payment_lines.length,0);
});

const paymentRow=(label,count,amount=0)=>({label,count,amount});
const separateFree=[paymentRow('Werbung',2),paymentRow('Personal',3)];
test('separate advertising and staff labels preserved and reconciled as five free receipts',()=>{
 const rows=[paymentRow('BAR Rechnung',1,5),paymentRow('Kreditkarte',1,7),...separateFree];
 const chosen=choosePaymentRead([{printed_payment_lines:rows}],12);
 const breakdown=freeReceiptBreakdown(chosen.printed_payment_lines);
 assert.deepEqual(breakdown,{advertising_count:2,personnel_count:3,combined_count:null,total_count:5,classification:'separate',source:'printed_payment_lines'});
 const summary=combineSummaryReads({date:good.date,booking_from:good.date,booking_until:good.date,z_number:good.z_number},{...expected,receipt_count:7},chosen);
 assert.equal(summary.free_count,5);
 assert.equal(validatePages({...good,...summary,receipt_count:7},{...expected,receipt_count:7},2).errors.length,0);
});
test('combined Werbung Personal stays unallocated and is not split',()=>{
 assert.deepEqual(freeReceiptBreakdown([paymentRow('Werbung / Personal',5)]),{advertising_count:null,personnel_count:null,combined_count:5,total_count:5,classification:'combined',source:'printed_payment_lines'});
});
test('free lines on adjacent pages deduplicate when identical',()=>{
 const chosen=choosePaymentRead([{printed_payment_lines:[paymentRow('BAR Rechnung',1,5),paymentRow('Kreditkarte',1,7),paymentRow('Werbung',2)]},{printed_payment_lines:separateFree}],12);
 assert.equal(freeReceiptBreakdown(chosen.printed_payment_lines).total_count,5);
});
test('conflicting duplicate category or nonzero free amount or ambiguous subtotal rejected',()=>{
 const paid=[paymentRow('BAR Rechnung',1,5),paymentRow('Kreditkarte',1,7)];
 for(const extras of [[...separateFree,paymentRow('Werbung',4)],[paymentRow('Werbung',2,5)],[...separateFree,paymentRow('Werbung Personal',5)]])
  assert.deepEqual(choosePaymentRead([{printed_payment_lines:[...paid,...extras]}],12).printed_payment_lines,[]);
 assert.deepEqual(choosePaymentRead([{printed_payment_lines:[...paid,...separateFree]},{printed_payment_lines:[paymentRow('Werbung',4)]}],12).printed_payment_lines,[]);
});
test('monthly summary keeps unknown history and combined receipts separate',()=>{
 const totals=summarizeFreeReceiptCounts([{printed_payment_lines:separateFree,legacy_free:5},{printed_payment_lines:[paymentRow('Werbung Personal',4)]},{legacy_combined:2},{legacy_zero:3},{}]);
 assert.deepEqual(totals,{advertising:2,personnel:3,combined:6,unassigned:3,advertising_known:1,personnel_known:1,combined_known:2,unassigned_known:1,covered:4,missing:1,days:5});
});
test('missing and disagreeing historical records not invented',()=>{
 assert.deepEqual(summarizeFreeReceiptCounts([{printed_payment_lines:separateFree,legacy_free:8},{}]),{advertising:0,personnel:0,combined:0,unassigned:8,advertising_known:0,personnel_known:0,combined_known:0,unassigned_known:1,covered:1,missing:1,days:2});
});
