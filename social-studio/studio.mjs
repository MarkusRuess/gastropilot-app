import {BRANDS,PROFILE_CHECKS,brandKey,hooks,hookCheck,captionCheck,profileScore,competitorRows,weekPlan,replyDraft,BUSINESS_GOALS,performanceRows,EDITORIAL_STEPS,editorialReview} from './core.mjs';
const $=id=>document.getElementById(id);
import {mountConnections} from './connection-panel.mjs';
import {hookLibrary,scoreHook} from './hook-library.mjs';
import {campaignDna,campaignDraft,CAMPAIGN_CHECKS} from './campaign.mjs';
import {observationLines,latestMeasurement} from './measurement-client.mjs';
import {mountPreflight} from './preflight-ui.mjs';
import {mountUtm} from './utm-ui.mjs';

// Campaign drafts deliberately stay in this tab and are cleared on account switch.
let campaignCurrent=null;
function campaignProfile(){
 const d=campaignDna(brand.value,$('campaign-format').value),o=$('campaign-dna');
 o.replaceChildren();if(!d)return;
 p(o,d.name+' · '+d.color);p(o,d.voice);p(o,d.visual);p(o,'Erfolg: '+d.goal);
 $('campaign-format-label').hidden=brand.value!=='markus';$('campaign-format').hidden=brand.value!=='markus';
}
function resetCampaignDraft(){
 campaignCurrent=null;$('campaign-output').replaceChildren();$('campaign-review').hidden=true;$('campaign-brief').value='';$('campaign-brief').hidden=true;$('campaign-copy-label').hidden=true;$('campaign-status').textContent='';
}
function resetCampaignBrand(){
 for(const id of ['campaign-topic','campaign-facts','campaign-cta','campaign-url'])$(id).value='';
 $('campaign-format').value='brand';resetCampaignDraft();campaignProfile();
}
function reviewCampaign(){
 const done=$('campaign-checks').querySelectorAll('input:checked').length;
 $('campaign-review-status').textContent=done+' von '+CAMPAIGN_CHECKS.length+' Punkten geprüft. Nichts wurde veröffentlicht.';
}
$('campaign-format').addEventListener('change',()=>{
 for(const id of ['campaign-topic','campaign-facts','campaign-cta','campaign-url'])$(id).value='';
 resetCampaignDraft();campaignProfile();
});
for(const id of ['campaign-topic','campaign-facts','campaign-cta','campaign-url'])$(id).addEventListener('input',()=>{
 if(campaignCurrent){resetCampaignDraft();$('campaign-status').textContent='Angaben geändert. Bitte Entwürfe neu erstellen.';}
});
$('campaign-create').addEventListener('click',()=>{
 resetCampaignDraft();
 const r=campaignDraft(brand.value,{format:$('campaign-format').value,topic:$('campaign-topic').value,facts:$('campaign-facts').value,cta:$('campaign-cta').value,url:$('campaign-url').value});
 if(r.error){$('campaign-status').textContent=r.error;return;}
 campaignCurrent=r;$('campaign-status').textContent=r.plan.length+' Entwürfe für '+r.dna.name+' erstellt. Bitte Inhalte, Rechte und Kanäle prüfen.';
 for(const entry of r.plan){
  const card=document.createElement('div');card.className='auto-box';
  const h=document.createElement('h3');h.textContent=entry.label+' · '+entry.timing;card.append(h);
  p(card,entry.brief);const label=document.createElement('label');label.htmlFor='campaign-draft-'+entry.id;label.textContent='Entwurf: '+entry.label;
  const draft=document.createElement('textarea');draft.id=label.htmlFor;draft.rows=6;draft.value=entry.text;
  draft.addEventListener('input',()=>{for(const box of $('campaign-checks').querySelectorAll('input'))box.checked=false;reviewCampaign();$('campaign-brief').value='';$('campaign-brief').hidden=true;$('campaign-copy-label').hidden=true;});
  card.append(label,draft);p(card,'Messen: '+entry.metric);$('campaign-output').append(card);
 }
 $('campaign-checks').replaceChildren();
 for(const [i,check] of r.checks.entries()){
  const label=document.createElement('label');label.className='check';const box=document.createElement('input');box.type='checkbox';box.id='campaign-check-'+i;box.addEventListener('change',()=>{reviewCampaign();$('campaign-brief').value='';$('campaign-brief').hidden=true;$('campaign-copy-label').hidden=true;});label.append(box,document.createTextNode(check));$('campaign-checks').append(label);
 }
 $('campaign-measurement').textContent=r.measurement;$('campaign-review').hidden=false;reviewCampaign();
});
$('campaign-copy').addEventListener('click',()=>{
 if(!campaignCurrent)return;
 const r=campaignCurrent,checks=r.checks.map((v,i)=>($('campaign-check-'+i).checked?'[x] ':'[ ] ')+v).join('\n');
 const brief=$('campaign-brief');
 brief.value='Kampagnenentwurf · '+r.dna.name+'\n'+r.topic+'\n'+r.dna.visual+'\n\n'+r.plan.map(x=>x.label+' · '+x.timing+'\n'+$('campaign-draft-'+x.id).value+'\n'+x.brief+'\n'+x.metric).join('\n\n')+'\n\nFreigabe-Check:\n'+checks+'\n\n'+r.measurement;
 brief.hidden=false;$('campaign-copy-label').hidden=false;brief.focus();brief.select();
});

