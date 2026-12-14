import {createClient} from 'https://esm.sh/@supabase/supabase-js@2.57.0';
const base='https://sjnwfwcpgwsavygewwzb.supabase.co';
const publishable='sb_publishable__tucXG-IQGUhibMqMSUzCw_5RnH_sbQ';
const db=createClient(base,publishable,{auth:{detectSessionInUrl:false}});
const el=id=>document.getElementById(id);
const messages={
 owner:'Bitte melde dich zuerst als Inhaber im Friedrich-Pilot an.',
 credentials:'Der separate Meta-Login ist noch nicht eingerichtet.',
 not_connected:'Die Friedrich-Konten sind noch nicht verbunden.',
 connected:'Die Friedrich-Konten stimmen. Der Zugang wurde verschlüsselt gespeichert.',
 stored:'Der Zugang ist gespeichert.',
 verified:'Geprüft: richtige Facebook-Seite und richtiges Instagram-Konto.',
 cancelled:'Die Meta-Freigabe wurde nicht erteilt.',
 invalid:'Die Anmeldung ist ungültig.',
 wrong_account:'Meta hat nicht die erwartete Kombination für Das Friedrich geliefert.',
 permission:'Meta hat nicht alle benötigten Rechte bestätigt.',
 temporary:'Die Prüfung konnte nicht abgeschlossen werden.',
 reauthorize:'Bitte erneut bei Meta verbinden.',
 removed:'Der gespeicherte Zugang wurde entfernt.'
};
const result=new URLSearchParams(location.search).get('status');
if(result)history.replaceState(null,'',location.pathname);
let busy=false;
async function go(action,initial=false){
 if(busy)return;
 busy=true;
 for(const id of ['start','check','remove'])el(id).disabled=true;
 let status='temporary';
 try{
  const {data:{session}}=await db.auth.getSession();
  if(!session){status='owner';return;}
  const resp=await fetch(base+'/functions/v1/friedrich-meta?action='+action,{method:'POST',
    headers:{Authorization:'Bearer '+session.access_token,apikey:publishable}});
  const data=await resp.json();
  if(data.status==='redirect'&&action==='start'){
    const u=new URL(data.url);
    if(u.origin==='https://www.facebook.com'&&/^\/v\d+\.\d+\/dialog\/oauth$/.test(u.pathname))location.assign(u.href);
    return;
  }
  if(Object.hasOwn(messages,data.status))status=data.status;
 }catch{}finally{
   const shown=initial&&status!=='owner'&&Object.hasOwn(messages,result)&&(result!=='connected'||status==='stored')?result:status;
   el('status').textContent=messages[shown];
   el('start').disabled=['owner','credentials'].includes(status);
   el('check').disabled=!['verified','stored','temporary'].includes(status);
   el('remove').disabled=['owner','not_connected'].includes(status);
   busy=false;
 }
}
el('start').onclick=()=>void go('start');
el('check').onclick=()=>void go('check');
el('remove').onclick=()=>{if(confirm('Den lokal gespeicherten Meta-Zugang entfernen?'))void go('remove');};
void go('status',true);
