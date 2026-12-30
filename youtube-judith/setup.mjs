import {createClient} from 'https://esm.sh/@supabase/supabase-js@2.57.0';
import {INITIAL,FRESH_MS,controls,transition,requestHealth} from './health.mjs';
const base='https://sjnwfwcpgwsavygewwzb.supabase.co';
const publishable='sb_publishable__tucXG-IQGUhibMqMSUzCw_5RnH_sbQ';
const db=createClient(base,publishable,{auth:{detectSessionInUrl:false}});
const el=id=>document.getElementById(id);
const form=el('upload');
const buttonIds=['start','check','remove','submit'];
const messages={
 loading:'Prüfe Judiths Verbindung direkt bei YouTube …',
 owner:'Bitte melde dich zuerst als Inhaber im Judith-Pilot an. Eine separate Browser-Anmeldung bei YouTube Studio ist dafür nicht nötig.',
 credentials:'Der separate YouTube-Client oder die Kanal-ID ist noch nicht eingerichtet. Nicht erneut blind anmelden.',
 not_connected:'Kein Zugang gespeichert. Verbinde ausschließlich Judiths YouTube-Kanal einmalig.',
 stored:'Zugang gespeichert; aktuell noch nicht geprüft. Kein Upload freigegeben.',
 verified:'Verbindung geprüft: Google hat den gespeicherten Zugang erneuert und Judiths Kanal bestätigt.',
 cancelled:'Die Google-Freigabe wurde nicht erteilt.',
 invalid:'Die Anmeldung oder Eingabe ist ungültig.',
 invalid_file:'Bitte wähle eine MP4 bis 24 MB und prüfe Titel und Angaben. Verbindung anschließend erneut prüfen.',
 wrong_channel:'Google hat einen anderen YouTube-Kanal geliefert. Kein Upload freigegeben.',
 permission:'Google hat die benötigten YouTube-Berechtigungen nicht erteilt. Kein Upload freigegeben.',
 offline:'Google hat keinen dauerhaften Zugriff erteilt.',
 temporary:'Verbindung aktuell nicht bestätigt. Bitte später prüfen, nicht vorsorglich erneut anmelden.',
 reauthorize:'Google verlangt eine erneute Freigabe. Verbinde genau Judiths Kanal; nicht über den Browser-Login bei Studio.',
 removed:'Der gespeicherte Zugang wurde entfernt. Die Freigabe kann auch bei Google widerrufen werden.',
 redirect:'Die sichere Google-Freigabe wird geöffnet.',
 uploaded_private:'YouTube hat das Video privat angenommen. Die Verarbeitung kann noch laufen.',
 duplicate:'Diese Datei wurde bereits hochgeladen und nicht erneut gesendet.',
 unknown:'Ergebnis unklar. Prüfe YouTube Studio, bevor du den Upload wiederholst.'
};
// The callback query is user-controlled. Never display it as proof of
// success, stored access, or current account. A fresh check is mandatory.
if(location.search)history.replaceState(null,'',location.pathname);
let busy=false,state={...INITIAL},lastAttempt=0;
function render(){
 const c=controls(state);
 for(const id of buttonIds)el(id).disabled=busy||!c[id==='submit'?'upload':id];
 form.hidden=!c.upload;
}
function statusText(){
 const stamp=state.status==='verified'&&Number.isFinite(state.verifiedAt)
  ?' · '+new Date(state.verifiedAt).toLocaleTimeString('de-AT',{timeZone:'Europe/Vienna',hour:'2-digit',minute:'2-digit'})+' Uhr':'';
 return (messages[state.status]||messages.temporary)+stamp;
}
async function go(action,{body}={}){
 if(busy)return;
 busy=true;lastAttempt=Date.now();
 for(const id of buttonIds)el(id).disabled=true;
 el('status').textContent=action==='upload'?'Lade privat zu YouTube hoch …':'Prüfe …';
 let answer={status:action==='upload'?'unknown':'temporary'};
 try{
   const {data:{session}}=await db.auth.getSession();
   answer=await requestHealth(action,session?.access_token,body);
   if(answer.status==='redirect'){
     location.assign(answer.url);
     return;
   }
   if(['uploaded_private','duplicate'].includes(answer.status)&&answer.videoId){
     const a=document.createElement('a');a.textContent='Privates Video in YouTube Studio ansehen';
     a.href='https://studio.youtube.com/video/'+answer.videoId+'/edit';a.rel='noreferrer';el('receipt').replaceChildren(a);
   }
 }catch{}finally{
   state=transition(state,action,answer.status);
   el('status').textContent=statusText();
   busy=false;render();
 }
}
el('start').onclick=()=>{if(controls(state).start)void go('start');};
el('check').onclick=()=>void go('check');
el('remove').onclick=()=>{if(controls(state).remove&&confirm('Den gespeicherten Zugriff auf Judiths Kanal entfernen?'))void go('remove');};
form.onsubmit=e=>{
 e.preventDefault();
 if(busy)return;
 if(!controls(state).upload){
  el('status').textContent='Bitte die Verbindung erneut prüfen. Kein Upload gesendet.';
  render();return;
 }
 const body=new FormData(form),file=body.get('file');
 if(!file?.size||file.size>24*1024*1024){el('status').textContent=messages.invalid_file;return;}
 el('receipt').replaceChildren();void go('upload',{body});
};
// Recheck once when returning to the tab after the evidence becomes stale.
// Not a background polling loop. The server independently validates the
// owner and exact channel again before any private upload.
document.addEventListener('visibilitychange',()=>{
 if(document.visibilityState==='visible'&&!busy&&state.status!=='owner'&&Date.now()-lastAttempt>=FRESH_MS){
  render();void go('check');
 }
});
render();
void go('check');
