// Local UTM builder for known public brand destinations. No network, cookies,
// user IDs, analytics installation, or posting; destination verification is separate.
import {BRANDS} from './core.mjs';
export const UTM_SOURCES=Object.freeze(['facebook','instagram','tiktok','youtube','google','x']);
const DOMAIN_OWNERS=Object.freeze({
 'judithwalli.at':'judith','dasfriedrich.at':'friedrich','markusruess.at':'markus','friedrichpark.at':'park','genussweltbaden.at':'shared'
});
const text=v=>typeof v==='string'?v.trim():'';
function slug(v){
 return text(v).toLowerCase().replace(/ä/gu,'ae').replace(/ö/gu,'oe').replace(/ü/gu,'ue').replace(/ß/gu,'ss').normalize('NFD').replace(/\p{M}/gu,'').replace(/[^a-z0-9]+/gu,'-').replace(/^-+|-+$/gu,'');
}
function fail(code,error){return {ok:false,code,error,link:null};}
const PII=/\b[\w.+-]+@[\w.-]+\.[a-z]{2,}\b|(?:^|[^a-z0-9])\+?\d[\d ().-]{8,}\d(?:$|[^a-z0-9])/iu;
const PRIVATE_KEY=/(?:^|[_-])(?:e?mail|firstname|lastname|first_name|last_name|vorname|nachname|name|phone|telefon|tel|address|adresse|street|customer|kunde|user|session|sessionid|userid|token|key|password|passwort|auth|secret|signature|sig|nonce|order|bestellung|payment|redirect|redirect_uri|return_url|next)(?:$|[_-])/iu;
const PRIVATE_PATH=/(?:^|\/)(?:wp-admin|wp-login\.php|checkout|kasse|cart|warenkorb|my-account|mein-konto|order-received|order-pay|reset-password|login|sign-in|logout|paypal|payment)(?:\/|$)/iu;
const TRACK_KEYS=['utm_source','utm_medium','utm_campaign','utm_content','utm_term','utm_id','utm_source_platform','utm_creative_format','utm_marketing_tactic'];
function safeText(value){
 // No personal identifiers as tracking labels. This detects common e-mail / phone-like strings;
 // an operator is still responsible not to put customer names or data in labels.
 return typeof value==='string'&&!PII.test(value);
}
export function utmCampaignLink(input={}){
 if(!input||typeof input!=='object'||Array.isArray(input))return fail('input','Bitte einen gültigen Kampagnenauftrag eingeben.');
 const brand=text(input.brand),source=text(input.source);
 if(!Object.hasOwn(BRANDS,brand))return fail('brand','Bekannte Marke auswählen.');
 if(!UTM_SOURCES.includes(source))return fail('source','Unterstützte Quelle wählen.');
 const medium=source==='google'?'organic_local':'organic_social';
 if(input.medium!=null&&input.medium!==medium)return fail('medium','Medium muss zur gewählten Quelle passen.');
 const campaignInput=text(input.campaign),variantInput=text(input.variant);
 if(!safeText(campaignInput)||!safeText(variantInput))return fail('private.label','Keine personenbezogenen Daten in Kampagnennamen oder Varianten.');
 if(campaignInput.length>110||variantInput.length>80)return fail('label.length','Kampagnenname bzw. Variante ist zu lang.');
 const campaign=slug(campaignInput),variant=slug(variantInput);
 if(!campaign||campaign.length>80)return fail('campaign','Öffentlichen, kurzen Kampagnennamen eingeben (z. B. silvester-2026).');
 if(variantInput&&(!variant||variant.length>60))return fail('variant','Variante kurz und eindeutig benennen (z. B. hook-a).');
 let target;const raw=text(input.url);
 if(!raw||raw.length>1800)return fail('url','Öffentlichen HTTPS-Ziel-Link eingeben.');
 try{target=new URL(raw);}catch{return fail('url','Ungültiger Ziel-Link.');}
 if(target.protocol!=='https:'||target.username||target.password||target.port)return fail('url.security','Nur öffentliche HTTPS-Links ohne Zugangsdaten oder abweichenden Port verwenden.');
 const host=target.hostname.toLowerCase().replace(/^www\./u,'');
 const owner=Object.hasOwn(DOMAIN_OWNERS,host)?DOMAIN_OWNERS[host]:null;
 if(!owner)return fail('url.foreign','Unbekannte oder externe Domain: nicht automatisch verändern. Verwende den ausdrücklich geprüften Originallink.');
 const crossBrand=owner!==brand;
 if(crossBrand&&input.partnerApproved!==true)return fail('partner','Für die bekannte Partner-/Genusswelt-Domain die konkrete gemeinsame Kampagne zuerst bestätigen.');
 let decodedPath,decodedFragment;
 try{decodedPath=decodeURIComponent(target.pathname);decodedFragment=decodeURIComponent(target.hash);}catch{return fail('url.encoding','Fehlerhafte URL-Kodierung; Ziel zuerst prüfen.');}
 if(PRIVATE_PATH.test(decodedPath)||PII.test(decodedPath)||PII.test(decodedFragment)||/(?:[#&?])(?:token|secret|email|session|auth|password|key)=/iu.test(decodedFragment))
  return fail('url.private','Keinen privaten Konto-, Checkout-, Session- oder Personen-Link für eine Kampagne verwenden.');
 const entries=[...target.searchParams];const found=new Map();
 for(const [key,value] of entries){
  if(PRIVATE_KEY.test(key)||/^(?:add-to-cart|remove_item|update_cart|action|woocommerce-login)$/iu.test(key)||PII.test(value))return fail('url.private','Der Ziel-Link enthält möglicherweise persönliche, private oder signierte Parameter. Bitte einen öffentlichen Landingpage-Link verwenden.');
  const lower=key.toLowerCase();
  if(lower.startsWith('utm_')){
   if(key!==lower||!TRACK_KEYS.includes(key))return fail('utm.unknown','Unbekannter oder nicht standardisierter UTM-Parameter: vorhandenen Link nicht stillschweigend ändern.');
   if(found.has(key))return fail('utm.duplicate','Doppelte UTM-Parameter vorhanden. Vorhandenes Tracking zuerst klären.');
   found.set(key,value);
  }
 }
 const requested={utm_source:source,utm_medium:medium,utm_campaign:campaign};
 if(variant)requested.utm_content=variant;
 const additions=[];
 for(const [key,value] of Object.entries(requested)){
  if(found.has(key)){
   if(found.get(key)!==value)return fail('utm.conflict','Bestehendes '+key+' weicht ab. Original-Link unverändert lassen oder dieselben Kampagnenangaben verwenden.');
  }else additions.push([key,value]);
 }
 // Keep the original escaped query bytes and fragment; only add missing tracking
 // keys. URLSearchParams is used for read-only inspection above, not reserialization.
 if(additions.length){
  const suffix=additions.map(([k,v])=>encodeURIComponent(k)+'='+encodeURIComponent(v)).join('&');
  target.search=(target.search?target.search+(target.search.endsWith('&')?'':'&'):'?')+suffix;
 }
 return {
  ok:true,link:target.href,brand,owner,crossBrand,source,medium,campaign,
  variant:variant||found.get('utm_content')||null,
  added:additions.map(([k])=>k),preservedTracking:[...found.keys()],
  measurement:{windowsHours:[24,168],metrics:['Bestätigte Link-Klicks','Sitzungen (nur bei vorhandener Analytics-Erfassung)','Bestätigte Anfragen / Bestellungen','Bestätigter zuordenbarer Umsatz (nur bei tatsächlichem Nachweis)'],note:'UTM bezeichnet die Herkunft eines Links. Das ist keine neue Analytics-Installation und kein Nachweis für Umsatzattribution. Keine personenbezogenen Parameter.'},
  next:'Ziel-Link tatsächlich öffnen und mobile Funktion sowie richtige Zielseite im Vorab-Check prüfen, bevor die konkrete Fassung freigegeben und geplant wird.'
 };
}
