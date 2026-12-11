import {createClient} from 'https://esm.sh/@supabase/supabase-js@2.57.0';
const base='https://sjnwfwcpgwsavygewwzb.supabase.co';
const publishable='sb_publishable__tucXG-IQGUhibMqMSUzCw_5RnH_sbQ';
const db=createClient(base,publishable,{auth:{detectSessionInUrl:false}});
const el=id=>document.getElementById(id);
const buttons=['start','check','remove','load'].map(el);
const messages={
 owner:'Bitte melde dich zuerst als Inhaber im Judith-Pilot an und öffne danach diese Seite erneut.',
 credentials:'Der Google-Client ist noch nicht einsatzbereit. Die technischen Anmeldedaten für Search Console fehlen noch.',
 not_connected:'Judith und die Torten ist noch nicht mit Search Console verbunden.',
 connected:'Der Search-Console-Zugang für judithwalli.at wurde geprüft und verschlüsselt gespeichert.',
 stored:'Der Zugang ist gespeichert. Mit „Verbindung testen“ prüfst du, ob er noch funktioniert.',
 verified:'Verbindung geprüft: Search Console für judithwalli.at ist lesbar.',
 cancelled:'Die Google-Freigabe wurde nicht erteilt. Es wurde nichts geändert.',
 invalid:'Diese Anmeldung ist nicht mehr gültig. Bitte neu starten.',
 api_disabled:'Die Search Console API ist im Google-Projekt nicht aktiviert.',
 permission:'Google hat die Abfrage nicht erlaubt. Bitte Zugriff auf die richtige Search-Console-Property prüfen.',
 missing:'Dieses Google-Konto hat keinen Zugriff auf die Property https://judithwalli.at/.',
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
   const response=await fetch(base+'/functions/v1/judith-search-console',{
     method:'POST',headers:{Authorization:'Bearer '+session.access_token,apikey:publishable,'Content-Type':'application/json'},
     body:JSON.stringify({action,...extra})
   });
   const {status,url,report}=await response.json();
   if(status==='report_ok'&&action==='report'){displayReport(report);s='stored';return;}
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
   if(action!=='report')el('report').hidden=!['stored','verified','connected'].includes(s);
   if(action==='remove')el('results').replaceChildren();
   busy=false;
 }
}
el('start').onclick=()=>void go('start');
el('check').onclick=()=>void go('check');
el('remove').onclick=()=>{if(confirm('Den gespeicherten Search-Console-Zugang aus GastroPilot entfernen?'))void go('remove');};

const count=new Intl.NumberFormat('de-AT',{maximumFractionDigits:0});
const ratio=new Intl.NumberFormat('de-AT',{style:'percent',maximumFractionDigits:2});
const pos=new Intl.NumberFormat('de-AT',{maximumFractionDigits:1});
const format=m=>m?[count.format(m.clicks),count.format(m.impressions),ratio.format(m.ctr),pos.format(m.position)]:['–','–','–','–'];
function table(caption,first,rows){
 const box=document.createElement('div');box.className='tablebox';box.tabIndex=0;
 const t=document.createElement('table');
 const cap=document.createElement('caption');cap.textContent=caption;t.append(cap);
 const head=t.createTHead().insertRow();
 for(const k of [first,'Klicks','Einblendungen','Klickrate','Ø Pos.']){
   const th=document.createElement('th');th.scope='col';th.textContent=k;head.append(th);
 }
 const body=t.createTBody();for(const [key,met] of rows){
   const tr=body.insertRow(),th=document.createElement('th');th.scope='row';th.textContent=key;tr.append(th);
   for(const v of format(met))tr.insertCell().textContent=v;
 }
 box.append(t);return box;
}
function displayReport(report){
 const out=el('results');
 if(!report?.periods||!Array.isArray(report.rows))return;
 const yearless=r=>r.startDate+' bis '+r.endDate;
 const labels={query:'Suchbegriff',page:'Seite',device:'Gerät',country:'Land',date:'Datum',searchAppearance:'Darstellung'};
 out.replaceChildren(table('Gesamtergebnisse', 'Zeitraum', [
   ['Aktuell · '+yearless(report.periods.current), report.current],
   ['Vorperiode · '+yearless(report.periods.previous), report.previous],
 ]));
 if(report.rows.length)out.append(table('Aufschlüsselung',labels[report.dimension]??'Kategorie',report.rows.map(v=>[v.key,v])));
 else{
   const p=document.createElement('p');p.textContent='Für diese Auswahl wurden keine einzelnen Zeilen zurückgegeben.';out.append(p);
 }
}
el('load').onclick=()=>void go('report',false,{days:Number(el('days').value),dimension:el('dimension').value});
void go('status',true);
