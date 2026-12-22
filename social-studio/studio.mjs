import {BRANDS,PROFILE_CHECKS,brandKey,hooks,hookCheck,captionCheck,profileScore,competitorRows,weekPlan,replyDraft} from './core.mjs';
const $=id=>document.getElementById(id);
const brand=$('brand');brand.value=brandKey(new URLSearchParams(location.search).get('konto'));
function list(parent,items){const ul=document.createElement('ul');for(const v of items){const li=document.createElement('li');li.textContent=v;ul.append(li)}parent.append(ul)}
function p(parent,content){const el=document.createElement('p');el.textContent=content;parent.append(el)}
function setupBrand(){
 const b=BRANDS[brand.value]; $('account').textContent=b.name+' · '+b.handle;
 $('back').href=b.back;
 for(const id of ['topic','hook','caption','competitors','reply-name','reply-facts','reply-output'])$(id).value='';
 for(const id of ['hooks','hook-result','caption-result','compare-result'])$(id).replaceChildren();
 $('checks').replaceChildren(); PROFILE_CHECKS.forEach((v,i)=>{const label=document.createElement('label');label.className='check';const input=document.createElement('input');input.type='checkbox';input.id='profile-'+i;input.addEventListener('change',()=>{$('profile-result').textContent=profileScore(PROFILE_CHECKS.map((_,j)=>$('profile-'+j).checked))+' von 100 Punkten geprüft';});label.append(input,document.createTextNode(v));$('checks').append(label)});
 $('profile-result').textContent='0 von 100 Punkten geprüft';
 $('weekly').replaceChildren();for(const d of weekPlan(brand.value)){const w=document.createElement('div');w.className='week';const label=document.createElement('label');const id='week-'+d.day;label.htmlFor=id;label.textContent=d.day+' · '+d.format;const input=document.createElement('textarea');input.id=id;input.rows=2;input.value=d.topic;w.append(label,input);$('weekly').append(w)}
}
brand.addEventListener('change',()=>{if(confirm('Konto wechseln? Nicht kopierte Eingaben werden verworfen.'))setupBrand();else brand.value=brandKey(Object.keys(BRANDS).find(k=>BRANDS[k].handle===$('account').textContent.split(' · ').at(-1)))});
$('make-hooks').addEventListener('click',()=>{$('hooks').replaceChildren();const h=hooks($('topic').value);if(!h.length){p($('hooks'),'Bitte zuerst das Thema eingeben.');return}for(const v of h){const btn=document.createElement('button');btn.type='button';btn.textContent=v;btn.addEventListener('click',()=>{$('hook').value=v;checkHook()});$('hooks').append(btn)}});
function checkHook(){const r=hookCheck($('hook').value),out=$('hook-result');out.replaceChildren();out.textContent=`Text-Check: ${r.score}/100 · geschätzte Sprechdauer ${r.seconds} Sekunden. ${r.flags.join(' ')||'Kein offensichtlicher Schwachpunkt erkannt.'}`}
$('check-hook').addEventListener('click',checkHook);
$('check-caption').addEventListener('click',()=>{const r=captionCheck($('caption').value),o=$('caption-result');o.replaceChildren();p(o,`${r.length} Zeichen · ${r.hashtags} Hashtags. Vorschau der ersten 125 Zeichen:`);p(o,r.preview||'Noch kein Text');if(r.flags.length)list(o,r.flags);else p(o,'Keine offensichtlichen Textprobleme erkannt. Rechte und Fakten separat prüfen.');});
$('compare').addEventListener('click',()=>{const r=competitorRows($('competitors').value),o=$('compare-result');o.replaceChildren();if(r.rows.length)list(o,r.rows.map(x=>`${x.name}: ${x.multiple.toLocaleString('de-AT',{maximumFractionDigits:2})}× typisch (${x.views} Aufrufe, Vergleichsmedian ${x.median}).`));else p(o,'Noch keine gültigen Vergleichsdaten.');if(r.errors.length)list(o,r.errors)});
$('reply').addEventListener('click',()=>{$('reply-output').value=replyDraft($('reply-kind').value,$('reply-name').value,$('reply-facts').value)});
setupBrand();
