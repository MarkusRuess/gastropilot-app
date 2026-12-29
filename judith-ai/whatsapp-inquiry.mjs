// Local-only, conservative import. No messaging, no network and no unapproved prices.
const trimmed=(v,max)=>String(v??'').trim().slice(0,max);
function unique(xs){const values=[...new Set(xs.map(x=>x.trim()).filter(Boolean))];return values.length===1?values[0]:''}
function field(text,label,max){return trimmed(unique([...text.matchAll(new RegExp('^\\s*(?:'+label+')\\s*:\\s*([^\\r\\n]+)$','gim'))].map(m=>m[1])),max)}
function dateValue(value){
 const m=value.match(/^(\d{1,2})\.(\d{1,2})\.(\d{4})$|^(\d{4})-(\d{2})-(\d{2})$/);
 if(!m)return '';
 const iso=m[4]?value:m[3]+'-'+m[2].padStart(2,'0')+'-'+m[1].padStart(2,'0');
 const t=Date.parse(iso+'T00:00:00Z');
 return Number.isFinite(t)&&new Date(t).toISOString().slice(0,10)===iso?iso:'';
}
export function whatsappInquiryDraft(input){
 const text=String(input??'').trim();
 if(!text)throw Error('Bitte die einzelne Kundenanfrage einfügen.');
 if(text.length>3800)throw Error('Bitte nur die relevante Kundenanfrage übernehmen (max. 3800 Zeichen).');
 const name=field(text,'Name|Kunde|Kundin',180);
 const rawPhone=field(text,'Telefon|Handy|WhatsApp',80);
 const phone=/^\+?[\d\s().\-/]{7,30}$/.test(rawPhone)?rawPhone:'';
 const email=field(text,'E-Mail|Email',200).toLowerCase();
 const date=dateValue(field(text,'Abholdatum|Lieferdatum|Wunschtermin|Termin',30));
 const occasion=field(text,'Anlass',180);
 const portions=field(text,'Portionen|Personen|Gäste',20);
 const count=field(text,'Stückzahl|Anzahl Torten',10);
 return {name,phone,email:/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)?email:'',date,occasion,
   quantity:/^[1-9]\d?$|^100$/.test(count)?count:'1',portions:/^[1-9]\d{0,3}$/.test(portions)?portions:'',price:'',
   details:'Quelle: WhatsApp (manuell übernommen, noch nicht bestätigt)\n\n'+text,
   missing:[!name?'Name':null,!date?'Abhol-/Liefertermin':null,!phone&&!email?'Kontakt':null].filter(Boolean)
 };
}
export function whatsappReplyDraft(fields={}) {
 const name=trimmed(fields.name,180),date=trimmed(fields.date,10);
 return ['Vielen Dank für Ihre Anfrage'+(name?' ('+name+')':'')+'!',
  'Wir prüfen Ihre Tortenwünsche gerne.',
  ...(!date?['Welchen Abhol- oder Liefertermin wünschen Sie?']:[]),
  'Wie viele Personen sollen wir einplanen, und welche Geschmacksrichtung wünschen Sie?',
  'Anschließend melden wir uns mit einem unverbindlichen Vorschlag.',
  'Liebe Grüße, Judith und die Torten'].join('\n\n');
}
