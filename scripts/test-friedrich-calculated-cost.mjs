import test from 'node:test';
import assert from 'node:assert/strict';
import {calculatedFriedrichCost as calc} from '../friedrich-calculated-cost.mjs';
function data(){
 return {month:'2026-12',costs:[{article_name:'Lachs-Baguette',cost_net:'2.40'}],
  sales:[{closing_date:'2026-12-01',article_name:' Lachs-Baguette ',quantity:'5',gross_amount:'60'},{closing_date:'2026-12-01',article_name:'Lachs-Baguette',quantity:-1,gross_amount:-12}],
  closings:[{closing_date:'2026-12-01',gross_amount:48,net_amount:40}],invoiceGross:999,purchaseGross:999};
}
test('sold quantities x unit costs divided by checked POS net; invoices and purchases excluded',()=>{
 assert.deepEqual(calc(data()),{state:'ready',percent:24});
});
test('never shows an incomplete denominator or a partial percentage as the month total',()=>{
 let d=data();d.costs=[];assert.deepEqual(calc(d),{state:'recipes_missing'});
 d=data();d.costs.push({article_name:'Lachs-Baguette',cost_net:7});assert.equal(calc(d).state,'recipes_missing');
 d=data();d.closings[0].gross_amount=72;assert.equal(calc(d).state,'sales_missing');
 d=data();d.closings[0].net_amount=null;assert.equal(calc(d).state,'sales_missing');
 d=data();d.closings.push({closing_date:'2026-12-04',gross_amount:40,net_amount:36});assert.equal(calc(d).state,'sales_missing');
 d=data();d.closings.push({...d.closings[0]});assert.equal(calc(d).state,'sales_missing');
});
