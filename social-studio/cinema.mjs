import {BRANDS,createPlan,PREMIUM_STEPS} from './cinema-core.mjs';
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
for(const step of PREMIUM_STEPS)$('production-steps').append(el('li',step.replace(/^\d+\. /,'')));
$('brand').addEventListener('change',()=>{setMode();for(const id of ['brief','reference','cast','cta','photo'])$(id).value='';if(imageUrl){URL.revokeObjectURL(imageUrl);imageUrl=null;}$('photo-preview').hidden=true;$('photo-preview').removeAttribute('src');$('photo-status').textContent='';});
let plan=null;
function invalidate(){plan=null;$('result').hidden=true;$('status').textContent='';}
for(const id of ['brand','mode','duration','frame','brief','reference','cast','cta','photo'])$(id).addEventListener(['brief','reference','cast','cta'].includes(id)?'input':'change',invalidate);
$('generate').addEventListener('click',()=>{
 try {
 plan=createPlan(Object.fromEntries(['brand','mode','duration','frame','brief','reference','cast','cta'].map(id=>[id,$(id).value])));
 $('status').textContent='Plan erstellt. Kein Videogenerator wurde gestartet.';
 $('summary').textContent=plan.name+' · '+plan.duration+' Sekunden · '+plan.shots.length+' geplante Einstellungen · '+plan.frame;
 $('saving').textContent=plan.single;$('master').value=plan.master;$('shots').replaceChildren();$('copy-status').textContent='';
 for(const s of plan.shots){
  const card=el('article','');card.className='shot';card.append(el('h3',s.number+'. '+s.title+' · '+s.start+'–'+s.end+' s'),el('p',s.camera),el('p',s.action),el('p','Ton / Text: '+s.audio));
  const imageDetails=el('details','');imageDetails.append(el('summary','1 · Standbild-Prompt'),el('pre',s.stillPrompt));
  const motionDetails=el('details','');motionDetails.append(el('summary','2 · Animation ab freigegebenem Standbild'),el('pre',s.motionPrompt));card.append(imageDetails,motionDetails);$('shots').append(card);
 }
 $('checklist').replaceChildren();
 for(const t of plan.checklist){const l=el('label','');l.className='check';const inp=document.createElement('input');inp.type='checkbox';inp.addEventListener('change',count);l.append(inp,document.createTextNode(t));$('checklist').append(l)}
 $('result').hidden=false;count();
 } catch(e){plan=null;$('result').hidden=true;$('status').textContent=e.message}
});
function count(){const n=$('checklist').querySelectorAll('input:checked').length;$('check-status').textContent=n+' von '+plan.checklist.length+' Qualitätsprüfungen markiert. Keine automatische Freigabe.';}
$('copy').addEventListener('click',async()=>{if(!plan)return;try{await navigator.clipboard.writeText(plan.master);$('copy-status').textContent='Auftrag kopiert.'}catch{$('master').select();$('copy-status').textContent='Text markiert. Bitte über Kopieren übernehmen.'}});
$('download').addEventListener('click',()=>{if(!plan)return;const url=URL.createObjectURL(new Blob([plan.master],{type:'text/plain;charset=utf-8'}));const a=document.createElement('a');a.href=url;a.download='Cinema-Studio-'+plan.brand+'.txt';a.click();setTimeout(()=>URL.revokeObjectURL(url),2000)});
