import test from 'node:test';
import assert from 'node:assert/strict';
import {whatsappInquiryDraft,whatsappReplyDraft} from './whatsapp-inquiry.mjs';
test('explicit fields are transferred; offer price and confirmation never guessed',()=>{
 const r=whatsappInquiryDraft('Name: Testperson\nTelefon: +43 123 456 789\nTermin: 18.01.2027\nAnlass: Geburtstag\nPersonen: 25\nAnzahl Torten: 2\nBudget 180 €');
 assert.equal(r.name,'Testperson');assert.equal(r.phone,'+43 123 456 789');assert.equal(r.date,'2027-01-18');assert.equal(r.portions,'25');assert.equal(r.quantity,'2');assert.equal(r.price,'');assert.equal(r.missing.length,0);assert.match(r.details,/noch nicht bestätigt/);
});
test('unstructured requests remain verbatim and uncertain values are not guessed',()=>{
 const r=whatsappInquiryDraft('Hallo, ich hätte gern 30 Portionen am Samstag. 500 €?');
 assert.equal(r.name,'');assert.equal(r.date,'');assert.equal(r.portions,'');assert.equal(r.quantity,'1');assert.equal(r.price,'');assert.match(r.details,/30 Portionen/);assert.deepEqual(r.missing,['Name','Abhol-/Liefertermin','Kontakt']);
});
test('invalid and contradictory dates, emails, phone numbers are not accepted',()=>{
 assert.equal(whatsappInquiryDraft('Termin: 31.02.2027\nTelefon: unbekannt\nEmail: test').date,'');
 assert.equal(whatsappInquiryDraft('Termin: 01.01.2027\nTermin: 02.01.2027').date,'');
 assert.equal(whatsappInquiryDraft('Telefon: unbekannt').phone,'');
 assert.equal(whatsappInquiryDraft('Email: test').email,'');
});
test('refuse empty or overlong copied chats',()=>{assert.throws(()=>whatsappInquiryDraft(' '));assert.throws(()=>whatsappInquiryDraft('x'.repeat(3801)))});
test('reply is a nonbinding draft and does not invent price or timing',()=>{assert.match(whatsappReplyDraft({}),/Welchen Abhol-/);assert.doesNotMatch(whatsappReplyDraft({date:'2027-01-18'}),/Welchen Abhol-/);assert.match(whatsappReplyDraft({}),/unverbindlichen/);assert.doesNotMatch(whatsappReplyDraft({price:500}),/500/)});
