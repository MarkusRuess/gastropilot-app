import {createClient} from 'https://esm.sh/@supabase/supabase-js@2.57.0';
import {connectionResponse,probeGoogleConnection,connectionControls} from './connection-health.mjs?v=20261230-offline-health';
const base='https://sjnwfwcpgwsavygewwzb.supabase.co';
const publishable='sb_publishable__tucXG-IQGUhibMqMSUzCw_5RnH_sbQ';
const db=createClient(base,publishable,{auth:{detectSessionInUrl:false}});
const el=id=>document.getElementById(id);
const buttons=['start','check','remove'].map(el);
const messages={
 owner:'Bitte melde dich zuerst einmal als Inhaber im Friedrich-Pilot an. Der gespeicherte Google-Zugang wurde dadurch nicht entfernt.',
 credentials:'Der Google-Client ist noch nicht einsatzbereit. Bitte die beiden hinterlegten Werte prüfen.',
 not_connected:'Das Friedrich ist noch nicht verbunden.',
 connected:'Das richtige Google-Unternehmensprofil wurde gelesen und der Zugang verschlüsselt gespeichert.',
 stored:'Der Zugang ist gespeichert, aber noch nicht live bestätigt.',
 verified:'Dauerhafter Zugang live geprüft: Das Friedrich ist direkt bei Google lesbar. Kein erneutes Google-Login nötig. Es wurde nichts veröffentlicht.',
 cancelled:'Die Google-Freigabe wurde nicht erteilt. Es wurde nichts geändert.',
 invalid:'Diese Anmeldung ist nicht mehr gültig. Bitte neu starten.',
 permission:'Google hat die Abfrage nicht erlaubt. Bitte Google-Konto, API-Aktivierung und Profilrechte prüfen.',
 missing:'Dieses Google-Konto hat das erwartete Profil von Das Friedrich nicht geliefert.',
 offline:'Google hat keinen dauerhaften Zugriff erteilt. Bitte die Verbindung erneut starten.',
 temporary:'Vorübergehend nicht prüfbar. Bitte „Verbindung testen“ verwenden; nicht neu verbinden.',
 limit:'Google hat die Abfrage begrenzt. Bitte später die Verbindung testen, nicht neu verbinden.',
 reauthorize:'Google verlangt eine erneute Freigabe. Bitte „Mit Google verbinden“ wählen.',
 removed:'Der lokal gespeicherte Zugang wurde entfernt. Die Google-Freigabe kannst du zusätzlich im Google-Konto widerrufen.'
};
// The callback query is only a navigation hint. A positive display is based
// exclusively on the current owner-authorized live refresh check.
if(new URLSearchParams(location.search).has('status'))history.replaceState(null,'',location.pathname);
let busy=false,knownStored=false;
async function go(action){
 if(busy)return;
 busy=true;for(const b of buttons)b.disabled=true;
 el('status').textContent='Prüfe den gespeicherten Zugang direkt bei Google …';
 let s='temporary',checkedAt=null;
 try{
   const {data:{session}}=await db.auth.getSession();
   if(!session){s='owner';knownStored=false;return;}
   async function call(step){
     const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),35000);
     try{
       const response=await fetch(base+'/functions/v1/google-business-profile-oauth',{
         method:'POST',headers:{Authorization:'Bearer '+session.access_token,apikey:publishable,'Content-Type':'application/json'},
         body:JSON.stringify({action:step}),cache:'no-store',redirect:'error',signal:controller.signal
       });
       return {ok:response.ok,data:await response.json()};
     }finally{clearTimeout(timeout);}
   }
   if(action==='check'){
     const health=await probeGoogleConnection(call);
     s=health.status;knownStored=health.stored;
     if(s==='verified')checkedAt=new Date();
   }else{
     const reply=await call(action);
     if(reply.ok&&reply.data?.status==='redirect'&&action==='start'){
       const dest=new URL(reply.data.url);
       if(dest.origin==='https://accounts.google.com'&&dest.pathname==='/o/oauth2/v2/auth'&&
         dest.searchParams.get('access_type')==='offline'&&dest.searchParams.get('code_challenge_method')==='S256'){
         location.assign(dest.href);return;
       }
     }
     s=connectionResponse(action,reply);
     if(s==='removed'||s==='owner'||s==='not_connected')knownStored=false;
   }
 }catch{}finally{
   const controls=connectionControls({status:s,stored:knownStored});
   el('status').textContent=messages[s]??messages.temporary;
   if(checkedAt)el('status').textContent+=' · Geprüft um '+checkedAt.toLocaleTimeString('de-AT',{timeZone:'Europe/Vienna',hour:'2-digit',minute:'2-digit'})+' Uhr.';
   el('start').disabled=!controls.connect;el('check').disabled=!controls.check;el('remove').disabled=!controls.remove;
   el('google-posts').hidden=!controls.friedrichPosts;
   el('park-connection').hidden=!controls.parkCheck;
   el('park-draft').hidden=true;parkConfirmation=null;resetDraft();closeEdit();
   // A previous page view or prepared draft is not proof of current permission.
   busy=false;
 }
}
el('start').onclick=()=>void go('start');
el('check').onclick=()=>void go('check');
el('remove').onclick=()=>{if(confirm('Den gespeicherten Google-Zugang aus GastroPilot entfernen?'))void go('remove');};
const postLabels={
 posts_api_disabled:'Google hat die Beitrags-API für dieses Projekt noch nicht aktiviert.',
 posts_denied:'Google erlaubt diesen Beitragszugriff noch nicht.',
 posts_unavailable:'Google-Beiträge sind aktuell nicht abrufbar.',
 reauthorize:messages.reauthorize, owner:messages.owner, limit:messages.limit, temporary:messages.temporary,
 write_disabled:'Direktes Veröffentlichen ist noch nicht freigeschaltet.',
 invalid_post:'Bitte Beitragstext und ggf. einen direkten Link zu einem JPG oder PNG auf dasfriedrich.at prüfen.',
 stale_post:'Der Beitrag hat sich inzwischen geändert. Bitte Beiträge neu laden und die Änderung erneut prüfen.',
 post_not_editable:'Dieser Beitrag kann gerade nicht bearbeitet werden.',
 post_unchanged:'Der neue Text ist identisch. Es wurde nichts geändert.',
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
 const controls=['load-posts','draft-preview','draft-send','edit-preview','edit-send','edit-cancel'].map(el);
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
 resetDraft();closeEdit();
 if(result.status!=='posts_ok'){
   el('post-editor').hidden=true;
   el('posts-status').textContent=postLabels[result.status]??postLabels.temporary;return;
 }
 el('post-editor').hidden=!result.writeEnabled;
 el('posts-status').textContent=result.posts.length?'Direkt von Google geladen.':'Google hat keine Beiträge zurückgegeben.';
 if(!result.writeEnabled)el('posts-status').textContent+=' Direktes Veröffentlichen ist noch nicht freigeschaltet.';
 for(const post of result.posts){
   const li=document.createElement('li');
   li.textContent=(labelState[post.state]??'Status offen')+' · '+(post.summary.trim().split('\n')[0]||'Beitrag ohne Text');
   if(result.writeEnabled&&post.state==='LIVE'&&post.summary.trim()){
     const button=document.createElement('button');button.type='button';button.textContent='Text bearbeiten';
     button.onclick=()=>{if(!postBusy)openEdit(post);};li.append(' ',button);
   }
   list.append(li);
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
let editingId=null,editReady=null;
function resetEdit(){editReady=null;el('edit-confirm').hidden=true;}
function closeEdit(){editingId=null;resetEdit();el('edit-editor').hidden=true;el('edit-summary').value='';}
function openEdit(post){
 resetEdit();editingId=post.id;el('edit-summary').value=post.summary;el('edit-editor').hidden=false;
 el('posts-status').textContent='Nur der Text kann geändert werden. Foto und Bestellbutton bleiben unverändert.';
 el('edit-summary').focus();
}
el('edit-summary').oninput=resetEdit;
el('edit-cancel').onclick=closeEdit;
el('edit-preview').onclick=()=>void postTask(async()=>{
 resetEdit();
 const id=editingId,summary=el('edit-summary').value.trim();
 if(!id){el('posts-status').textContent=postLabels.post_not_editable;return;}
 const result=await postCall({action:'preview_edit',id,summary});
 if(result.status!=='edit_preview_ok'){el('posts-status').textContent=postLabels[result.status]??postLabels.temporary;return;}
 if(id!==editingId||summary!==el('edit-summary').value.trim()){
   el('posts-status').textContent='Der Entwurf wurde geändert. Bitte nochmals prüfen.';return;
 }
 editReady={id,summary,confirmation:result.confirmation};
 el('edit-before').textContent=result.current;el('edit-after').textContent=result.updated;
 el('edit-confirm').hidden=false;el('posts-status').textContent='Vorschau bereit. Noch nichts geändert.';
});
el('edit-send').onclick=()=>void postTask(async()=>{
 if(!editReady){el('posts-status').textContent=postLabels.invalid_post;return;}
 const payload=editReady;resetEdit();
 try{
   const result=await postCall({action:'edit_post',...payload});
   if(result.status==='edit_accepted'){
     closeEdit();
     el('posts-status').textContent='Google hat den Text übernommen. Status: '+(labelState[result.post.state]??'offen')+'. Beiträge neu laden, um die Liste zu aktualisieren.';
   }else el('posts-status').textContent=postLabels[result.status]??postLabels.post_uncertain;
 }catch{el('posts-status').textContent=postLabels.post_uncertain;}
});

let parkConfirmation=null;
const parkMessages={
 park_duplicate_post:'Für heute ist schon ein Beitrag vorhanden oder dieser Text wurde bereits eingereicht.',
 park_duplicate_check_unavailable:'Der Tagesplan konnte nicht sicher geprüft werden. Es wurde nichts eingereicht.',
 park_write_uncertain:'Google hat die Einreichung nicht eindeutig bestätigt. Bitte nicht erneut absenden.',
 park_write_denied:'Google erlaubt die Veröffentlichung für Friedrichpark derzeit nicht.',
 write_disabled:'Veröffentlichen ist derzeit nicht freigeschaltet.',
 park_missing:'Google liefert Friedrichpark nicht für das verbundene Google-Konto.',
 park_mismatch:'Friedrichpark konnte nicht eindeutig der Werkstraße 3 in Oberwaltersdorf zugeordnet werden.',
 park_denied:'Google erlaubt die Abfrage von Friedrichpark für dieses Konto derzeit nicht.',
 park_posts_denied:'Das Profil wurde gefunden, aber Google hat das Lesen der Friedrichpark-Beiträge noch nicht bestätigt.',
 reauthorize:messages.reauthorize, owner:messages.owner, not_connected:messages.not_connected, temporary:messages.temporary
};
el('park-check').onclick=async()=>{
 const b=el('park-check'),out=el('park-status');
 b.disabled=true;parkConfirmation=null;el('park-draft').hidden=true;out.textContent='Prüfe Friedrichpark direkt bei Google …';
 try{
   const r=await postCall({action:'check_park'});
   out.textContent=r.status==='park_posts_ok'
     ? 'Friedrichpark bestätigt. Beiträge sind direkt bei Google lesbar. '+(r.today?'Heute liegt bereits ein Beitrag vor.':'Es wurde nichts veröffentlicht.')
     : (parkMessages[r.status]??messages.temporary);
   if(r.status==='park_posts_ok'&&typeof r.draft?.summary==='string'&&typeof r.confirmation==='string'){
     parkConfirmation=r.confirmation;el('park-preview').textContent=r.draft.summary;el('park-draft').hidden=false;
   }
 }catch{out.textContent=messages.temporary;}
 finally{b.disabled=false;}
};

el('park-publish').onclick=async()=>{
 if(!parkConfirmation)return;
 const c=parkConfirmation,out=el('park-status'),b=el('park-check');
 parkConfirmation=null;el('park-draft').hidden=true;b.disabled=true;out.textContent='Reiche den Beitrag bei Google ein …';
 try{
   const r=await postCall({action:'publish_park',confirmation:c});
   out.textContent=r.status==='park_post_accepted'
     ? 'Google hat den Friedrichpark-Beitrag angenommen. Status: '+(labelState[r.state]??'offen')+'.'
     : (parkMessages[r.status]??messages.temporary);
 }catch{out.textContent=parkMessages.park_write_uncertain;}
 finally{b.disabled=false;}
};

// Start only after every editor and connection control has been initialized.
void go('check');
