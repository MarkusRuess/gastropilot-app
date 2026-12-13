import {createClient} from 'https://esm.sh/@supabase/supabase-js@2.57.0';
const base='https://sjnwfwcpgwsavygewwzb.supabase.co';
const publishable='sb_publishable__tucXG-IQGUhibMqMSUzCw_5RnH_sbQ';
const db=createClient(base,publishable,{auth:{detectSessionInUrl:false}});
const el=id=>document.getElementById(id);
const form=el('upload');
const buttonIds=['start','check','remove','submit'];
const messages={
 owner:'Bitte melde dich zuerst als Inhaber im Judith-Pilot an.',
 credentials:'Der separate YouTube-Client oder die Kanal-ID ist noch nicht eingerichtet.',
 not_connected:'Judiths YouTube-Kanal ist noch nicht verbunden.',
 connected:'Der Kanal stimmt. Der Zugang wurde verschlüsselt gespeichert.',
 stored:'Der Zugang ist gespeichert.',
 verified:'Verbindung geprüft: Der autorisierte Kanal ist Judiths Kanal.',
 cancelled:'Die Google-Freigabe wurde nicht erteilt.',
 invalid:'Die Anmeldung oder Eingabe ist ungültig.',
 invalid_file:'Bitte wähle eine MP4 bis 24 MB und prüfe Titel und Angaben.',
 wrong_channel:'Das ausgewählte Google-Konto hat einen anderen YouTube-Kanal geliefert.',
 permission:'Google hat die benötigten YouTube-Berechtigungen nicht erteilt.',
 offline:'Google hat keinen dauerhaften Zugriff erteilt.',
 temporary:'Die Prüfung konnte nicht abgeschlossen werden.',
 reauthorize:'Google verlangt eine erneute Freigabe.',
 removed:'Der gespeicherte Zugang wurde entfernt. Die Freigabe kann auch bei Google widerrufen werden.',
 uploaded_private:'YouTube hat das Video privat angenommen. Die Verarbeitung kann noch laufen.',
 duplicate:'Diese Datei wurde bereits hochgeladen und nicht erneut gesendet.',
 unknown:'Ergebnis unklar. Prüfe YouTube Studio, bevor du den Upload wiederholst.'
};
const result=new URLSearchParams(location.search).get('status');
if(result)history.replaceState(null,'',location.pathname);
let busy=false,linked=false;
async function go(action,{initial=false,body}={}){
 if(busy)return;
 busy=true;for(const id of buttonIds)el(id).disabled=true;
 let status='temporary';
 if(!initial)el('status').textContent=action==='upload'?'Lade privat zu YouTube hoch …':'Prüfe …';
 try{
   const {data:{session}}=await db.auth.getSession();
   if(!session){status='owner';linked=false;return;}
   const headers={Authorization:'Bearer '+session.access_token,apikey:publishable};
   if(!body)headers['Content-Type']='application/json';
   const resp=await fetch(base+'/functions/v1/judith-youtube'+(body?'?action=upload':''),{
     method:'POST',headers,body:body||JSON.stringify({action})
   });
   const data=await resp.json();
   if(data.status==='redirect'&&action==='start'){
     const url=new URL(data.url);
     if(url.origin==='https://accounts.google.com'&&url.pathname==='/o/oauth2/v2/auth')location.assign(url.href);
     return;
   }
   if(Object.hasOwn(messages,data.status))status=data.status;
   if(['stored','verified','uploaded_private','duplicate'].includes(status))linked=true;
   if(['owner','not_connected','credentials','removed','wrong_channel','reauthorize'].includes(status))linked=false;
   if(['uploaded_private','duplicate'].includes(status)&&/^[A-Za-z0-9_-]{11}$/.test(data.videoId??'')){
     const a=document.createElement('a');a.textContent='Privates Video in YouTube Studio ansehen';
     a.href='https://studio.youtube.com/video/'+data.videoId+'/edit';a.rel='noreferrer';el('receipt').replaceChildren(a);
   }
 }catch{}finally{
   const display=initial&&status!=='owner'&&Object.hasOwn(messages,result)&&(result!=='connected'||linked)?result:status;
   el('status').textContent=messages[display];
   for(const id of buttonIds)el(id).disabled=status==='owner';
   el('check').disabled=!linked;el('remove').disabled=!linked;el('submit').disabled=!linked;
   form.hidden=!linked;busy=false;
 }
}
el('start').onclick=()=>void go('start');
el('check').onclick=()=>void go('check');
el('remove').onclick=()=>{if(confirm('Den gespeicherten Zugriff auf Judiths Kanal entfernen?'))void go('remove');};
form.onsubmit=e=>{
 e.preventDefault();
 const body=new FormData(form), file=body.get('file');
 if(!file?.size||file.size>24*1024*1024){el('status').textContent=messages.invalid_file;return;}
 el('receipt').replaceChildren();void go('upload',{body});
};
void go('status',{initial:true});
