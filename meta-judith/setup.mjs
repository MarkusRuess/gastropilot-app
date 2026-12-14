import {createClient} from 'https://esm.sh/@supabase/supabase-js@2.57.0';
const base='https://sjnwfwcpgwsavygewwzb.supabase.co';
const publishable='sb_publishable__tucXG-IQGUhibMqMSUzCw_5RnH_sbQ';
const db=createClient(base,publishable,{auth:{detectSessionInUrl:false}});
const el=id=>document.getElementById(id);
const messages={
 owner:'Bitte melde dich zuerst als Inhaber im Judith-Pilot an.',
 credentials:'Der separate Meta-Login ist noch nicht eingerichtet.',
 not_connected:'Judiths Meta-Konten sind noch nicht verbunden.',
 connected:'Judiths Konten stimmen. Der Zugang wurde verschlüsselt gespeichert.',
 stored:'Der Zugang ist gespeichert.',
 verified:'Geprüft: richtige Facebook-Seite und richtiges Instagram-Konto.',
 cancelled:'Die Meta-Freigabe wurde nicht erteilt.',
 invalid:'Die Anmeldung ist ungültig.',
 wrong_account:'Meta hat nicht die erwartete Kombination von Judiths Konten geliefert.',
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
  const resp=await fetch(base+'/functions/v1/judith-meta?action='+action,{method:'POST',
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
const form=el('photo-preview'), previewButton=el('preview-button'), resultBox=el('preview-result');
let objectUrl, seq=0, controller;
const mode=el('photo-mode'), caption=el('photo-caption');
function clearPreview(){
 seq++;controller?.abort();previewButton.disabled=false;resultBox.hidden=true;
 el('preview-status').textContent='';
 if(objectUrl){URL.revokeObjectURL(objectUrl);objectUrl=undefined;}
}
form.addEventListener('input',clearPreview);
mode.addEventListener('change',()=>{caption.disabled=mode.value.endsWith('story');});
form.onsubmit=async e=>{
 e.preventDefault();clearPreview();
 const version=seq;controller=new AbortController();previewButton.disabled=true;
 const dest=mode.options[mode.selectedIndex].text, text=mode.value.endsWith('story')?'':caption.value;
 try{
  const {data:{session}}=await db.auth.getSession();
  if(!session){if(seq===version)el('preview-status').textContent='Bitte zuerst als Inhaber im Pilot anmelden.';return;}
  const image=el('photo-url').value;
  const r=await fetch(base+'/functions/v1/judith-meta?'+new URLSearchParams({action:'preview-photo',image}),{
   method:'POST',signal:controller.signal,headers:{Authorization:'Bearer '+session.access_token,apikey:publishable}});
  if(!r.ok||r.headers.get('content-type')!=='image/jpeg')throw Error('image');
  const bytes=await r.blob();
  if(seq!==version)return;
  objectUrl=URL.createObjectURL(bytes);
  el('preview-image').src=objectUrl;el('preview-placement').textContent=dest+' · Judith und die Torten';
  el('preview-caption').textContent=text;resultBox.hidden=false;
  el('preview-status').textContent='Vorschau bereit. Es wurde nichts gepostet.';
 }catch{if(seq===version)el('preview-status').textContent='Das Bild konnte nicht geprüft werden. Verwende einen direkten JPEG-Link von judithwalli.at.';}
 finally{if(seq===version)previewButton.disabled=false;}
};
window.addEventListener('pagehide',()=>{controller?.abort();if(objectUrl)URL.revokeObjectURL(objectUrl);});
void db.auth.getSession().then(({data:{session}})=>{previewButton.disabled=!session;});
void go('status',true);
