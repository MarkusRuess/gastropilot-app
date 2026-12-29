import {utmCampaignLink} from './utm.mjs';
export function mountUtm(getBrand){
 const $=id=>document.getElementById(id);
 const ids=['url','source','campaign','variant'];
 let latest=null;
 const value=id=>$('utm-'+id).value;
 function invalidate(){
  latest=null;$('utm-output').value='';$('utm-result').textContent='';$('utm-measurement').replaceChildren();$('utm-copy').disabled=true;$('utm-preflight').disabled=true;
  const source=value('source');$('utm-medium').textContent=source?'Medium: '+(source==='google'?'organic_local (Google-Unternehmensprofil)':'organic_social (organischer Social-Beitrag)'):'';
 }
 function changedDraft(){$('utm-partner').checked=false;invalidate();}
 for(const id of ids){const el=$('utm-'+id);el.addEventListener(el.tagName==='SELECT'?'change':'input',changedDraft);}
 $('utm-partner').addEventListener('change',invalidate);
 $('utm-use-campaign').addEventListener('click',()=>{$('utm-url').value=$('campaign-url').value;changedDraft();$('utm-url').focus();});
 $('utm-generate').addEventListener('click',()=>{
  invalidate();
  const report=utmCampaignLink({brand:getBrand(),url:value('url'),source:value('source'),campaign:value('campaign'),variant:value('variant'),partnerApproved:$('utm-partner').checked});
  if(!report.ok){$('utm-result').textContent='Nicht erstellt: '+report.error;return;}
  latest=report;$('utm-output').value=report.link;
  $('utm-result').textContent='Link erstellt · '+report.source+' / '+report.medium+' · '+report.campaign+(report.variant?' / '+report.variant:'')+(report.crossBrand?' · bestätigte Partnerkampagne':'');
  if(report.preservedTracking.length)$('utm-result').textContent+=' · kompatible vorhandene UTM beibehalten';
  $('utm-copy').disabled=false;$('utm-preflight').disabled=false;
  const out=$('utm-measurement');
  function p(v){const line=document.createElement('p');line.textContent=v;out.append(line);}
  p('Messplan: nach 24 Stunden und 7 Tagen separat prüfen.');
  const ul=document.createElement('ul');for(const metric of report.measurement.metrics){const li=document.createElement('li');li.textContent=metric;ul.append(li)}out.append(ul);
  p(report.measurement.note);p(report.next);
 });
 $('utm-copy').addEventListener('click',()=>{if(latest){$('utm-output').focus();$('utm-output').select();}});
 $('utm-preflight').addEventListener('click',()=>{
  if(!latest)return;const field=$('preflight-url'),cta=$('preflight-cta-type');
  cta.value='link';cta.dispatchEvent(new Event('change'));
  field.value=latest.link;field.dispatchEvent(new Event('input'));
  // Old confirmations have been invalidated; the exact new link and any partner
  // evidence require an actual check again. No change to existing published content.
  field.focus();
 });
 return {reset(){for(const id of ids){const el=$('utm-'+id);if(el.tagName==='SELECT')el.selectedIndex=0;else el.value='';}$('utm-partner').checked=false;invalidate();}};
}
