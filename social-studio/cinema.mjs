import {BRANDS,createPlan} from './cinema-core.mjs';
import {prepareGrokVideoPlan} from './grok-video-preflight.mjs';
const $=id=>document.getElementById(id);
let brand=new URLSearchParams(location.search).get('konto');
if(Object.hasOwn(BRANDS,brand))$('brand').value=brand;
function setMode(){if(['baden1986','dynastie'].includes($('brand').value))$('mode').value='fiction';else $('mode').value='commercial';$('back').href='./?konto='+encodeURIComponent($('brand').value==='baden1986'?'markus':$('brand').value);}
setMode();
let imageUrl=null;
$('photo').addEventListener('change',()=>{
 if(imageUrl){URL.revokeObjectURL(imageUrl);imageUrl=null;}
 $('photo-preview').hidden=true;$('photo-preview').removeAttribute('src');$('photo-status').textContent='';
 const file=$('photo').files[0];if(!file)return;
 if(!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>20*1024*1024){$('photo-status').textContent='Bitte JPG, PNG oder WebP bis 20 MB auswählen.';$('photo').value='';return;}
 imageUrl=URL.createObjectURL(file);$('photo-preview').src=imageUrl;$('photo-preview').hidden=false;
 $('photo-status').textContent='Foto lokal geladen. Bitte im Feld darunter die entscheidenden Details beschreiben.';
});
function el(tag,txt){const n=document.createElement(tag);n.textContent=txt;return n}
$('brand').addEventListener('change',()=>{setMode();for(const id of ['brief','reference','cast','cta','photo'])$(id).value='';if(imageUrl){URL.revokeObjectURL(imageUrl);imageUrl=null;}$('photo-preview').hidden=true;$('photo-preview').removeAttribute('src');$('photo-status').textContent='';});
let plan=null;
function invalidate(){plan=null;$('result').hidden=true;$('status').textContent='';clearGrok();}
for(const id of ['brand','mode','duration','frame','brief','reference','cast','cta','photo'])$(id).addEventListener(['brief','reference','cast','cta'].includes(id)?'input':'change',invalidate);
$('generate').addEventListener('click',()=>{
 try {
 plan=createPlan(Object.fromEntries(['brand','mode','duration','frame','brief','reference','cast','cta'].map(id=>[id,$(id).value])));
 $('status').textContent='Plan erstellt. Kein Videogenerator wurde gestartet.';
 $('summary').textContent=plan.name+' · '+plan.duration+' Sekunden · '+plan.shots.length+' geplante Einstellungen · '+plan.frame;
 $('saving').textContent=plan.single;$('master').value=plan.master;$('shots').replaceChildren();$('copy-status').textContent='';
 for(const s of plan.shots){
  const card=el('article','');card.className='shot';card.append(el('h3',s.number+'. '+s.title+' · '+s.start+'–'+s.end+' s'),el('p',s.camera),el('p',s.action),el('p','Ton / Text: '+s.audio));
  const details=el('details','');details.append(el('summary','Kamera- und Generierungsprompt'),el('pre',s.prompt));card.append(details);$('shots').append(card);
 }
 $('checklist').replaceChildren();
 for(const t of plan.checklist){const l=el('label','');l.className='check';const inp=document.createElement('input');inp.type='checkbox';inp.addEventListener('change',count);l.append(inp,document.createTextNode(t));$('checklist').append(l)}
 $('result').hidden=false;count();renderGrok();
 } catch(e){plan=null;$('result').hidden=true;clearGrok();$('status').textContent=e.message}
});
function count(){const n=$('checklist').querySelectorAll('input:checked').length;$('check-status').textContent=n+' von '+plan.checklist.length+' Qualitätsprüfungen markiert. Keine automatische Freigabe.';}
$('copy-key').addEventListener('click',async()=>{if(!plan)return;try{await navigator.clipboard.writeText(plan.shots[0].prompt);$('copy-status').textContent='Nur die erste Schlüsselaufnahme kopiert. Kein Auftrag bei Grok gesendet.'}catch{const first=$('shots').querySelector('details');if(first)first.open=true;$('copy-status').textContent='Erster Prompt geöffnet. Bitte den Text manuell kopieren.'}});
$('copy').addEventListener('click',async()=>{if(!plan)return;try{await navigator.clipboard.writeText(plan.master);$('copy-status').textContent='Auftrag kopiert.'}catch{$('master').select();$('copy-status').textContent='Text markiert. Bitte über Kopieren übernehmen.'}});
$('download').addEventListener('click',()=>{if(!plan)return;const url=URL.createObjectURL(new Blob([plan.master],{type:'text/plain;charset=utf-8'}));const a=document.createElement('a');a.href=url;a.download='Cinema-Studio-'+plan.brand+'.txt';a.click();setTimeout(()=>URL.revokeObjectURL(url),2000)});

const grokInputs=['grok-model','grok-resolution','grok-scope','grok-attempts','grok-projects','grok-image'];
function clearGrok(){
 $('grok-preflight').hidden=true;$('grok-draft').value='';$('grok-project-cost').textContent='–';$('grok-month-cost').textContent='–';
 for(const id of ['grok-details','grok-model-note','grok-status'])$(id).textContent='';
}
function usd(cents){return new Intl.NumberFormat('de-AT',{style:'currency',currency:'USD',currencyDisplay:'code'}).format(cents/100);}
function renderGrok(){
 clearGrok();if(!plan)return;
 $('grok-preflight').hidden=false;
 try{
  const result=prepareGrokVideoPlan(plan,{
   model:$('grok-model').value,resolution:$('grok-resolution').value,scope:$('grok-scope').value,
   attempts:Number($('grok-attempts').value),withImage:$('grok-image').checked,projects:Number($('grok-projects').value)
  });
  $('grok-project-cost').textContent=usd(result.costCentsPerProject);
  $('grok-month-cost').textContent=usd(result.costCentsForProjects);
  $('grok-details').textContent=result.clipsPerProject+' Einstellung(en) à insgesamt '+result.secondsPerProject+' s pro Durchgang · '+result.generatedSecondsPerProject+' berechnete Videosekunden · '+result.imageInputsPerProject+' Bild-Eingaben · '+usd(result.rateCentsPerSecond)+'/s · '+usd(result.rateCentsPerInputImage)+' je Bild.';
  $('grok-model-note').textContent=result.modelNote;
  $('grok-price-source').href=result.priceSource;
  $('grok-draft').value=JSON.stringify(result,null,2);
  $('grok-status').textContent='Nur Planung. API-Zugang, serverseitiger Kostenschutz und Freigabe fehlen; kein Auftrag wurde gesendet.';
 }catch(e){$('grok-status').textContent=e.message;}
}
for(const id of grokInputs)$(id).addEventListener(id==='grok-projects'?'input':'change',renderGrok);
$('brand').addEventListener('change',()=>{
 $('grok-model').value='grok-imagine-video-1.5-lite';$('grok-resolution').value='720p';
 $('grok-scope').value='key';$('grok-attempts').value='1';$('grok-projects').value='1';$('grok-image').checked=false;clearGrok();
});
