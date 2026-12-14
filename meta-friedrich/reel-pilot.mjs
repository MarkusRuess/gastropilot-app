import {createClient} from 'https://esm.sh/@supabase/supabase-js@2.57.0';
const base='https://sjnwfwcpgwsavygewwzb.supabase.co';
const key='sb_publishable__tucXG-IQGUhibMqMSUzCw_5RnH_sbQ';
const db=createClient(base,key,{auth:{detectSessionInUrl:false}});
const el=id=>document.getElementById('reel-'+id);
const file=el('file'), channel=el('channel'), panel=el('owner'), status=el('job-status'), link=el('link');
const destination={facebook:'Facebook · Das Friedrich',instagram:'Instagram · @_dasfriedrich'};
const messages={
 staged:'Video privat hochgeladen. Noch nicht veröffentlicht. Prüfe den Status.',
 ready:'Video bei Meta bereit. Es wurde noch nicht veröffentlicht.',
 held:'Der letzte Schritt ist unklar oder läuft noch. Nichts erneut hochladen oder veröffentlichen. Prüfe den Status oder den Meta Planer.',
 processing:'Meta verarbeitet das Video. Prüfe den Status später erneut.',
 submitted:'Veröffentlichung an Meta übermittelt. Sichtbarkeit noch nicht bestätigt.',
 published:'Bei Meta als veröffentlicht bestätigt.',
 expired:'Diese private Bereitstellung ist abgelaufen. Bitte im Meta Planer prüfen.',
 file:'Für den privaten Upload ist eine lesbare MP4/MOV bis 32 MB nötig.',
 disabled:'Das direkte Veröffentlichen ist noch nicht freigeschaltet.',
 not_connected:'Bitte zuerst Meta für Das Friedrich verbinden.',
 reauthorize:'Bitte die Friedrich-Meta-Verbindung neu bestätigen.',
 temporary:'Der Schritt konnte nicht bestätigt werden. Bitte nicht erneut absenden; Status prüfen.'
};
let preflight=false, busy=false, stage=false,publish=false,generation=0,job=null,phase=null;
function buttons(){
 el('stage').disabled=busy||!stage||!preflight||!!job;
 el('refresh').disabled=busy||!job;
 el('publish').disabled=busy||!publish||!job||phase!=='ready';
 el('caption').disabled=busy||!!job;
 file.disabled=busy;
 channel.disabled=busy;
}
async function request(action,{target=channel.value,record,body,caption,confirmTarget}={}){
 const {data:{session}}=await db.auth.getSession();
 if(!session)return {status:'owner'};
 const query=new URLSearchParams({action,channel:target});
 if(record)query.set('job',record);
 const headers={Authorization:'Bearer '+session.access_token,apikey:key};
 if(body){headers['Content-Type']='application/octet-stream';headers['x-reel-caption']=encodeURIComponent(caption);}
 if(confirmTarget)headers['x-reel-confirm']=target;
 const r=await fetch(base+'/functions/v1/friedrich-meta?'+query,{method:'POST',headers,body});
 return r.json();
}
function reset(){
 ++generation;job=null;phase=null;status.textContent='';link.hidden=true;link.removeAttribute('href');buttons();
}
const storage=target=>'gastro-pilot:friedrich-reel-job:'+target;
function restore(){
 try{const id=sessionStorage.getItem(storage(channel.value));
 if(id){job=id;status.textContent='Status des letzten Vorgangs prüfen. Ein laufender Upload wird nicht automatisch wiederholt.';}}
 catch{}buttons();
}
async function act(type){
 if(busy)return;
 const target=channel.value, n=generation;
 if(type==='reel-stage'&&(!stage||!preflight||job))return;
 if(type==='reel-publish'&&(!publish||phase!=='ready'||!window.confirm('Jetzt öffentlich auf '+destination[target]+' veröffentlichen?')))return;
 const video=file.files?.[0],record=job;
 if(type==='reel-stage'&&(!video||video.size>32*1024*1024)){status.textContent=messages.file;return;}
 busy=true;buttons();
 status.textContent=type==='reel-stage'?'Privater Upload läuft. Noch kein Beitrag.':'Meta wird geprüft …';
 try{
  const result=await request(type,{target,record,body:type==='reel-stage'?video:undefined,caption:el('caption').value,confirmTarget:type==='reel-publish'});
  if(n!==generation)return;
  phase=result.status;
  if(result.job){
    job=result.job;
    try{sessionStorage.setItem(storage(target),job);}catch{}
  }
  status.textContent=messages[phase]??'Die Aktion wurde nicht bestätigt.';
  if(phase==='published'&&result.link){
   const u=new URL(result.link);
   const domain=target==='facebook'?/^(www\.)?facebook\.com$/:/^(www\.)?instagram\.com$/;
   if(u.protocol==='https:'&&domain.test(u.host)&&!u.username&&!u.password){link.href=u.href;link.hidden=false;}
  }
 }catch{if(n===generation){phase='held';stage=false;status.textContent=messages.temporary;}}
 finally{busy=false;buttons();}
}
file.addEventListener('reel:preflight',event=>{preflight=event.detail;buttons();});
file.addEventListener('change',reset);
channel.addEventListener('change',()=>{reset();restore();});
el('stage').onclick=()=>void act('reel-stage');
el('refresh').onclick=()=>void act('reel-status');
el('publish').onclick=()=>void act('reel-publish');
db.auth.onAuthStateChange(event=>{if(event==='SIGNED_OUT'){stage=false;publish=false;panel.hidden=true;reset();}});
try{
 const config=await request('reel-capability');
 if(config?.status==='capability'&&config.stage===true){stage=true;publish=config.publish===true;panel.hidden=false;restore();}
}catch{}
