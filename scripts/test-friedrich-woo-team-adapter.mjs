import {test} from 'node:test';
import assert from 'node:assert/strict';
import {planAuthenticatedWooOrder} from '../friedrich-woo-team-adapter.mjs';
function sample(){return {id:123,number:'921',status:'processing',
  meta_data:[{key:'pickup_date',value:'2027-01-03'},{key:'pickup_time',value:'01:00 pm - 01:30 pm'}],
  line_items:[{name:'Lachs-Baguette',quantity:4,total:'20.80'},{name:'Kardinalschnitte',quantity:2}],
  billing:{email:'test@example.invalid'},total:'30'};}
test('requires complete authoritative order and strips unrelated data',()=>{
  const plan=planAuthenticatedWooOrder(sample());
  assert.deepEqual(plan,{action:'order',key:'order:921',details:{orderNumber:'921',positions:[{product:'Lachs-Baguette',quantity:4},{product:'Kardinalschnitte',quantity:2}]},pickup:{day:'2027-01-03',start:'13:00',end:'13:30',timeZone:'Europe/Vienna'}});
  for(const time of ['unbekannt','99:00','13:30 - 13:00','13:60']){
    const s=sample();s.meta_data[1].value=time;assert.equal(planAuthenticatedWooOrder(s).action,'review');}
  const bad=sample();bad.line_items[0].quantity='4';assert.equal(planAuthenticatedWooOrder(bad).action,'review');
});
test('ambiguous data, special hours, free-text notes and variations go to review',()=>{
  const s=sample();s.meta_data[0].value='2026-12-24';assert.equal(planAuthenticatedWooOrder(s).reason,'Feiertags-Abholung telefonisch abstimmen');
  const dupe=sample();dupe.meta_data.push(dupe.meta_data[1]);assert.equal(planAuthenticatedWooOrder(dupe).action,'review');
  const vari=sample();vari.line_items[0].variation_id=5;assert.equal(planAuthenticatedWooOrder(vari).action,'review');
  assert.equal(planAuthenticatedWooOrder({...sample(),customer_note:'Rückfrage'}).action,'review');
  assert.deepEqual(planAuthenticatedWooOrder({...sample(),status:'cancelled'}),{action:'withdraw',key:'order:921'});
});
