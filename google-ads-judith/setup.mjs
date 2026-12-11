import {createClient} from 'https://esm.sh/@supabase/supabase-js@2.57.0';
const base='https://sjnwfwcpgwsavygewwzb.supabase.co';
const publishable='sb_publishable__tucXG-IQGUhibMqMSUzCw_5RnH_sbQ';
const db=createClient(base,publishable,{auth:{detectSessionInUrl:false}});
const el=id=>document.getElementById(id);
const buttons=['start','check','remove','load'].map(el);
const messages={
 owner:'Bitte melde dich zuerst als Inhaber im Judith-Pilot an und öffne danach diese Seite erneut.',
 credentials:'Der Google-Client ist noch nicht einsatzbereit. Die technischen Anmeldedaten für Google Ads fehlen noch.',
 not_connected:'Judith und die Torten ist noch nicht mit Google Ads verbunden.',
 connected:'Der Google-Ads-Zugang für Judith und die Torten wurde geprüft und verschlüsselt gespeichert.',
 report_ok:'Bericht direkt von Google Ads geladen.',
 stored:'Der Zugang ist gespeichert. Mit „Verbindung testen“ prüfst du, ob er noch funktioniert.',
 verified:'Verbindung geprüft: Google Ads für Judith und die Torten ist lesbar.',
 cancelled:'Die Google-Freigabe wurde nicht erteilt. Es wurde nichts geändert.',
 invalid:'Diese Anmeldung ist nicht mehr gültig. Bitte neu starten.',
 api_disabled:'Die Google Ads API ist im Google-Projekt nicht aktiviert.',
 explorer_required:'Google hat den Produktivzugriff für Google Ads noch nicht freigeschaltet.',
 permission:'Google hat die Abfrage nicht erlaubt. Bitte prüfen, ob der Zugang für das Werbekonto freigegeben ist.',
 missing:'Dieses Google-Konto hat keinen direkten Zugriff auf das erwartete Werbekonto.',
 offline:'Google hat keinen dauerhaften Zugriff erteilt. Bitte die Verbindung erneut starten.',
 temporary:'Die Prüfung konnte nicht abgeschlossen werden. Bitte später nochmals versuchen.',
 limit:'Google hat die Abfrage begrenzt. Bitte später nochmals versuchen.',
 reauthorize:'Google verlangt eine erneute Freigabe. Bitte „Mit Google verbinden“ wählen.',
 removed:'Der lokal gespeicherte Zugang wurde entfernt. Die Google-Freigabe kannst du zusätzlich im Google-Konto widerrufen.'
};
const result=new URLSearchParams(location.search).get('status');
if(result)history.replaceState(null,'',location.pathname);
let busy=false;
async function go(action,initial=false,extra={}){
 if(busy)return;
 busy=true;for(const b of buttons)b.disabled=true;
 if(!initial)el('status').textContent='Prüfe …';
 let s='temporary';
 try{
   const {data:{session}}=await db.auth.getSession();
   if(!session){s='owner';return;}
   const response=await fetch(base+'/functions/v1/judith-google-ads',{
     method:'POST',headers:{Authorization:'Bearer '+session.access_token,apikey:publishable,'Content-Type':'application/json'},
     body:JSON.stringify({action,...extra})
   });
   const {status,url,report}=await response.json();
   if(status==='report_ok'&&action==='report'){displayReport(report);s='report_ok';return;}
   if(action==='report')el('results').replaceChildren();
   if(status==='redirect'&&action==='start'){
     const dest=new URL(url);
     if(dest.origin==='https://accounts.google.com'&&dest.pathname==='/o/oauth2/v2/auth'){location.assign(dest.href);return;}
   }
   if(Object.hasOwn(messages,status))s=status;
 }catch{}finally{
   const display=initial&&s!=='owner'&&Object.hasOwn(messages,result)&&result!=='connected'?result:
     initial&&s==='stored'&&result==='connected'?'connected':s;
   el('status').textContent=messages[display];
   for(const b of buttons)b.disabled=s==='owner';
   if(['not_connected','credentials','removed'].includes(s)){el('check').disabled=true;el('remove').disabled=s!=='credentials';}
   if(action!=='report'||s==='owner')el('report').hidden=!['stored','verified','connected'].includes(s);
   if(action==='remove')el('results').replaceChildren();
   busy=false;
 }
}
el('start').onclick=()=>void go('start');
el('check').onclick=()=>void go('check');
el('remove').onclick=()=>{if(confirm('Den gespeicherten Google-Ads-Zugang aus GastroPilot entfernen?'))void go('remove');};

const count=new Intl.NumberFormat('de-AT',{maximumFractionDigits:0});
const fractional=new Intl.NumberFormat('de-AT',{maximumFractionDigits:2});
function displayReport(report){
 const out=el('results');out.replaceChildren();
 if(!report||!Array.isArray(report.rows))return;
 const term=report.report==='search_terms';
 const p=document.createElement('p');p.textContent=report.startDate+' bis '+report.endDate+' · nach Klicks sortiert';out.append(p);
 if(!report.rows.length){
   const msg=document.createElement('p');msg.textContent='Für diesen Zeitraum wurden keine Zeilen zurückgegeben.';out.append(msg);return;
 }
 const box=document.createElement('div');box.className='tablebox';box.tabIndex=0;
 const t=document.createElement('table');
 const cap=document.createElement('caption');cap.textContent=term?'Suchbegriffe':'Kampagnen';t.append(cap);
 const head=t.createTHead().insertRow();
 if(report.truncated||report.filteredRows){
   const msg=document.createElement('p');msg.textContent='Die Tabelle zeigt nur einen Ausschnitt der Ergebnisse.';out.append(msg);
 }
 for(const k of [...(term?['Suchbegriff']:[]),'Kampagne','Klicks','Einblendungen','Kosten','Conversions']){
   const th=document.createElement('th');th.scope='col';th.textContent=k;head.append(th);
 }
 const body=t.createTBody();for(const r of report.rows){
   const tr=body.insertRow(),th=document.createElement('th');th.scope='row';th.textContent=term?r.searchTerm:r.campaign;tr.append(th);
   if(term)tr.insertCell().textContent=r.campaign;
   const cost=new Intl.NumberFormat('de-AT',{style:'currency',currency:r.currencyCode}).format(r.costMicros/1000000);
   for(const v of [count.format(r.clicks),count.format(r.impressions),cost,fractional.format(r.conversions)])tr.insertCell().textContent=v;
 }
 box.append(t);out.append(box);
}
el('load').onclick=()=>void go('report',false,{days:Number(el('days').value),report:el('report-type').value});
void go('status',true);