const brand=$('brand');brand.value=brandKey(new URLSearchParams(location.search).get('konto'));
const preflightPanel=mountPreflight(()=>brand.value);
const utmPanel=mountUtm(()=>brand.value);
function list(parent,items){const ul=document.createElement('ul');for(const v of items){const li=document.createElement('li');li.textContent=v;ul.append(li)}parent.append(ul)}
function p(parent,content){const el=document.createElement('p');el.textContent=content;parent.append(el)}
function setupBrand(){
 resetCampaignBrand();
 const b=BRANDS[brand.value]; $('account').textContent=b.name+' · '+b.handle;
 $('back').href=b.back;
 $('kunden-entry').hidden=brand.value!=='markus';
 $('retro-label').hidden=brand.value!=='markus';$('hook-format').hidden=brand.value!=='markus';$('hook-format').value='brand';$('hook-library-details').open=false;$('hook-library').replaceChildren();
 $('cinema-link').href='./cinema.html?konto='+encodeURIComponent(brand.value);
 $('business-goal').textContent='Ziel für dieses Konto: '+BUSINESS_GOALS[brand.value];
 for(const id of ['topic','hook','caption','competitors','reply-name','reply-facts','reply-output','performance-data'])$(id).value='';
 for(const id of ['hooks','hook-result','caption-result','compare-result','performance-result'])$(id).replaceChildren();
 $('checks').replaceChildren(); PROFILE_CHECKS.forEach((v,i)=>{const label=document.createElement('label');label.className='check';const input=document.createElement('input');input.type='checkbox';input.id='profile-'+i;input.addEventListener('change',()=>{$('profile-result').textContent=profileScore(PROFILE_CHECKS.map((_,j)=>$('profile-'+j).checked))+' von 100 Punkten geprüft';});label.append(input,document.createTextNode(v));$('checks').append(label)});
 $('profile-result').textContent='0 von 100 Punkten geprüft';
 const review=$('editorial-checks');review.replaceChildren();
 function refreshEditorial(){const result=editorialReview([...review.querySelectorAll('input')].map(e=>e.checked));$('editorial-result').textContent=result.done+' von '+result.total+' Redaktionsschritten geprüft. Keine automatische Freigabe.';}
 EDITORIAL_STEPS.forEach((v,i)=>{const label=document.createElement('label');label.className='check';const input=document.createElement('input');input.type='checkbox';input.id='editorial-'+i;input.addEventListener('change',refreshEditorial);label.append(input,document.createTextNode((i+1)+'. '+v));review.append(label)});refreshEditorial();preflightPanel.reset();utmPanel.reset();
 $('weekly').replaceChildren();for(const d of weekPlan(brand.value)){const w=document.createElement('div');w.className='week';const label=document.createElement('label');const id='week-'+d.day;label.htmlFor=id;label.textContent=d.day+' · '+d.format;const input=document.createElement('textarea');input.id=id;input.rows=2;input.value=d.topic;w.append(label,input);$('weekly').append(w)}
 mountConnections(brand.value,loadClient);
 void loadObservations();
}
brand.addEventListener('change',()=>{if(confirm('Konto wechseln? Nicht kopierte Eingaben werden verworfen.'))setupBrand();else brand.value=brandKey(Object.keys(BRANDS).find(k=>BRANDS[k].handle===$('account').textContent.split(' · ').at(-1)))});
const hookBrand=()=>brand.value==='markus'&&$('hook-format').value==='retro'?'retro':brand.value;
function makeHookButton(v,full=false){const btn=document.createElement('button');btn.type='button';btn.textContent=(full?v.label+' · ':'')+v.text+' ('+v.check.score+'/100)';btn.addEventListener('click',()=>{$('hook').value=v.text;checkHook()});return btn}
function renderHooks(){const top=$('hooks'),all=$('hook-library');top.replaceChildren();all.replaceChildren();const items=hookLibrary($('topic').value,hookBrand());if(!items.length){p(top,'Bitte zuerst das Thema eingeben.');p(all,'Bitte zuerst das Thema eingeben.');return;}for(const v of items.slice(0,3))top.append(makeHookButton(v));for(const v of items)all.append(makeHookButton(v,true));}
$('make-hooks').addEventListener('click',renderHooks);$('hook-library-details').addEventListener('toggle',()=>{if($('hook-library-details').open)renderHooks()});$('hook-format').addEventListener('change',()=>{renderHooks();if($('hook').value)checkHook()});
function checkHook(){const r=scoreHook($('hook').value,hookBrand()),out=$('hook-result');out.replaceChildren();p(out,`Text-Check: ${r.score}/100 · geschätzte Sprechdauer ${r.seconds} Sekunden. ${r.flags.join(' ')||'Kein offensichtlicher Schwachpunkt erkannt.'}`);if(r.criteria.length)list(out,r.criteria.map(x=>x.label+': '+x.points+'/'+x.max));p(out,'Redaktionelle Orientierung, keine Reichweitenprognose.');}
$('check-hook').addEventListener('click',checkHook);
$('check-caption').addEventListener('click',()=>{const r=captionCheck($('caption').value),o=$('caption-result');o.replaceChildren();p(o,`${r.length} Zeichen · ${r.hashtags} Hashtags. Vorschau der ersten 125 Zeichen:`);p(o,r.preview||'Noch kein Text');if(r.flags.length)list(o,r.flags);else p(o,'Keine offensichtlichen Textprobleme erkannt. Rechte und Fakten separat prüfen.');});
$('compare').addEventListener('click',()=>{const r=competitorRows($('competitors').value),o=$('compare-result');o.replaceChildren();if(r.rows.length)list(o,r.rows.map(x=>`${x.name}: ${x.multiple.toLocaleString('de-AT',{maximumFractionDigits:2})}× typisch (${x.views} Aufrufe, Vergleichsmedian ${x.median}).`));else p(o,'Noch keine gültigen Vergleichsdaten.');if(r.errors.length)list(o,r.errors)});
$('reply').addEventListener('click',()=>{$('reply-output').value=replyDraft($('reply-kind').value,$('reply-name').value,$('reply-facts').value)});

