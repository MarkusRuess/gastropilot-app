import {test} from 'node:test';
import assert from 'node:assert/strict';
import {utmCampaignLink,UTM_SOURCES} from './utm.mjs';
const approved=()=>({brand:'judith',source:'instagram',url:'https://judithwalli.at/hochzeitstorten-planer/',campaign:'Hochzeitstorten Planer 2027',variant:'Hook A'});
test('clean approved URL uses stable readable UTM and variant',()=>{
 const r=utmCampaignLink(approved());assert.equal(r.ok,true);
 assert.equal(r.link,'https://judithwalli.at/hochzeitstorten-planer/?utm_source=instagram&utm_medium=organic_social&utm_campaign=hochzeitstorten-planer-2027&utm_content=hook-a');
 assert.deepEqual(r.measurement.windowsHours,[24,168]);
});
test('all supported sources use correct organic medium, no optional variant invented',()=>{
 for(const source of UTM_SOURCES){const r=utmCampaignLink({...approved(),source,variant:''});assert.equal(r.ok,true);assert.equal(r.medium,source==='google'?'organic_local':'organic_social');assert.equal(new URL(r.link).searchParams.has('utm_content'),false);}
});
test('preserves existing raw query encoding, duplicate ordinary keys and fragment',()=>{
 const url='https://www.judithwalli.at/silvestergebaeck-baden/?category=Gl%C3%BCck%20und%20mehr&ref=a%2Fb&filter=one&filter=two#bestellen';
 const r=utmCampaignLink({...approved(),url,campaign:'Silvester – Glücksfische 2026',variant:'Motiv B'});
 assert.equal(r.link,url.replace('#bestellen','&utm_source=instagram&utm_medium=organic_social&utm_campaign=silvester-gluecksfische-2026&utm_content=motiv-b#bestellen'));
});
test('compatible existing UTM preserved, generation idempotent and existing variant retained when absent',()=>{
 const x=approved(),r=utmCampaignLink(x),again=utmCampaignLink({...x,url:r.link,variant:''});
 assert.equal(again.link,r.link);assert.deepEqual(again.added,[]);assert.equal(again.variant,'hook-a');
 const r2=utmCampaignLink({...x,url:'https://judithwalli.at/?utm_source=instagram&utm_term=hochzeit#planer'});assert.equal(r2.ok,true);assert.equal(new URL(r2.link).searchParams.get('utm_term'),'hochzeit');
});
test('conflicting, duplicated or unknown tracking never overwritten',()=>{
 for(const query of ['utm_source=facebook','utm_campaign=andere','utm_medium=paid','utm_content=hook-b','utm_source=instagram&utm_source=instagram','UTM_source=instagram','utm_custom=abc']){
  const r=utmCampaignLink({...approved(),url:'https://judithwalli.at/?'+query});assert.equal(r.ok,false);assert.equal(r.link,null);
 }
});
test('known, explicit cross-brand partner or shared Genusswelt allowed; unknown external never modified',()=>{
 for(const url of ['https://judithwalli.at/hochzeitstorten-planer/','https://genussweltbaden.at/']){
  const r=utmCampaignLink({...approved(),brand:'friedrich',url});assert.equal(r.code,'partner');
  const withPartner=utmCampaignLink({...approved(),brand:'friedrich',url,partnerApproved:true});assert.equal(withPartner.ok,true);assert.equal(withPartner.crossBrand,true);
 }
 for(const url of ['https://example.com/','https://judithwalli.at.evil.com/','https://bad.judithwalli.at/'])assert.equal(utmCampaignLink({...approved(),url,partnerApproved:true}).code,'url.foreign');
});
test('malformed, non-HTTPS, userinfo, nondefault ports and nonmarketing paths rejected',()=>{
 for(const url of ['','not-a-url','http://judithwalli.at/','javascript:alert(1)','https://user:pass@judithwalli.at/','https://judithwalli.at:8080/','https://judithwalli.at/my-account/','https://judithwalli.at/wp-admin/','https://judithwalli.at/checkout/order-received/1','https://judithwalli.at/?add-to-cart=123']){
  const r=utmCampaignLink({...approved(),url});assert.equal(r.ok,false);assert.equal(r.link,null);
 }
});
test('personal or signed parameters rejected rather than removed',()=>{
 for(const url of ['https://judithwalli.at/?email=test%40example.com','https://judithwalli.at/?foo=test%40example.com','https://judithwalli.at/?session_token=123','https://judithwalli.at/?signature=xyz','https://judithwalli.at/#token=abc','https://judithwalli.at/?redirect_uri=https%3A%2F%2Fexample.com']){
  assert.equal(utmCampaignLink({...approved(),url}).code,'url.private');
 }
 assert.equal(utmCampaignLink({...approved(),campaign:'test@example.com'}).code,'private.label');
 assert.equal(utmCampaignLink({...approved(),variant:'+43 664 1234567'}).code,'private.label');
});
test('unknown brand, incorrect medium and empty/invalid tracking labels blocked',()=>{
 for(const patch of [{brand:'unknown'},{source:'linkedin'},{medium:'paid'},{campaign:''},{campaign:'**'},{variant:'**'}])assert.equal(utmCampaignLink({...approved(),...patch}).ok,false);
});
test('never accepts a truthy nonboolean partner attestation',()=>{assert.equal(utmCampaignLink({...approved(),brand:'markus',partnerApproved:'true'}).code,'partner');});
