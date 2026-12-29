import {test} from 'node:test';
import assert from 'node:assert/strict';
import {preflight,PREFLIGHT_EVIDENCE} from './preflight.mjs';
import {BRANDS} from './core.mjs';
const approved=()=>({brand:'judith',platform:'Instagram',account:'@judithunddietorten',format:'reel',kind:'advertising',hook:'Baden: Glück kann man verschenken 🍀',caption:'Eigenwerbung | Glücksbringer in Baden entdecken: https://judithwalli.at/silvestergebaeck-baden/',cta:'Glücksbringer entdecken',ctaType:'link',url:'https://judithwalli.at/silvestergebaeck-baden/',goal:'Bestätigte Bestellungen',editorial:Array(8).fill(true),evidence:Object.fromEntries(Object.keys(PREFLIGHT_EVIDENCE).map(k=>[k,true])),backlinkReview:'not-applicable',testMode:'none'});
test('confirmed draft passes the deterministic gate without publishing',()=>{
 const r=preflight(approved());assert.equal(r.status,'READY');assert.equal(r.mayProceed,true);assert.equal(r.hook.score,100);
 assert.deepEqual(r.measurement.windowsHours,[24,168]);assert.equal(r.blockers.length,0);assert.equal(r.advisories.length,0);
});
test('all known brands remain individually selectable, unknown brand blocked',()=>{
 for(const key of Object.keys(BRANDS))assert.equal(preflight({...approved(),brand:key,account:BRANDS[key].handle}).status,'READY');
 assert.equal(preflight({...approved(),brand:'unknown'}).mayProceed,false);
});
test('missing and non-boolean evidence fails closed',()=>{
 for(const key of ['account','facts','rights','disclosure','visual','cta','approval','link']){
  const x=approved();x.evidence[key]='true';const r=preflight(x);assert.equal(r.status,'BLOCKED');assert.ok(r.blockers.some(i=>i.code==='evidence.'+key));
 }
});
test('missing exact destination, inactive link and unsafe links block',()=>{
 assert.equal(preflight({...approved(),account:''}).mayProceed,false);
 for(const url of ['', 'http://example.test','javascript:alert(1)','https://user:pass@example.com','https://localhost/'])assert.equal(preflight({...approved(),url}).mayProceed,false);
});
test('offline CTA does not require a fictitious website',()=>{
 const x=approved();x.ctaType='offline';x.url='';x.evidence.link=false;assert.equal(preflight(x).status,'READY');
});
test('missing disclosure or guarantee fails closed',()=>{
 const x=approved();x.caption='Glücksbringer bestellen';assert.equal(preflight(x).status,'BLOCKED');
 x.caption='Eigenwerbung | garantiert viral – bestellen';assert.equal(preflight(x).status,'BLOCKED');
});
test('editorial and SEO heuristic warnings are marked REVIEW rather than auto-approved',()=>{
 const x=approved();x.hook='Hallo, willkommen bei unserer besonders langen allgemeinen Vorstellung aus Baden';x.editorial=[];x.backlinkReview='pending';const r=preflight(x);
 assert.equal(r.status,'REVIEW');assert.equal(r.mayProceed,false);assert.ok(r.advisories.some(i=>i.code==='seo.backlinks'));assert.ok(r.advisories.some(i=>i.code==='editorial.incomplete'));
});
test('native trials require compatible platform, explicit eligibility and one variable',()=>{
 const x=approved();x.testMode='native-trial';x.testVariable='hook';x.control='Hook A';x.variant='Hook B';x.evidence.testComparable=true;
 assert.equal(preflight(x).status,'READY');
 assert.equal(preflight({...x,platform:'TikTok'}).mayProceed,false);
 assert.equal(preflight({...x,testVariable:['hook','caption']}).mayProceed,false);
 assert.equal(preflight({...x,variant:'Hook A'}).mayProceed,false);
 assert.equal(preflight({...x,evidence:{...x.evidence,trial:false}}).mayProceed,false);
});
test('A/B plans are not presented as native trial publications',()=>{
 const x=approved();x.testMode='ab-plan';x.testVariable='cover';x.control='Cover A';x.variant='Cover B';x.evidence.testComparable=true;
 assert.equal(preflight(x).status,'REVIEW');assert.ok(preflight(x).advisories.some(i=>i.code==='test.not-native'));
});
test('empty draft never passes',()=>{for(const x of [undefined,null,{},[], 'x'])assert.equal(preflight(x).mayProceed,false);});

test('advisory review must be explicit and include a reason',()=>{const x=approved();x.backlinkReview='pending';x.evidence.advisoriesReviewed=true;assert.equal(preflight(x).status,'REVIEW');x.advisoryNote='Backlink-Prüfung erfolgt separat im Wochencheck.';assert.equal(preflight(x).status,'READY');assert.ok(preflight(x).advisories.length);});

test('recognized cross-brand handles and websites are blocked even if checkbox is set',()=>{for(const account of ['@judithunddietorten','https://instagram.com/judithunddietorten/','https://judithwalli.at/']){const r=preflight({...approved(),brand:'friedrich',account});assert.equal(r.status,'BLOCKED');assert.ok(r.blockers.some(x=>x.code==='destination.mismatch'));}});

test('approved partner campaign may link Judith from correct Friedrich account; wrong identity never allowed',()=>{const x={...approved(),brand:'friedrich',account:'@_dasfriedrich'};x.evidence.partner=true;assert.equal(preflight(x).status,'READY');x.evidence.partner=false;assert.ok(preflight(x).blockers.some(i=>i.code==='evidence.partner'));x.evidence.partner=true;x.account='@judithunddietorten';assert.ok(preflight(x).blockers.some(i=>i.code==='destination.mismatch'));});