const fmt=n=>n===null?'unbekannt':n.toLocaleString('de-AT',{maximumFractionDigits:1});
function table(parent,header,rows){
 const wrap=document.createElement('div');wrap.className='table-wrap';const t=document.createElement('table');
 const th=document.createElement('thead'),tr=document.createElement('tr');
 for(const cell of header){const h=document.createElement('th');h.scope='col';h.textContent=cell;tr.append(h)}th.append(tr);t.append(th);
 const b=document.createElement('tbody');for(const row of rows){const tr=document.createElement('tr');for(const cell of row){const td=document.createElement('td');td.textContent=cell;tr.append(td)}b.append(tr)}t.append(b);wrap.append(t);parent.append(wrap)
}
function renderPerformance(input,o){
 const r=performanceRows(input);o.replaceChildren();
 if(r.errors.length)list(o,r.errors);
 if(!r.rows.length){p(o,'Noch keine gültigen bestätigten Messdaten. Keine Daten werden geschätzt.');return}
 p(o,r.rows.length+' gültige Messungen. Aufrufe sind keine eindeutigen Personen. Zielaktionen sind nur die eingetragenen, bestätigten Zahlen.');
 table(o,['Beitrag / Plattform','Zeitfenster','Aufrufe','Klicks','Zielaktion','Anzahl','Aktion je 100 Aufrufe','Ø gesehen (% Laufzeit)'],r.rows.map(x=>[x.id+' · '+x.platform,x.stage+' ('+fmt(x.age)+' h) · '+new Date(x.measured).toLocaleString('de-AT',{timeZone:'Europe/Vienna',dateStyle:'short',timeStyle:'short'}),fmt(x.views),fmt(x.clicks),x.goal,fmt(x.actions),x.actionRate===null?'unbekannt':fmt(x.actionRate),x.watchRate===null?'unbekannt':fmt(x.watchRate)+' %']));
 p(o,'Vergleichbare Ergebnisse: mindestens 3 eigene Beiträge derselben Plattform, desselben Ziels und Zeitfensters; mindestens 100 Aufrufe je Beitrag.');
 if(!r.comparisons.length){p(o,'Noch zu wenig vergleichbare Daten für eine Empfehlung.');return}
 for(const g of r.comparisons){const h=document.createElement('h3');h.textContent=g.key;o.append(h);p(o,'Bestes beobachtetes Ergebnis: '+g.top.id+' · '+fmt(g.top.actionRate)+' Aktionen je 100 Aufrufe.');p(o,'Einstieg: '+(g.top.hook||'nicht erfasst')+'. Bitte als Hypothese prüfen, nicht automatisch als Ursache werten.');p(o,'Niedrigstes beobachtetes Ergebnis: '+g.lowest.id+' · '+fmt(g.lowest.actionRate)+' je 100 Aufrufe.');p(o,'Top 3 nach bestätigter Zielaktionsrate:');list(o,g.topThree.map(x=>x.id+' · '+fmt(x.actionRate)+' Aktionen/100 Aufrufe · '+fmt(x.views)+' Aufrufe · '+(x.hook||'Einstieg nicht erfasst')));}
}
$('analyze-performance').addEventListener('click',()=>renderPerformance($('performance-data').value,$('performance-result')));
let requestVersion=0, clientPromise=null;
function loadClient(){
 if(!clientPromise)clientPromise=import('./measurement-db.mjs').then(m=>m.client).catch(e=>{clientPromise=null;throw e;});
 return clientPromise;
}
async function loadObservations(){
 const version=++requestVersion, key=brand.value, status=$('auto-status'), results=$('auto-result'), login=$('auto-login');
 results.replaceChildren();login.hidden=true;status.textContent='Messdaten werden geladen …';$('auto-refresh').disabled=true;
 try{
  // No network access for public/unsigned-in visitors. Reuse the same standard
  // storage key as the existing Pilot Supabase client; only check its presence.
  if(!localStorage.getItem('sb-sjnwfwcpgwsavygewwzb-auth-token')){
   status.textContent='Geschützte Messdaten: Bitte einmal mit deiner bestehenden Pilot-Anmeldung öffnen.';login.hidden=false;return;
  }
  const db=await loadClient();if(version!==requestVersion)return;
  const {data:{session}}=await db.auth.getSession();if(version!==requestVersion)return;
  if(!session){status.textContent='Geschützte Messdaten: Bitte einmal mit deiner bestehenden Pilot-Anmeldung öffnen.';login.hidden=false;return;}
  if(key==='dynastie'){status.textContent='Für die Dynastie ist der eigene geschützte Messdatenimport noch nicht eingerichtet.';return;}
  const {data,error}=await db.from('social_studio_observations').select('brand,post_id,platform,published_at,measured_at,views,clicks,goal,actions,avg_seconds,duration_seconds,hook,source_label').eq('brand',key).order('measured_at',{ascending:false}).limit(300);
  if(version!==requestVersion)return;
  if(error)throw error;
  const rows=(data||[]).filter(r=>r.brand===key);
  if(!rows.length){status.textContent='Für dieses Konto liegen noch keine bestätigten Messungen vor.';return;}
  const last=latestMeasurement(rows);
  status.textContent='Stand der jüngsten Messung: '+new Date(last).toLocaleString('de-AT',{timeZone:'Europe/Vienna',dateStyle:'medium',timeStyle:'short'})+' Uhr · Quellen: '+[...new Set(rows.map(r=>r.source_label))].join(', ')+'. Maximal 300 jüngste Messungen.';
  renderPerformance(observationLines(rows,key),results);
 }catch{if(version===requestVersion){status.textContent='Messdaten konnten gerade nicht geladen werden. Keine geschätzten Werte. Bitte erneut laden.';results.replaceChildren();}}
 finally{if(version===requestVersion)$('auto-refresh').disabled=false;}
}
$('auto-refresh').addEventListener('click',()=>void loadObservations());
window.addEventListener('focus',()=>void loadObservations());
window.addEventListener('storage',e=>{if(e.key?.includes('auth-token')||e.key===null)void loadObservations();});
setupBrand();
