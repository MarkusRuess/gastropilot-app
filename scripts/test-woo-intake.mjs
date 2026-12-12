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
test('private contact is forwarded only after verified ingestion, separately from the team payload',async()=>{
  let feed=[],contacts=[];
  const handle=createWooHandler({secret,store:async state=>{feed.push(state);return 'order';},storeContact:async state=>contacts.push(state)});
  const sample={...order,billing:{first_name:'Test',last_name:'Kontakt',phone:'+43 1234567',email:'keep-out@example.invalid',address_1:'keep-out'}};
  assert.equal((await handle(make(sample,{bad:true}))).status,401);
  assert.equal(contacts.length,0);
  assert.equal((await handle(make(sample))).status,200);
  assert.equal(JSON.stringify(feed).includes('Kontakt'),false);
  assert.deepEqual(contacts,[{p_order_id:1234,p_number:'1234',p_source_modified:'2026-12-10T12:15:00Z',p_customer_name:'Test Kontakt',p_customer_phone:'+43 1234567'}]);
});
test('shop amount adds line tax, preserves order total, and sends only selected order fields',async()=>{
  let details;
  const handle=createWooHandler({secret,store:async()=> 'order',storeDisplay:async state=>{details=state.p_details;}});
  const sample={...order,currency:'EUR',total:'30.50',payment_method:'cod',billing:{address_1:'Teststraße 1',postcode:'2500',city:'Baden',email:'keep-out@example.invalid'},
    line_items:order.line_items.map(l=>({...l,total:'10.00',total_tax:'2.00'}))};
  assert.equal((await handle(make(sample))).status,200);
  assert.equal(details.total,3050);
  assert.equal(details.items[0].price,1200);
  assert.equal(details.address,'Teststraße 1, 2500 Baden');
  assert.equal('email' in details,false);
});

test('imports fixed Germanized 4.2.1 catalogue metadata without changing quantities or exposing it',async()=>{
  const results=[];const handle=createWooHandler({secret,store:async o=>{results.push(o);return o.kind;}});
  const fields={_unit:'',_unit_base:'',_unit_product:'',_unit_price_raw:'0.00',
    _unit_price_subtotal_raw:'0',_unit_price_net_raw:'0',_unit_price_subtotal_net_raw:'0',
    _item_desc:'',_defect_description:'',_delivery_time:'<span>Abholung</span>',_min_age:'0',
    _guarantee_length:0,_garan_label_manufacturer_name:'',_garan_label_model_id:''};
  const items=order.line_items.map(l=>({...l,variation_id:0,meta_data:Object.entries(fields).map(([key,value])=>({key,value}))}));
  items[0].meta_data.push({key:'_reduced_stock',value:'4'});
  assert.equal((await handle(make({...order,line_items:items}))).status,200);
  assert.equal(results[0].kind,'order');
  assert.deepEqual(results[0].positions,[{product:'Lachs-Baguette',quantity:4},{product:'Kardinalschnitte',quantity:2}]);
  assert.equal(results[0].start,'13:00');
  assert.equal(results[0].end,'13:15');
  assert.equal(JSON.stringify(results).includes('span'),false);
});
test('unknown, nonempty special and malformed metadata still need review',async()=>{
  const results=[];const handle=createWooHandler({secret,store:async o=>{results.push(o);return o.kind;}});
  const good={key:'_unit',value:''};
  for(const change of [
    {meta_data:[good,{key:'Brot',value:'Vollkorn'}]},
    {meta_data:[good,{key:'_custom_kitchen_note',value:'keine Nüsse'}]},
    {meta_data:[good,{key:'_item_desc',value:'Option bitte beachten'}]},
    {meta_data:[good,{key:'_min_age',value:'18'}]},
    {meta_data:[good,{key:'_reduced_stock',value:1}]},
    {meta_data:[good,{key:'_deposit_amount',value:1}]},
    {meta_data:[good,good]}, {meta_data:[{key:'_unit',value:{nested:true}}]},
    {meta_data:{key:'Brot',value:'Vollkorn'}}, {variation_id:4,meta_data:[good]}
  ]){
    const sample={...order,line_items:[{...order.line_items[0],...change}]};
    assert.equal((await handle(make(sample))).status,200);
  }
  await handle(make({...order,customer_note:'Bitte getrennt verpacken'}));
  assert.equal(results.length,11);
  assert.ok(results.slice(0,-1).every(x=>x.kind==='review'&&x.reason==='Variante oder Zusatzangabe prüfen'&&!x.positions));
  assert.equal(results.at(-1).reason,'Bestellhinweis prüfen');
});
