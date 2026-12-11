import {createClient} from 'https://esm.sh/@supabase/supabase-js@2.57.0';
const base='https://sjnwfwcpgwsavygewwzb.supabase.co';
const publishable='sb_publishable__tucXG-IQGUhibMqMSUzCw_5RnH_sbQ';
const db=createClient(base,publishable,{auth:{detectSessionInUrl:false}});
const el=id=>document.getElementById(id);
const buttons=['start','check','remove'].map(el);
const messages={
 owner:'Bitte melde dich zuerst als Inhaber im Friedrich-Pilot an und öffne danach diese Seite erneut.',
 credentials:'Der Google-Client ist noch nicht einsatzbereit. Bitte die beiden hinterlegten Werte prüfen.',
 not_connected:'Das Friedrich ist noch nicht verbunden.',
 connected:'Das richtige Google-Unternehmensprofil wurde gelesen und der Zugang verschlüsselt gespeichert.',
 stored:'Der Zugang ist gespeichert. Mit „Verbindung testen“ prüfst du, ob er noch funktioniert.',
 verified:'Verbindung geprüft: Das Friedrich ist bei Google lesbar. Es wurde nichts veröffentlicht.',
 cancelled:'Die Google-Freigabe wurde nicht erteilt. Es wurde nichts geändert.',
 invalid:'Diese Anmeldung ist nicht mehr gültig. Bitte neu starten.',
 permission:'Google hat die Abfrage nicht erlaubt. Bitte Google-Konto, API-Aktivierung und Profilrechte prüfen.',
 missing:'Dieses Google-Konto hat das erwartete Profil von Das Friedrich nicht geliefert.',
 offline:'Google hat keinen dauerhaften Zugriff erteilt. Bitte die Verbindung erneut starten.',
 temporary:'Die Prüfung konnte nicht abgeschlossen werden. Bitte später nochmals versuchen.',
 limit:'Google hat die Abfrage begrenzt. Bitte später nochmals versuchen.',
 reauthorize:'Google verlangt eine erneute Freigabe. Bitte „Mit Google verbinden“ wählen.',
 removed:'Der lokal gespeicherte Zugang wurde entfernt. Die Google-Freigabe kannst du zusätzlich im Google-Konto widerrufen.'
};
const result=new URLSearchParams(location.search).get('status');
if(result)history.replaceState(null,'',location.pathname);
let busy=false;
async function go(action,initial=false){
 if(busy)return;
 busy=true;for(const b of buttons)b.disabled=true;
 if(!initial)el('status').textContent='Prüfe …';
 let s='temporary';
 try{
   const {data:{session}}=await db.auth.getSession();
   if(!session){s='owner';return;}
   const response=await fetch(base+'/functions/v1/google-business-profile-oauth',{
     method:'POST',headers:{Authorization:'Bearer '+session.access_token,apikey:publishable,'Content-Type':'application/json'},
     body:JSON.stringify({action})
   });
   const {status,url}=await response.json();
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
   busy=false;
 }
}
el('start').onclick=()=>void go('start');
el('check').onclick=()=>void go('check');
el('remove').onclick=()=>{if(confirm('Den gespeicherten Google-Zugang aus GastroPilot entfernen?'))void go('remove');};
void go('status',true);
