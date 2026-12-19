import {createClient} from 'https://esm.sh/@supabase/supabase-js@2.57.0';
const base='https://sjnwfwcpgwsavygewwzb.supabase.co';
const publishable='sb_publishable__tucXG-IQGUhibMqMSUzCw_5RnH_sbQ';
const db=createClient(base,publishable,{auth:{detectSessionInUrl:false}});
const status=document.getElementById('status');
const buttons=['start','check','remove'].map(id=>document.getElementById(id));
const m={owner:'Bitte zuerst als Markus im Pilot anmelden.', credentials:'Der Login ist noch nicht eingerichtet.',
 not_connected:'Kein Zugang gespeichert.', connected:'Instagram-Zugang geprüft und gespeichert.',
 stored:'Zugang gespeichert. Für den Live-Test „Verbindung prüfen“ wählen.',verified:'Richtiges Konto: @mrschwanberg.',
 cancelled:'Keine Freigabe erteilt.',invalid:'Ungültige Anmeldung.', wrong_account:'Das gewählte Instagram-Konto war nicht @mrschwanberg.',
 removed:'Der Zugang wurde entfernt.',temporary:'Die Prüfung konnte nicht abgeschlossen werden.',reauthorize:'Erneute Freigabe nötig.'};
const callback=new URLSearchParams(location.search).get('status');
if(callback)history.replaceState(null,'',location.pathname);
let busy=false;
async function go(action,initial=false){
 if(busy)return;busy=true;buttons.forEach(b=>b.disabled=true);let s='temporary';
 try{
  const {data:{session}}=await db.auth.getSession();
  if(!session){s='owner';return;}
  const resp=await fetch(base+'/functions/v1/markus-instagram-verify?action='+action,{method:'POST',
    headers:{Authorization:'Bearer '+session.access_token,apikey:publishable}});
  const out=await resp.json();
  if(out.status==='redirect'&&action==='start'){
   const u=new URL(out.url);if(u.origin==='https://www.instagram.com'&&u.pathname==='/oauth/authorize')location.assign(u.href);return;
  }
  if(Object.hasOwn(m,out.status))s=out.status;
 }catch{}finally{
  status.textContent=m[initial&&s!=='owner'&&Object.hasOwn(m,callback)&&(callback!=='connected'||s==='stored')?callback:s];
  buttons[0].disabled=['owner','credentials'].includes(s);
  buttons[1].disabled=!['verified','stored','temporary'].includes(s);
  buttons[2].disabled=['owner','not_connected','credentials'].includes(s);
  busy=false;
 }
}
buttons[0].onclick=()=>void go('start');
buttons[1].onclick=()=>void go('check');
buttons[2].onclick=()=>{if(confirm('Den gespeicherten Instagram-Zugang entfernen?'))void go('remove');};
void go('status',true);
