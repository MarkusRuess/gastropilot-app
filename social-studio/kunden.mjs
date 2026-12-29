import {BUSINESS,STAGES,PERMISSIONS,overview,validate,report} from './kunden-core.mjs';
const $=id=>document.getElementById(id);
const ids=['company','website','source_url','observation','recommendations','stage','permission','permission_evidence','package','agreement_note'];
let db=null,version=0,selected=null,user=null,busy=false;
const fmt=n=>n.toLocaleString('de-AT',{style:'currency',currency:'EUR',maximumFractionDigits:0});
function el(tag,txt){let e=document.createElement(tag);e.textContent=txt;return e}
function clear(){selected=null;for(const id of ids)$(id).value=({stage:'research',permission:'unknown',package:'none'})[id]||'';$('output').value='';$('editor-status').textContent='';$('editor-title').textContent='Neue Firma erfassen';}
function lock(message){version++;user=null;$('dashboard').hidden=true;$('login').hidden=false;$('list').replaceChildren();$('metrics').replaceChildren();$('requests').replaceChildren();$('requests-status').textContent='';clear();$('status').textContent=message;}
function render(rows){
 $('list').replaceChildren();$('metrics').replaceChildren();const x=overview(rows);
 for(const [label,value] of [['Recherche',x.research],['Anfragen / Checks',x.inquiries],['Angebotsentwürfe',x.drafts],['Bestätigte Aufträge',x.won],['Monatliches Vertrags-Soll',fmt(x.monthly)],['Einmaliges Vertrags-Soll',fmt(x.setup)]]){
 const c=el('div','');c.className='metric';c.append(el('strong',value),el('span',label));$('metrics').append(c)}
 if(!rows.length)$('list').append(el('p','Noch keine Firmen gespeichert.'));
 for(const r of rows){const c=el('article','');c.className='lead';c.append(el('h3',r.company),el('p',STAGES[r.stage]||'Unbekannt'));let perm=el('p',PERMISSIONS[r.permission]);perm.className='permission';c.append(perm,el('p',r.observation));
 const a=el('a','Öffentliche Quelle öffnen');try{a.href=new URL(validate(r).source_url).href;a.target='_blank';a.rel='noopener noreferrer';c.append(a)}catch{}
 const edit=el('button','Prüfen / bearbeiten');edit.type='button';edit.addEventListener('click',()=>{selected=r.id;for(const k of ids)$(k).value=r[k]??'';$('editor-title').textContent='Bearbeiten: '+r.company;$('output').value='';$('editor-status').textContent='Nur interner Entwurf.';$('editor-title').scrollIntoView({block:'start'});});c.append(el('br',''),edit);$('list').append(c)}
}
function renderRequests(rows){
 $('requests').replaceChildren();
 const stages={pending_review:'Eingegangen · Prüfung ausstehend',draft_ready:'Berichtsentwurf bereit',closed:'Abgeschlossen'};
 $('requests-status').textContent=rows.length+' Website-Check-Anfragen';
 if(!rows.length)$('requests').append(el('p','Noch keine Website-Check-Anfragen eingegangen.'));
 for(const r of rows){
   const c=el('article','');c.className='lead';
   c.append(el('h3',r.company),el('p',stages[r.status]||'Status prüfen'),el('p',r.contact_email),el('p',r.website));
   c.append(el('p','Kontakt zum angefragten Check am '+new Date(r.consent_at).toLocaleString('de-AT')+' angefordert. Keine Werbeeinwilligung.'));
   if(r.report_draft){const draft=document.createElement('textarea');draft.readOnly=true;draft.rows=7;draft.value=r.report_draft;draft.setAttribute('aria-label','Interner Berichtsentwurf');c.append(draft)}
   const erase=el('button','Anfrage und Kontaktangaben löschen');erase.type='button';
   erase.addEventListener('click',async()=>{
    if(!user||erase.disabled)return;
    if(!confirm('Diese Anfrage samt Kontaktangaben und Berichtsentwurf dauerhaft löschen? Der separate Firmen- bzw. Vertragsdatensatz bleibt unverändert.'))return;
    const who=user.id,v=version;erase.disabled=true;
    try{
     const {data,error}=await db.from('markus_website_check_requests').delete().eq('id',r.id).eq('business_id',BUSINESS).eq('owner_user_id',who).select('id').single();
     if(v!==version||user?.id!==who)return;
     if(error||data?.id!==r.id)throw Error('erase_failed');
     await load(); 
    }catch{if(v===version&&user?.id===who)$('requests-status').textContent='Löschen fehlgeschlagen. Keine Bestätigung.'}
    finally{erase.disabled=false}
   });
   c.append(erase);$('requests').append(c);
 }
}
async function loadRequests(who,v){
 $('requests').replaceChildren();$('requests-status').textContent='Eingegangene Website-Checks werden geladen …';
 try{
  const {data:rows,error}=await db.from('markus_website_check_requests').select('id,business_id,owner_user_id,company,website,contact_email,consent_at,received_at,status,report_draft').eq('business_id',BUSINESS).order('received_at',{ascending:false}).limit(300);
  if(v!==version||user?.id!==who.id)return;
  if(error)throw error;
  renderRequests((rows||[]).filter(r=>r.business_id===BUSINESS&&r.owner_user_id===who.id&&typeof r.contact_email==='string'));
 }catch{if(v===version&&user?.id===who.id)$('requests-status').textContent='Anfragenfach nicht verfügbar. Bestehende Kundenliste bleibt geschützt und nutzbar.'}
}
async function load(){
 const v=++version;
 if(!localStorage.getItem('sb-sjnwfwcpgwsavygewwzb-auth-token')){lock('Bitte mit der bestehenden Pilot-Inhaber-Anmeldung öffnen.');return}
 $('status').textContent='Berechtigung und Daten werden geprüft …';$('dashboard').hidden=true;
 try{
 db??=(await import('./measurement-db.mjs')).client;
 const {data:{user:who},error:authError}=await db.auth.getUser();if(v!==version)return;
 if(authError||!who){lock('Bitte erneut im GastroPilot anmelden.');return}
 const {data:member,error:memberError}=await db.from('business_members').select('role').eq('business_id',BUSINESS).eq('user_id',who.id).maybeSingle();
 if(v!==version)return;if(memberError||member?.role!=='owner'){lock('Nur der Markus-Pilot-Inhaber darf KundenPilot öffnen.');return}
 const {data:rows,error}=await db.from('markus_customer_leads').select('*').eq('business_id',BUSINESS).order('updated_at',{ascending:false}).limit(300);if(v!==version)return;
 if(error)throw error;
 if(user?.id!==who.id)clear();
 user=who;render((rows||[]).filter(r=>r.business_id===BUSINESS&&r.owner_user_id===who.id));
 $('status').textContent='Geschützte Markus-Daten geladen · '+(rows||[]).length+' Firmen';$('login').hidden=true;$('dashboard').hidden=false;void loadRequests(who,v);
 }catch{if(v===version)lock('Geschützte Daten konnten nicht geladen werden. Bitte neu laden.')}
}
function values(){return Object.fromEntries(ids.map(k=>[k,$(k).value]));}
$('draft').addEventListener('click',()=>{if(!user)return;try{$('output').value=report(values());$('editor-status').textContent='Interner Website-Check erstellt. Nichts verschickt.'}catch(e){$('output').value='';$('editor-status').textContent=e.message;}});
$('clear').addEventListener('click',clear);
$('save').addEventListener('click',async()=>{
 if(!user||busy)return;let r;try{r=validate(values())}catch(e){$('editor-status').textContent=e.message;return}
 const who=user.id, v=version;busy=true;$('save').disabled=true;
 try{
 const payload={...r,updated_at:new Date().toISOString()};
 const req=selected?db.from('markus_customer_leads').update(payload).eq('id',selected).eq('business_id',BUSINESS).eq('owner_user_id',who):db.from('markus_customer_leads').insert({...payload,business_id:BUSINESS,owner_user_id:who});
 const {data,error}=await req.select('id').single();if(v!==version)return;
 if(error||!data?.id){$('editor-status').textContent=error?.code==='23505'?'Website bereits erfasst. Bestehende Firma bearbeiten.':'Speichern fehlgeschlagen. Keine Bestätigung.';return}
 clear();await load();if(user?.id===who)$('editor-status').textContent='Geschützt gespeichert. Keine Nachricht versendet.';
 }catch{$('editor-status').textContent='Speichern fehlgeschlagen.'}finally{busy=false;$('save').disabled=false}
});
$('refresh').addEventListener('click',()=>void load());window.addEventListener('storage',e=>{if(e.key?.includes('auth-token')||e.key===null){lock('Anmeldung geändert.');void load()}});window.addEventListener('focus',()=>void load());void load();
