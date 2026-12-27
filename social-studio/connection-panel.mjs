import {connectors,checkConnection,descriptions} from './connections.mjs';
let run=0;const controllers=new Set();
const get=id=>document.getElementById(id);
function make(tag,content){const e=document.createElement(tag);e.textContent=content;return e;}
export function mountConnections(brand,loadClient){
 const version=++run;for(const c of controllers)c.abort();controllers.clear();
 const results=get('connection-grid'),notice=get('connection-notice');
 results.replaceChildren();notice.textContent='Nur die ausgewählte Marke wird geprüft. Kein Upload, kein Post, keine Zusatzkosten.';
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
   b.onclick=async()=>{
    b.disabled=true;status.textContent='Prüfe direkt beim Anbieter …';
    let result={state:'owner'};
    const aborter=new AbortController();controllers.add(aborter);
    const timeout=setTimeout(()=>aborter.abort(),35000);
    try {
     if(localStorage.getItem('sb-sjnwfwcpgwsavygewwzb-auth-token')){
      const db=await loadClient();if(version!==run)return;
      const {data:{session}}=await db.auth.getSession();if(version!==run)return;
      result=await checkConnection(brand,row.id,session?.access_token,fetch,aborter.signal);
     }
    }catch{result={state:'temporary'};}
    finally{clearTimeout(timeout);controllers.delete(aborter);}
    if(version!==run)return;
    const suffix=result.checkedAt?' · '+new Date(result.checkedAt).toLocaleTimeString('de-AT',{timeZone:'Europe/Vienna',hour:'2-digit',minute:'2-digit'})+' Uhr':'';
    status.textContent=(descriptions[result.state]||'Nicht bestätigt.')+suffix;
    status.dataset.state=result.state;b.disabled=false;
   };
  }
  results.append(card);
 }
}
