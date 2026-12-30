import {connectors,checkConnection,descriptions} from './connections.mjs';
let run=0,cleanup=()=>{};
const get=id=>document.getElementById(id);
const AUTH_MARKER='sb-sjnwfwcpgwsavygewwzb-auth-token';
const INTERVAL=15*60*1000;
const TIMEOUT=35000;
function make(tag,content){const e=document.createElement(tag);e.textContent=content;return e;}
function hasOwnerMarker(){try{return !!localStorage.getItem(AUTH_MARKER);}catch{return false;}}
function viennaTime(value){return new Date(value).toLocaleTimeString('de-AT',{timeZone:'Europe/Vienna',hour:'2-digit',minute:'2-digit'});}
export function mountConnections(brand,loadClient){
 cleanup();
 const version=++run,controllers=new Set(),checks=[],results=get('connection-grid'),notice=get('connection-notice');
 let epoch=0,closed=false,hadMarker=hasOwnerMarker();
 const active=()=>!closed&&version===run;
 results.replaceChildren();
 notice.textContent='Offizielle Schnittstellen der ausgewählten Marke: automatische Nur-Lese-Prüfung beim Öffnen und alle 15 Minuten, solange diese Seite sichtbar ist. Keine Veröffentlichung und kein kostenpflichtiger Anbieteraufruf. Eine Anbieterfreigabe kann ablaufen.';
 const rows=connectors(brand);
 for(const row of rows){
  const card=make('article','');card.className='connection-card';
  card.append(make('h3',row.label));
  const status=make('p',row.endpoint?'Noch nicht geprüft.':row.reason);
  status.className='connection-status';status.setAttribute('role','status');
  card.append(status);
  if(row.link){const a=make('a',row.work);a.href=row.link;a.rel='noreferrer';card.append(a);}
  if(row.extraLink){const a=make('a',row.extraTitle);a.href=row.extraLink;card.append(a);}
  if(row.endpoint){
   const b=make('button','Verbindung prüfen');b.type='button';b.dataset.connector=row.id;card.append(b);
   const item={row,status,b,last:0,inFlight:false};
   checks.push(item);
   b.onclick=()=>void verify(item,true);
  }
  results.append(card);
 }
 function display(item,result){
  const suffix=result.checkedAt?' · '+viennaTime(result.checkedAt)+' Uhr':'';
  item.status.textContent=(descriptions[result.state]||'Nicht bestätigt.')+suffix;
  item.status.dataset.state=result.state;
 }
 async function verify(item,manual=false){
  if(!active()||item.inFlight)return;
  if(!manual&&((document.visibilityState==='hidden')||Date.now()-item.last<INTERVAL&&item.last!==0))return;
  item.b.disabled=true;item.inFlight=true;item.last=Date.now();
  const currentEpoch=epoch;let result={state:'owner'};
  const aborter=new AbortController();controllers.add(aborter);
  const timeout=setTimeout(()=>aborter.abort(),TIMEOUT);
  item.status.textContent='Prüfe direkt beim Anbieter …';item.status.dataset.state='checking';
  try {
   // No provider API call, token access or client initialization for visitors
   // without the existing Pilot owner-session marker.
   if(hasOwnerMarker()){
    const db=await loadClient();if(!active()||epoch!==currentEpoch||aborter.signal.aborted)return;
    const {data:{session}}=await db.auth.getSession();if(!active()||epoch!==currentEpoch||aborter.signal.aborted)return;
    result=await checkConnection(brand,item.row.id,session?.access_token,fetch,aborter.signal);
   }
  }catch{result={state:'temporary'};}
  finally{
   clearTimeout(timeout);controllers.delete(aborter);
   if(active()&&currentEpoch===epoch){
    item.inFlight=false;item.b.disabled=false;
    // A logout during a request must never leave a stale green card.
    result=!hasOwnerMarker()?{state:'owner'}:aborter.signal.aborted?{state:'temporary'}:result;
    display(item,result);
   }
  }
 }
 function resetForAuthChange(){
  epoch++;for(const a of controllers)a.abort();controllers.clear();
  for(const item of checks){item.last=0;item.inFlight=false;item.b.disabled=false;display(item,{state:'owner'});}
 }
 function refresh(){
  if(!active())return;
  const marker=hasOwnerMarker();
  if(marker!==hadMarker){hadMarker=marker;resetForAuthChange();}
  if(!marker){for(const i of checks){display(i,{state:'owner'});}return;}
  if(document.visibilityState!=='hidden')for(const i of checks)void verify(i);
 }
 function authChanged(e){
  if(e.key!==AUTH_MARKER&&e.key!==null)return;
  hadMarker=hasOwnerMarker();resetForAuthChange();refresh();
 }
 // Scoped to the currently selected brand. No background requests when the
 // dashboard is hidden, signed out, switched to another brand or closed.
 window.addEventListener('focus',refresh);
 window.addEventListener('storage',authChanged);
 document.addEventListener('visibilitychange',refresh);
 const timer=setInterval(refresh,INTERVAL);
 cleanup=()=>{
  closed=true;epoch++;clearInterval(timer);
  for(const a of controllers)a.abort();controllers.clear();
  window.removeEventListener('focus',refresh);
  window.removeEventListener('storage',authChanged);
  document.removeEventListener('visibilitychange',refresh);
 };
 refresh();
}
