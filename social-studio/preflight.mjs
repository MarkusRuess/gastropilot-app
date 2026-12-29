// Deterministic editorial gate. Evidence is supplied by the reviewing operator;
// this module neither fetches links nor verifies accounts/permissions itself.
import {BRANDS,hookCheck,captionCheck,EDITORIAL_STEPS,editorialReview} from './core.mjs';
export const PREFLIGHT_VERSION='1.0';
export const PREFLIGHT_PLATFORMS=Object.freeze(['Instagram','Facebook','TikTok','YouTube','Google','X','Threads','Website']);
export const PREFLIGHT_FORMATS=Object.freeze(['reel','story','photo','text','website','series']);
export const PREFLIGHT_EVIDENCE=Object.freeze({
 account:'Richtiges Zielkonto und Plattform tatsächlich geprüft.',
 facts:'Aussagen, Preise, Termin, Ortsbezug und tatsächliche Verfügbarkeit belegt; Nichtzutreffendes geprüft.',
 rights:'Nutzungsrechte für Bild, Musik, Stimme und Personen geprüft; bei Text kein Fremdmaterial.',
 disclosure:'Werbe-, KI- und Plattformkennzeichnung geprüft.',
 visual:'Endgültige Fassung mobil tatsächlich geprüft: Zuschnitt, Lesbarkeit, Ton, Untertitel, Kontrast, Darstellung.',
 cta:'Genau eine natürliche Zielhandlung mit ehrlichem Nutzen geprüft.',
 approval:'Konkrete Endfassung und Kanal ausdrücklich oder im gültigen Auftragsrahmen freigegeben.',
 link:'Ziel-Link tatsächlich geöffnet: richtige Zielseite, Inhalt, mobil funktionsfähig und keine irreführende Verfügbarkeit.',
 partner:'Markenübergreifender Ziel-Link gehört zur tatsächlich freigegebenen Partnerkampagne; korrektes Veröffentlichungs-Konto bleibt unverändert geprüft.',
 trial:'Richtiges Konto und native Test-Reel-Funktion aktuell tatsächlich verfügbar und Freigabe für diese Variante geprüft.'
});
export const TEST_VARIABLES=Object.freeze(['hook','cover','caption','cta','duration','first-frame']);
export const MEASUREMENT_WINDOWS=Object.freeze([24,168]);
// Reject known exact cross-brand handles/domains, independently of attestation.
const KNOWN_DESTINATIONS=Object.freeze({judith:['judithunddietorten','judithunddietorten640','judithwalli','judithwalli.at'],friedrich:['_dasfriedrich','dasfriedrich','dasfriedrich2452','dasfriedrich.at'],markus:['mrschwanberg','markusruess.at'],dynastie:['badendynastie'],park:['friedrichpark.at'],mira:[]});
function accountKey(s){let k=s.toLowerCase();try{const u=new URL(k);if(['instagram.com','www.instagram.com','tiktok.com','www.tiktok.com','youtube.com','www.youtube.com','x.com','facebook.com','www.facebook.com'].includes(u.hostname)){const tail=u.pathname.split('/').filter(Boolean);if(tail.length!==1)return k;k=tail[0];}else k=u.hostname.replace(/^www\./u,'');}catch{}return k.replace(/^@/u,'').replace(/\/$/u,'');}
const str=v=>typeof v==='string'?v.trim():'';
function validLink(value){
 try{const u=new URL(value);return u.protocol==='https:'&&!!u.hostname&&!u.username&&!u.password&&!['localhost','127.0.0.1','[::1]'].includes(u.hostname.toLowerCase());}catch{return false;}
}
export function preflight(input={}){
 if(!input||typeof input!=='object'||Array.isArray(input))input={};
 const b=[],a=[];const addB=(code,message)=>b.push({code,message});const addA=(code,message)=>a.push({code,message});
 const evidence=input.evidence&&typeof input.evidence==='object'?input.evidence:{};
 const platform=str(input.platform),format=str(input.format);
 if(!Object.hasOwn(BRANDS,input.brand))addB('brand','Bekannte Marke auswählen. Keine automatische Rückfallmarke.');
 if(!PREFLIGHT_PLATFORMS.includes(platform))addB('platform','Zielplattform eindeutig auswählen.');
 if(!PREFLIGHT_FORMATS.includes(format))addB('format','Format eindeutig auswählen.');
 const account=str(input.account);
 if(!account)addB('destination','Konkretes Zielkonto (Handle/Seitenname oder Website) fehlt.');
 else {const exact=accountKey(account);const owner=Object.entries(KNOWN_DESTINATIONS).find(([,aliases])=>aliases.includes(exact))?.[0];if(owner&&owner!==input.brand)addB('destination.mismatch','Das erkannte Zielkonto gehört zu einer anderen bekannten Marke.');}
 // An unknown or mismatched account cannot become trusted by automatic handle inference.
 for(const key of ['account','facts','rights','disclosure','visual','cta','approval']){
  if(evidence[key]!==true)addB('evidence.'+key,PREFLIGHT_EVIDENCE[key]);
 }
 const hook=str(input.hook),caption=str(input.caption),cta=str(input.cta);
 const h=hookCheck(hook),c=captionCheck(caption);
 if(!hook)addB('hook.missing','Der konkrete erste Satz oder visuelle Einstieg fehlt.');
 else for(const message of h.flags)addA('hook.heuristic',message);
 if(!caption)addB('caption.missing','Begleittext oder Seitentext fehlt.');
 else for(const message of c.flags)addA('caption.heuristic',message);
 if(!cta)addB('cta.missing','Eine konkrete Zielhandlung fehlt.');
 const goal=str(input.goal);
 if(!goal)addB('measurement.goal','Messbares Ziel festlegen (z. B. bestätigte Bestellungen, Anfragen, Wiedergabedauer).');
 const review=editorialReview(Array.isArray(input.editorial)?input.editorial:[]);
 if(!review.complete)addA('editorial.incomplete',review.done+' von '+EDITORIAL_STEPS.length+' Redaktionsschritten bestätigt. Kurzformate sinnvoll verdichten, Re-Hook nicht künstlich erzwingen.');
 const url=str(input.url);
 if(input.ctaType==='link'&&!url)addB('link.missing','Für die Link-Zielhandlung fehlt der HTTPS-Ziel-Link.');
 if(url&&!validLink(url))addB('link.invalid','Nur einen gültigen öffentlichen HTTPS-Link ohne Zugangsdaten eintragen.');
 // The gate does not fetch link targets. Confirmation is an explicit evidence flag.
 if(url&&evidence.link!==true)addB('evidence.link',PREFLIGHT_EVIDENCE.link);
 if(url&&validLink(url)){const host=new URL(url).hostname.toLowerCase().replace(/^www\./u,'');const other=Object.entries(KNOWN_DESTINATIONS).find(([,aliases])=>aliases.includes(host))?.[0];if(other&&other!==input.brand&&evidence.partner!==true)addB('evidence.partner',PREFLIGHT_EVIDENCE.partner);}
 if(!['link','offline','platform'].includes(input.ctaType))addB('cta.type','Link-, Vor-Ort- oder Plattform-Zielhandlung auswählen.');
 if(input.kind==='advertising'&&caption&&!/\b(?:Eigenwerbung|Werbung|Anzeige)\b/iu.test(caption)&&evidence.nativeAdLabel!==true)
  addB('disclosure.ad','Werblicher Beitrag: klare Kennzeichnung im Text oder belegte native Kennzeichnung fehlt.');
 if(!['advertising','editorial','fiction'].includes(input.kind))addB('kind','Beitragstyp auswählen.');
 // Backlinks are a separate weekly SEO opportunity, never a pretext for outbound contact or manipulation.
 if(input.backlinkReview!=='checked'&&input.backlinkReview!=='not-applicable')addA('seo.backlinks','Bei passenden Website-/SEO-Themen echte verweisende Domains/Backlink-Chancen separat prüfen. Kein Linkkauf, kein Link-Spam.');
 if(input.backlinkReview==='checked'&&!str(input.backlinkNote))addA('seo.evidence','Backlink-Prüfung benötigt eine kurze nachvollziehbare Quelle/Notiz; soziale Links gelten nicht automatisch als SEO-Backlinks.');
 if(/(?:\b(?:viral garantiert|garantiert viral|100\s*%\s*(?:Erfolg|Reichweite|Umsatz))\b)/iu.test(hook+' '+caption))
  addB('claim.guarantee','Unbelegte Reichweiten-/Umsatzgarantie entfernen.');
 const mode=input.testMode;
 if(!['none','native-trial','ab-plan'].includes(mode))addB('test.mode','Test-Modus eindeutig auswählen.');
 if(input.newFormat===true&&mode==='none')addA('test.opportunity','Neues wichtiges Format: einen sinnvollen Ein-Variablen-Test erwägen, nicht bloß doppelt posten.');
 if(mode==='native-trial'||mode==='ab-plan'){
  if(!TEST_VARIABLES.includes(input.testVariable)||!str(input.control)||!str(input.variant)||str(input.control)===str(input.variant))
   addB('test.design','Test braucht genau eine benannte Variable sowie zwei unterscheidbare, vergleichbare Entwürfe.');
  if(evidence.testComparable!==true)addB('test.comparable','Kontrolle und Variante auf gleiches Ziel, Konto, Format und vergleichbares Zeitfenster prüfen.');
  if(mode==='native-trial'){
   if(platform!=='Instagram'||format!=='reel')addB('test.eligibility','Der native Trial-Reel-Pfad gilt hier nur für Instagram-Reels.');
   if(evidence.trial!==true)addB('evidence.trial',PREFLIGHT_EVIDENCE.trial);
  }else addA('test.not-native','A/B-Plan ist keine native Trial-Veröffentlichung und keine Freigabe zweier Posts.');
 }
 const advisoriesReviewed=a.length===0||(evidence.advisoriesReviewed===true&&!!str(input.advisoryNote));
 return {
  version:PREFLIGHT_VERSION, status:b.length?'BLOCKED':!advisoriesReviewed?'REVIEW':'READY',
  mayProceed:b.length===0&&advisoriesReviewed, criticalPass:b.length===0, advisoriesReviewed, blockers:b, advisories:a,
  hook:{score:h.score,seconds:h.seconds}, caption:{length:c.length,hashtags:c.hashtags},
  editorial:review, measurement:{goal,windowsHours:[...MEASUREMENT_WINDOWS],metrics:['Aufrufe','Klicks','Ø Wiedergabedauer','Bestätigte Zielaktionen'],note:'Unbekannt bleibt unbekannt. Umsatz/Bestellungen getrennt von Reichweite, keine Kausalitätsgarantie.'},
  scope:{brand:str(input.brand),platform,account,format,testMode:mode??null},
  limitations:'Automatisch geprüfte Struktur und ausdrücklich dokumentierte Prüfungen. Keine eigenständige Konten-/Rechte-/Linkprüfung, kein Upload, kein Plattform-API-Gate, keine automatische Veröffentlichung.'
 };
}
