import {createClient} from 'https://esm.sh/@supabase/supabase-js@2.57.0';
const base='https://sjnwfwcpgwsavygewwzb.supabase.co';
const publishable='sb_publishable__tucXG-IQGUhibMqMSUzCw_5RnH_sbQ';
const db=createClient(base,publishable,{auth:{detectSessionInUrl:false}});
const node=document.getElementById('status'), start=document.getElementById('start');
const messages={not_connected:'Judiths Konto ist noch nicht verbunden.',verified:'Judiths Konto wurde geprüft und gespeichert.',
  wrong_account:'Das freigegebene Konto war nicht @JudithWalli.',owner_required:'Melde dich zuerst als Inhaber im Judith-Pilot an.',
  budget_not_available:'Der einmalige X-Kontotest ist noch nicht freigegeben. Es wurde nichts abgerufen.',
  temporary:'Der Test konnte nicht bestätigt werden. Es wurde nichts veröffentlicht.',
  reauthorization_required:'X verlangt eine neue Freigabe.',cancelled:'Die X-Freigabe wurde abgebrochen.',
  invalid:'Ungültige oder abgelaufene X-Freigabe.',disabled:'Die X-Anbindung ist noch nicht freigeschaltet.'};
const callbackResult=new URLSearchParams(location.search).get('status');
if(location.search)history.replaceState(null,'',location.pathname);
let busy=false;
async function go(action){
 if(busy)return;
 busy=true;start.disabled=true;
 try{
  const {data:{session}}=await db.auth.getSession();
  if(!session){node.textContent=messages.owner_required;return;}
  const resp=await fetch(base+'/functions/v1/judith-x-oauth',{method:'POST',
    headers:{Authorization:'Bearer '+session.access_token,apikey:publishable,'Content-Type':'application/json'},
    body:JSON.stringify({action})});
  const result=await resp.json();
  if(action==='start'&&result.status==='authorize'){
     const url=new URL(result.url);
     if(url.origin!=='https://x.com'||url.pathname!=='/i/oauth2/authorize')throw new Error('invalid');
     location.assign(url.href);return;
  }
  const status=action==='status'&&result.status==='not_connected'&&callbackResult!=='verified'&&Object.hasOwn(messages,callbackResult)?callbackResult:result.status;
  node.textContent=Object.hasOwn(messages,status)?messages[status]:messages.temporary;
  start.disabled=!['not_connected','verified','cancelled','invalid','wrong_account','budget_not_available','reauthorization_required'].includes(status);
 }catch{node.textContent=messages.temporary;}finally{busy=false;}
}
start.addEventListener('click',()=>void go('start'));
void go('status');
