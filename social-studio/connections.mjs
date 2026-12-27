// Fixed first-party routes: never accept a URL, provider action or account
// identifier from user input. Existing Edge Functions enforce owner access.
const BASE='https://sjnwfwcpgwsavygewwzb.supabase.co/functions/v1/';
const KEY='sb_publishable__tucXG-IQGUhibMqMSUzCw_5RnH_sbQ';
const direct=(id,label,endpoint,mode,action,link,work)=>({id,label,endpoint,mode,action,link,work});
const pending=(id,label,reason,link,work='Konto direkt öffnen')=>({id,label,reason,link,work});
const tt=link=>pending('tiktok','TikTok','Keine eigene Direktveröffentlichung für ein internes Upload-Werkzeug zulässig. TikTok Studio oder zugelassener Partner.',link||'https://www.tiktok.com/tiktokstudio');
const yt=(link)=>pending('youtube','YouTube','Separater OAuth-Zugang für genau diesen Kanal fehlt.',link||'https://studio.youtube.com/');
const meta=(link)=>pending('meta','Facebook / Instagram','Noch kein eigener bestätigter API-Zugang zu diesem Konto.',link);
const CATALOG={
 judith:[
  direct('meta','Facebook / Instagram','judith-meta','query','check','../meta-judith/','Meta-Verbindung & Fotovorschau'),
  direct('youtube','YouTube','judith-youtube','body','check','../youtube-judith/','YouTube-Verbindung & privater Upload'),
  tt('https://www.tiktok.com/@judithunddietorten'),
  pending('google','Google Unternehmensprofil','Noch kein eigener direkter Pilot-Zugang für Judith.','https://business.google.com/'),
  pending('x','X','Vorhandener separater Zugang; Live-Test kann Credits verbrauchen und wird daher nicht automatisch gestartet.','../x-judith/','X-Verbindung öffnen')
 ],
 friedrich:[
  {...direct('meta','Facebook / Instagram','friedrich-meta','query','check','../meta-friedrich/','Meta-Verbindung öffnen'),extraLink:'../meta-friedrich/reel.html',extraTitle:'Reel prüfen / freigeben'},
  direct('google','Google Unternehmensprofil','google-business-profile-oauth','body','check','../google-unternehmensprofil/','Google-Beiträge und Verbindung'),
  yt('https://www.youtube.com/@dasfriedrich2452'), tt()
 ],
 park:[
  direct('google','Google Unternehmensprofil','google-business-profile-oauth','body','check_park','../google-unternehmensprofil/','Google-Verbindung und Beiträge prüfen')
 ],
 markus:[
  meta('../facebook-markus/'),yt(),tt(),
  pending('google','Google Unternehmensprofil','Kein eigener bestätigter Pilot-API-Zugang.','https://business.google.com/')
 ],
 dynastie:[
  meta('https://www.instagram.com/badendynastie/'),yt('https://www.youtube.com/channel/UC9JgKWm05iLUSKdfwTMUbIQ'),tt(),
  pending('google','Google Unternehmensprofil','Online-Serie ohne Kundenstandort: kein Unternehmensprofil einrichten.',null)
 ],
 mira:[meta('https://www.facebook.com/miranavell/'),yt(),tt()]
};
export function connectors(brand){
 return Object.hasOwn(CATALOG,brand)?CATALOG[brand].map(row=>({...row})):[];
}
export const descriptions=Object.freeze({
 verified:'Direkt beim Anbieter verifiziert.',
 park_posts_ok:'Friedrich Park direkt bei Google verifiziert.',
 stored:'Zugang gespeichert; noch nicht frisch verifiziert.',
 not_connected:'Kein Zugang gespeichert. Einmalig verbinden.',
 credentials:'Anbieter-Zugangsdaten fehlen oder sind ungültig.',
 owner:'Inhaber-Anmeldung oder Betriebsrecht fehlt.',
 reauthorize:'Anbieter verlangt eine erneute Freigabe.',
 permission:'Erforderliche Anbieter-Berechtigung fehlt.',
 wrong_account:'Falsches Konto. Keine weitere Aktion.',
 wrong_channel:'Falscher Kanal. Keine weitere Aktion.',
 missing:'Zielprofil nicht verifiziert.',
 temporary:'Verbindung nicht bestätigt. Keine Änderung vorgenommen.',
 offline:'Dauerhafter Zugriff nicht bestätigt.',
 disabled:'Schnittstelle nicht freigeschaltet.',
 posts_api_disabled:'Google-Beitragszugriff ist deaktiviert.'
});
export async function checkConnection(brand,id,token,fetcher=fetch,signal){
 const row=connectors(brand).find(r=>r.id===id);
 if(!row?.endpoint)return {state:'unavailable'};
 if(typeof token!=='string'||!token)return {state:'owner'};
 const url=BASE+row.endpoint+(row.mode==='query'?'?action='+row.action:'');
 const headers={Authorization:'Bearer '+token,apikey:KEY};
 const req={method:'POST',headers,redirect:'error',cache:'no-store',signal};
 if(row.mode==='body'){headers['Content-Type']='application/json';req.body=JSON.stringify({action:row.action});}
 try {
  const response=await fetcher(url,req);
  const data=await response.json();
  let state=typeof data?.status==='string'&&Object.hasOwn(descriptions,data.status)?data.status:'temporary';
  // A positive state must originate from a successful provider response.
  if((state==='verified'||state==='park_posts_ok'||state==='stored')&&!response.ok)state='temporary';
  return {state,checkedAt:new Date().toISOString()};
 }catch{return {state:'temporary'};}
}
