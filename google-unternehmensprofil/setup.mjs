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
   el('google-posts').hidden=!['stored','verified','connected'].includes(s);
   busy=false;
 }
}
el('start').onclick=()=>void go('start');
el('check').onclick=()=>void go('check');
el('remove').onclick=()=>{if(confirm('Den gespeicherten Google-Zugang aus GastroPilot entfernen?'))void go('remove');};
void go('status',true);
const postLabels={
 posts_api_disabled:'Google hat die Beitrags-API für dieses Projekt noch nicht aktiviert.',
 posts_denied:'Google erlaubt diesen Beitragszugriff noch nicht.',
 posts_unavailable:'Google-Beiträge sind aktuell nicht abrufbar.',
 reauthorize:messages.reauthorize, owner:messages.owner, limit:messages.limit, temporary:messages.temporary,
 write_disabled:'Direktes Veröffentlichen ist noch nicht freigeschaltet.',
 invalid_post:'Bitte Beitragstext und ggf. einen direkten Link zu einem JPG oder PNG auf dasfriedrich.at prüfen.',
 duplicate_post:'Dieser Entwurf wurde bereits bearbeitet. Bitte Beiträge prüfen, bevor du ihn erneut einreichst.',
 post_uncertain:'Google hat den Eingang nicht eindeutig bestätigt. Bitte Beiträge prüfen und nicht erneut senden.',
};
const labelState={LIVE:'Sichtbar',PROCESSING:'In Prüfung',REJECTED:'Abgelehnt',UNKNOWN:'Status offen'};
async function postCall(q){
 const {data:{session}}=await db.auth.getSession();
 if(!session)return {status:'owner'};
 const r=await fetch(base+'/functions/v1/google-business-profile-oauth',{
   method:'POST',headers:{Authorization:'Bearer '+session.access_token,apikey:publishable,'Content-Type':'application/json'},
   body:JSON.stringify(q)
 });
 return r.json();
}
let postBusy=false;
async function postTask(fn){
 if(postBusy)return;
 postBusy=true;
 const controls=['load-posts','draft-preview','draft-send'].map(el);
 controls.forEach(b=>b.disabled=true);
 el('posts-status').textContent='Prüfe …';
 try{await fn();}catch{el('posts-status').textContent=postLabels.temporary;}
 finally{controls.forEach(b=>b.disabled=false);postBusy=false;}
}
let readyDraft=null;
function resetDraft(){readyDraft=null;el('draft-confirm').hidden=true;}
const postInputs=['draft-summary','draft-photo','draft-cta'].map(el);
postInputs.forEach(input=>input.oninput=resetDraft);
el('load-posts').onclick=()=>void postTask(async()=>{
 const result=await postCall({action:'posts'});
 const list=el('posts-list');list.replaceChildren();
 resetDraft();
 if(result.status!=='posts_ok'){
   el('post-editor').hidden=true;
   el('posts-status').textContent=postLabels[result.status]??postLabels.temporary;return;
 }
 el('post-editor').hidden=!result.writeEnabled;
 el('posts-status').textContent=result.posts.length?'Direkt von Google geladen.':'Google hat keine Beiträge zurückgegeben.';
 if(!result.writeEnabled)el('posts-status').textContent+=' Direktes Veröffentlichen ist noch nicht freigeschaltet.';
 for(const post of result.posts){
   const li=document.createElement('li');
   li.textContent=(labelState[post.state]??'Status offen')+' · '+post.summary.split('\n')[0];list.append(li);
 }
});
el('draft-preview').onclick=()=>void postTask(async()=>{
 resetDraft();
 const [summary,photoUrl,actionType]=postInputs.map(el=>el.value.trim());
 const ctaUrl={ORDER:'https://dasfriedrich.at/friedrich-shop/',LEARN_MORE:'https://dasfriedrich.at/broetchen-bestellen/'}[actionType]??'';
 const post={summary,photoUrl,actionType,ctaUrl};
 const result=await postCall({action:'preview_post',post});
 if(result.status!=='preview_ok'){el('posts-status').textContent=postLabels[result.status]??postLabels.temporary;return;}
 if(postInputs.some((input,i)=>input.value.trim()!==[summary,photoUrl,actionType][i])){
   el('posts-status').textContent='Der Text wurde geändert. Bitte nochmals prüfen.';return;
 }
 readyDraft={post,confirmation:result.confirmation};
 el('draft-render').textContent=result.draft.summary;
 el('draft-links').textContent=[result.draft.callToAction?.url,result.draft.media?.[0]?.sourceUrl].filter(Boolean).join(' · ');
 el('draft-confirm').hidden=false;
 el('posts-status').textContent='Entwurf geprüft. Noch nichts veröffentlicht.';
});
el('draft-send').onclick=()=>void postTask(async()=>{
 if(!readyDraft){el('posts-status').textContent=postLabels.invalid_post;return;}
 const payload=readyDraft;resetDraft();
 try{
   const result=await postCall({action:'publish',...payload});
   el('posts-status').textContent=result.status==='post_accepted'
     ? 'Google hat den Beitrag angenommen. Status: '+(labelState[result.post.state]??'offen')+'.'
     : postLabels[result.status]??postLabels.post_uncertain;
 }catch{el('posts-status').textContent=postLabels.post_uncertain;}
});
