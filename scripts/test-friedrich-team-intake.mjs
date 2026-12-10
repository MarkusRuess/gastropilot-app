import test from 'node:test';
import assert from 'node:assert/strict';
import {previewFriedrichTeamMessage as preview} from '../friedrich-team-intake.mjs';

const mail=(subject, extra={})=>({mailbox:'pilot-eingang@dasfriedrich.at',
  folder:'INBOX',uid:18,uidValidity:2,subject,...extra});
const orderMail=mail('[Das Friedrich Baden]: Du hast eine neue Bestellung: Nr. 999999',
  {body:'99 Produkte. Ungeprüfter Inhalt.'});
const woo={id:81,number:'999999',status:'processing',pickupAt:'2026-12-11T11:30:00+01:00',
  billing:{email:'test@example.invalid'},line_items:[
    {name:'Brötchen',quantity:7,variant:'Gemischt',personalEmail:'test@example.invalid'},
    {name:'Mozzarella-Baguette',quantity:2,productionNote:'Ohne Zwiebel'}]};
test('mail to team: canonical shop quantities and only operational fields',()=>{
  assert.deepEqual(preview(orderMail,{wooOrder:woo}),{type:'team',card:{
    kind:'order',key:'woo:81',orderNumber:'999999',pickupAt:woo.pickupAt,status:'open',
    positions:[{product:'Brötchen',quantity:7,variant:'Gemischt'},
      {product:'Mozzarella-Baguette',quantity:2,note:'Ohne Zwiebel'}]}});
});
test('incomplete, invalid, cancelled or different orders cannot reach the team',()=>{
  for(const override of [{pickupAt:null},{pickupAt:'2026-02-31T11:30Z'},
    {number:'999998'},{status:'cancelled'},{line_items:[{name:'Brötchen',quantity:'7'}]}])
    assert.equal(preview(orderMail,{wooOrder:{...woo,...override}}).type,'review');
  assert.equal(preview(orderMail).type,'review');
  assert.equal(preview({...orderMail,uid:19},{wooOrder:woo,seenTeamKeys:new Set(['woo:81'])}).type,'duplicate');
});
test('only reviewed reservation essentials, always a request, never a confirmation',()=>{
  const reservation={verified:true,arrivalAt:'2026-12-11T18:00+01:00',guests:4,phone:'000-test'};
  assert.deepEqual(preview(mail('Tischreservierung'),{reservation}),{type:'team',card:{
    kind:'reservation_request',key:'reservation:INBOX:2:18',arrivalAt:reservation.arrivalAt,
    guests:4,status:'open'}});
  assert.equal(preview(mail('Tischreservierung'),{reservation:{...reservation,verified:false}}).type,'review');
  assert.equal(preview(mail('Tischreservierung'),{reservation:{...reservation,guests:null}}).type,'review');
});
test('foreign mail and invoices never enter the team feed',()=>{
  assert.deepEqual(preview({...orderMail,mailbox:'office@judithwalli.at'},{wooOrder:woo}),{type:'ignored'});
  assert.equal(preview(mail('Rechnung Dezember',{attachments:[
    {filename:'rechnung.pdf',mimeType:'application/pdf'}]})).type,'review');
});
