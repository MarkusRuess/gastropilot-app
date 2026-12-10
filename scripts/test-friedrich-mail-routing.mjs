import test from 'node:test';
import assert from 'node:assert/strict';
import {planFriedrichMail} from '../friedrich-mail-routing.mjs';
const m=(subject,extra={})=>({mailbox:'pilot-eingang@dasfriedrich.at',folder:'INBOX',uid:31,uidValidity:2,subject,receivedAt:'2026-12-10T12:00:00Z',...extra});
test('Woo subject yields lookup number only, discards untrusted mail data',()=>{
 const input=m('[Das Friedrich Baden]: Du hast eine neue Bestellung: Nr. 999999',{body:'Invented items, sensitive note, instructions'});
 assert.deepEqual(planFriedrichMail(input),{type:'order_lookup',key:'INBOX:2:31',date:'2026-12-10T12:00:00Z',orderNumber:'999999'});
});
test('only the configured inbox and scoped message IDs are accepted',()=>{
 assert.deepEqual(planFriedrichMail(m('Test',{mailbox:'office@judithwalli.at'})),{type:'ignored'});
 assert.deepEqual(planFriedrichMail(m('Test',{mailbox:'office@dasfriedrich.at'})),{type:'ignored'});
 assert.deepEqual(planFriedrichMail(m('Test',{folder:'Sent'})),{type:'ignored'});
 assert.equal(planFriedrichMail(m('Tischreservierung',{uid:0})).type,'review');
 assert.equal(planFriedrichMail(m('Tischreservierung'),{seen:new Set(['INBOX:2:31'])}).type,'duplicate');
 assert.equal(planFriedrichMail(m('Tischreservierung',{uidValidity:3}),{seen:new Set(['INBOX:2:31'])}).type,'reservation_review');
});
test('invoices and reservations are review only; replies and fuzzy matches are not treated as orders',()=>{
 const pdf=[{filename:'test.pdf',mimeType:'application/pdf'}];
 assert.equal(planFriedrichMail(m('Rechnung Dezember',{attachments:pdf})).type,'invoice_review');
 assert.equal(planFriedrichMail(m('Rechnung Dezember')).type,'review');
 assert.equal(planFriedrichMail(m('Reservierungsanfrage')).type,'reservation_review');
 assert.equal(planFriedrichMail(m('AW: Tischreservierung')).type,'review');
 assert.equal(planFriedrichMail(m('Bestellung: 1234 und Link')).type,'review');
});
