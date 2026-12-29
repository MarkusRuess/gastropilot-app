import {PREFLIGHT_EVIDENCE,preflight} from './preflight.mjs';
export function mountPreflight(getBrand){
 const $=id=>document.getElementById(id);
 const ids=['platform','account','format','kind','hook','caption','cta','cta-type','url','goal','test-mode','variable','control','variant','backlinks','backlink-note','advisory-note'];
 const evidenceRoot=$('preflight-evidence');evidenceRoot.replaceChildren();
 const labels={...PREFLIGHT_EVIDENCE,nativeAdLabel:'Native Werbekennzeichnung im konkreten Beitrag nachgewiesen (wenn Text nicht gekennzeichnet ist).',testComparable:'Testvarianten auf gleiche Bedingungen und genau eine Variable geprüft.',advisoriesReviewed:'Alle verbleibenden redaktionellen Hinweise gelesen und mit kurzer Begründung bewusst beurteilt.'};
 for(const [key,text] of Object.entries(labels)){
  const label=document.createElement('label');label.className='check';const box=document.createElement('input');box.type='checkbox';box.id='preflight-evidence-'+key;label.append(box,document.createTextNode(text));evidenceRoot.append(label);
 }
 function evidence(){return Object.fromEntries(Object.keys(labels).map(k=>[k,$('preflight-evidence-'+k).checked]));}
 function data(){
  const v=id=>$('preflight-'+id).value;
  return {brand:getBrand(),platform:v('platform'),account:v('account'),format:v('format'),kind:v('kind'),hook:v('hook'),caption:v('caption'),cta:v('cta'),ctaType:v('cta-type'),url:v('url'),goal:v('goal'),newFormat:$('preflight-new-format').checked,testMode:v('test-mode'),testVariable:v('variable'),control:v('control'),variant:v('variant'),backlinkReview:v('backlinks'),backlinkNote:v('backlink-note'),advisoryNote:v('advisory-note'),editorial:[...$('editorial-checks').querySelectorAll('input')].map(e=>e.checked),evidence:evidence()};
 }
 let latest;
 function run(){
  latest=preflight(data());const out=$('preflight-details');out.replaceChildren();
  $('preflight-status').textContent=latest.status==='BLOCKED'?'GESPERRT – '+latest.blockers.length+' Pflichtpunkte offen':latest.status==='REVIEW'?'HINWEISE – '+latest.advisories.length+' redaktionelle Punkte prüfen':'VORBEREITET – Pflichtpunkte erfüllt, Hinweise geprüft; keine automatische Veröffentlichung';
  const info=document.createElement('p');info.textContent='Hook: '+latest.hook.score+'/100 · '+latest.hook.seconds+' Sekunden · Caption: '+latest.caption.hashtags+' Hashtags · '+latest.editorial.done+'/'+latest.editorial.total+' Redaktionsschritte';out.append(info);
  for(const [heading,items] of [['Pflichtpunkte',latest.blockers],['Hinweise',latest.advisories]]){
   if(!items.length)continue;
   const h=document.createElement('h4');h.textContent=heading;out.append(h);const ul=document.createElement('ul');
   for(const issue of items){const li=document.createElement('li');li.textContent=issue.message;ul.append(li)}out.append(ul);
  }
  $('preflight-json').hidden=true;$('preflight-json').value='';
 }
 function invalidate(){
  for(const box of evidenceRoot.querySelectorAll('input'))box.checked=false;
  for(const box of $('editorial-checks').querySelectorAll('input')){if(box.checked){box.checked=false;box.dispatchEvent(new Event('change'));}}
  run();
 }
 for(const id of ids){const el=$('preflight-'+id);el.addEventListener(el.tagName==='SELECT'?'change':'input',invalidate);}
 $('preflight-new-format').addEventListener('change',invalidate);
 evidenceRoot.addEventListener('change',run);
 // The editorial container survives account switches; delegation sees rebuilt checkboxes.
 $('editorial-checks').addEventListener('change',run);
 $('preflight-use-draft').addEventListener('click',()=>{$('preflight-hook').value=$('hook').value;$('preflight-caption').value=$('caption').value;invalidate();});
 $('preflight-export').addEventListener('click',()=>{run();const el=$('preflight-json');el.value=JSON.stringify(latest,null,2);el.hidden=false;el.focus();el.select();});
 return {reset(){for(const id of ids){const el=$('preflight-'+id);if(el.tagName==='SELECT')el.selectedIndex=0;else el.value='';}$('preflight-new-format').checked=false;invalidate();},run};
}
