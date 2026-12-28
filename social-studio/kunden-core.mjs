export const BUSINESS='73a12601-2f9c-41cc-abd9-dd5e25c1da4d';
export const STAGES={research:'Recherche (kein Interessent)',inbound:'Anfrage eingegangen',audit_ready:'Website-Check vorbereitet',offer_draft:'Angebotsentwurf',won:'Auftrag bestätigt',lost:'Abgeschlossen / verloren'};
export const PERMISSIONS={unknown:'Nicht nachgewiesen – keine Werbenachricht',documented:'Einwilligung dokumentiert',withdrawn:'Widerrufen – keine Werbenachricht'};
export const PACKAGES={none:{name:'Noch kein Paket',setup:0,monthly:0},basis:{name:'Basis',setup:399,monthly:249},premium:{name:'Premium',setup:999,monthly:549}};
const str=(v,max)=>String(v??'').trim().slice(0,max);
export function website(v){const raw=str(v,500);let url;try{url=new URL(raw)}catch{throw Error('Bitte eine öffentliche vollständige http(s)-Adresse eingeben.')}if(!['http:','https:'].includes(url.protocol)||url.username||url.password||url.port||!url.hostname.includes('.')||!/[a-z]/i.test(url.hostname)||!(/^[a-z0-9.-]+$/.test(url.hostname))||/^(localhost|127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(url.hostname))throw Error('Bitte eine öffentliche Firmenwebsite ohne Zugangsdaten eingeben.');url.hash='';return {url:url.href,domain:url.hostname.replace(/^www\./,'')}}
export function validate(data={}){
 const company=str(data.company,150),observation=str(data.observation,1000),recommendations=str(data.recommendations,1500);
 if(!company||!observation||!recommendations)throw Error('Firma, bestätigte Beobachtung und Empfehlungen sind erforderlich.');
 const w=website(data.website),source=website(data.source_url);
 const stage=Object.hasOwn(STAGES,data.stage)?data.stage:'research';
 const permission=Object.hasOwn(PERMISSIONS,data.permission)?data.permission:'unknown';
 const pack=Object.hasOwn(PACKAGES,data.package)?data.package:'none';
 const permission_evidence=str(data.permission_evidence,500),agreement_note=str(data.agreement_note,500);
 if(permission==='documented'&&!permission_evidence)throw Error('Quelle und Datum der Einwilligung dokumentieren.');
 if(stage==='offer_draft'&&(permission!=='documented'||pack==='none'))throw Error('Angebotsentwurf benötigt dokumentierte Einwilligung und ein Paket.');
 if(stage==='won'&&(pack==='none'||!agreement_note))throw Error('Bestätigung/Vertragsreferenz und Paket für einen Auftrag dokumentieren.');
 return {company,website:w.url,domain:w.domain,source_url:source.url,observation,recommendations,stage,permission,package:pack,permission_evidence,agreement_note};
}
export function overview(rows){const out={research:0,inquiries:0,drafts:0,won:0,monthly:0,setup:0};for(const r of rows){if(r.stage==='research')out.research++;if(['inbound','audit_ready'].includes(r.stage))out.inquiries++;if(r.stage==='offer_draft')out.drafts++;if(r.stage==='won'){out.won++;const p=PACKAGES[r.package]||PACKAGES.none;out.monthly+=p.monthly;out.setup+=p.setup}}return out}
export function report(data){
 const r=validate(data);const p=PACKAGES[r.package]; 
 const open='Interner Entwurf · '+r.company+'\nQuelle: '+r.source_url+'\n\nBeobachtung (vor Weitergabe aktuell prüfen):\n'+r.observation+'\n\nDrei mögliche Verbesserungen:\n'+r.recommendations.split('|').map((x,i)=>(i+1)+'. '+x.trim()).join('\n');
 if(r.permission!=='documented')return open+'\n\nNur interne Recherche. Keine nachgewiesene Einwilligung für Werbenachrichten. Nicht versenden.';
 if(r.package==='none')return open+'\n\nKeine Preiszusage. Entwurf vor Versand freigeben lassen.';
 return open+'\n\nUnverbindlicher Paketvorschlag: '+p.name+' · '+p.setup+' € einmalig + '+p.monthly+' € pro Monat (netto). Leistungsumfang separat bestätigen.\n\nNur Entwurf: vor Kundennachricht exakten Empfänger, Einwilligung, Preise und Text prüfen und Freigabe einholen.';
}
