import test from 'node:test';
import assert from 'node:assert/strict';
import {createHmac} from 'node:crypto';
import {createWooHandler} from '../supabase/functions/friedrich-woo-orders/handler.mjs';
const secret='fixture-key-only-not-for-production-00000000000000';
const order={id:1234,number:'1234',status:'processing',date_modified_gmt:'2026-12-10T12:15:00',
  meta_data:[{key:'pickup_date',value:'2027-01-03'},{key:'pickup_time',value:'13:00 - 13:15'}],
  line_items:[{name:'Lachs-Baguette',quantity:4},{name:'Kardinalschnitte',quantity:2}],
  billing:{email:'test@example.invalid'},total:'30'};
function make(data,{topic='order.created',domain='https://dasfriedrich.at/',bad=false}={}){
  const body=JSON.stringify(data),signature=createHmac('sha256',bad?secret+'x':secret).update(body).digest('base64');
  return new Request('https://fixture.invalid',{method:'POST',headers:{'X-WC-Webhook-Source':domain,'X-WC-Webhook-Topic':topic,'X-WC-Webhook-Signature':signature},body});
}
test('checks source and HMAC before forwarding only exact pickup facts',async()=>{
  const results=[];const handle=createWooHandler({secret,store:async o=>{results.push(o);return o.kind;}});
  assert.equal((await handle(make(order,{bad:true}))).status,401);
  assert.equal((await handle(make(order,{domain:'https://else.invalid/'}))).status,401);
  assert.equal((await handle(make(order,{topic:'order.deleted'}))).status,401);
  assert.equal(results.length,0);
  assert.equal((await handle(make(order))).status,200);
  assert.deepEqual(results,[{order_id:1234,number:'1234',modified:'2026-12-10T12:15:00Z',kind:'order',day:'2027-01-03',start:'13:00',end:'13:15',
    positions:[{product:'Lachs-Baguette',quantity:4},{product:'Kardinalschnitte',quantity:2}]}]);
});
test('incomplete and holidays go to review, cancellations do not add a card',async()=>{
  const results=[];const handle=createWooHandler({secret,store:async o=>{results.push(o);return o.kind;}});
  await handle(make({...order,meta_data:[]}));
  await handle(make({...order,meta_data:[{key:'pickup_date',value:'2026-12-24'},order.meta_data[1]]}));
  await handle(make({...order,status:'cancelled',line_items:[]},{topic:'order.updated'}));
  assert.deepEqual(results.map(x=>[x.kind,x.reason]),[['review','Abholung nicht eindeutig'],['review','Feiertags-Abholung telefonisch abstimmen'],['withdraw',undefined]]);
  assert.ok(results.every(x=>!Object.hasOwn(x,'positions')));
});
