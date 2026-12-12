import test from 'node:test';
import assert from 'node:assert/strict';
import {reviewPaperOrder} from '../friedrich-ai/paper-order-review.mjs';

const box={product:'Friedrich Box (10 gemischte Brötchen)',quantity:19};
const clear={date:'2026-12-18',time:'10:30',name:'Anna Muster',phone:'0664 00000001',phoneSource:'customer',completePhoto:true,positions:[box]};
const confirm={confirmed:true};
test('clear 19 boxes are exactly one position; review never saves without confirmation',()=>{
  assert.equal(reviewPaperOrder(clear).payload,null);
  assert.deepEqual(reviewPaperOrder(clear,confirm).payload,{
    p_pickup:'2026-12-18T10:30',p_name:'Anna Muster',p_phone:'066400000001',p_positions:[box],
  });
});
for(const [title,patch] of [
  ['quantity ambiguous between 13, 18 and 19',{positions:[{...box,needsReview:true}]}],
  ['missing date at cropped bottom',{date:null,completePhoto:false}],
  ['printed phone is not a customer phone',{phoneSource:'printed'}],
  ['impossible date',{date:'2026-02-31'}],
  ['duplicate product mapping',{positions:[box,box]}],
  ['non-integer quantity',{positions:[{...box,quantity:19.1}]}],
  ['no detected quantities',{positions:[]}],
]) test(title,()=>{
  const result=reviewPaperOrder({...clear,...patch},confirm);
  assert.equal(result.payload,null);
  assert.ok(result.issues.length);
});
