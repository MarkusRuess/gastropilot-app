export const BRANDS = Object.freeze({
  markus: {name:'Markus Ruess', handle:'@mrschwanberg', back:'../facebook-markus/', topics:['Baden-Tipp mit echtem Ortsbezug','Baden, als wär’s 1986: neue Szene','Drei lokale Tipps fürs Wochenende','Ein Blick hinter die Kulissen','Kurzer Rückblick mit persönlicher Empfehlung','Lokale Frage an die Community','Beste Beiträge auswerten']},
  judith:{name:'Judith und die Torten',handle:'@judithunddietorten',back:'../meta-judith/',topics:['Anschnitt einer echten Torte','Hochzeitstorte: Detail und Location','Ein Blick in die Backstube','Mehlspeisen: Originalfoto und Frage','Wunschtorte: Termin und Gästezahl','Saisonprodukt nur bei bestätigter Verfügbarkeit','Anfragen und erfolgreiche Formate auswerten']},
  dynastie:{name:'Baden – Die Dynastie',handle:'@badendynastie',back:'../',topics:['Baden bei Wien: Konflikt in der ersten Sekunde','Familiengeheimnis und neue Wendung','Glaubwürdiger Dialog der Hauptfiguren','Villa oder Stadttheater als Schauplatz','Cliffhanger mit klarer Konsequenz','Trailer und Folgen getrennt veröffentlichen','Wiedergabedauer und neue Follower prüfen']},
  mira:{name:'Mira Navell',handle:'KI-Marke',back:'../',topics:['Ein nützliches Werkzeug erklären','Ein Problem und seine Lösung','Drei konkrete Produkteigenschaften','Vergleich anhand belegter Fakten','Echter Partnerlink mit Werbehinweis','Publikumsfrage ohne Kommentar-Köder','Bestätigte Klicks und Verkäufe auswerten']},
  park:{name:'Friedrich Park',handle:'Standort Oberwaltersdorf',back:'../',topics:['Freien Lagerplatz aktuell prüfen','Container mit eigenen Fotos zeigen','Anfahrt und Zugang erklären','Typischer Lagerbedarf','Besichtigung anfragen','Bestätigte Verfügbarkeit prüfen','Anfragen und Vermietungen auswerten']},
  friedrich:{name:'Das Friedrich',handle:'@_dasfriedrich',back:'../meta-friedrich/',topics:['Brötchen-Box: Zusammenstellung zeigen','Aperitivo: Originalfoto','Baden-Tipp am Grünen Markt','Tagesangebot nur bei bestätigter Verfügbarkeit','Abendstimmung und bestätigte Öffnungszeiten','Ein Blick hinter die Bar','Reservierungen und erfolgreiche Formate auswerten']}
});
export const PROFILE_CHECKS=['Öffentliches Profil und Profi-/Business-Modus geprüft','Name, Profilbild und Beschreibung sind eindeutig','Ort und Region im Profil genannt','Kontakt und aktueller Website-Link vorhanden','Relevante Angebote und Highlights aktuell','Drei angeheftete Beiträge erklären das Profil','Empfehlungsfähigkeit und Kontostatus geprüft','Reels und Stories mobil lesbar','Alle Öffnungszeiten/Angebote aktuell','Musik- und Bildrechte nachgewiesen'];
export function brandKey(value){return Object.hasOwn(BRANDS,value)?value:'markus'}
function clean(v){return String(v??'').trim().replace(/\s+/gu,' ')}
export function hooks(topic){
  const t=clean(topic).slice(0,160);
  if(!t)return [];
  return [`${t}: Was steckt dahinter?`,`${t}: Schau dir dieses Detail an.`,`${t}: Was gefällt dir daran?`];
}
export function hookCheck(value){
 const t=clean(value), words=t? t.split(/\s+/u).length:0, seconds=words/2.5;
 const flags=[];
 if(!t)flags.push('Hook fehlt.');
 if(seconds>3)flags.push('Länger als etwa 3 Sekunden: kürzen oder den visuellen Einstieg früher zeigen.');
 if(/^(hallo|servus|willkommen|hey|in diesem video|heute zeige ich)\b/iu.test(t))flags.push('Einleitung streichen: direkt mit dem Thema anfangen.');
 if(/\b(unglaublich|einzigartig|viral|garantiert|revolutionär|absolut)\b/iu.test(t))flags.push('Allgemeine oder unbelegte Behauptung konkretisieren.');
 if(!/\d|baden|grünen markt|torte|brötchen|miz(z)?i|franz|hanni/iu.test(t))flags.push('Einen konkreten, sichtbaren Detail- oder Ortsbezug einbauen.');
 return {seconds:Math.round(seconds*10)/10,flags,score:t?Math.max(0,100-20*flags.length):0};
}
export function captionCheck(value){
 const t=String(value??''), tags=t.match(/(?:^|\s)#[\p{L}\p{N}_]+/gu)||[], flags=[];
 if(!t.trim())flags.push('Begleittext fehlt.');
 if(t.length>2200)flags.push('Über 2.200 Zeichen: kürzen.');
 if(tags.length>5)flags.push('Mehr als fünf Hashtags: auf relevante Begriffe begrenzen.');
 if(!t.slice(0,125).trim())flags.push('Den Einstieg sichtbar machen.');
 if(/(?:100\s*%|garantiert|viral garantiert|sensationell|unvergleichlich)/iu.test(t))flags.push('Werbeversprechen auf nachweisbare Fakten prüfen.');
 if(!/[?]/u.test(t)&&!/(?:anfragen|reservier|bestell|vorbei|folg|schreib|entdeck)/iu.test(t))flags.push('Eine passende Frage oder Handlungsaufforderung ergänzen.');
 return {length:t.length,preview:t.slice(0,125),hashtags:tags.length,flags};
}
export function profileScore(checked){return Math.round(PROFILE_CHECKS.filter((_,i)=>Boolean(checked?.[i])).length/PROFILE_CHECKS.length*100)}
export function competitorRows(text){
 const errors=[], rows=[];
 String(text??'').split(/\r?\n/u).forEach((line,i)=>{
  if(!line.trim())return;
  const [name,views,...baseline]=line.split(';').map(clean);
  const number=s=>/^\d+$/.test(s)?Number(s):NaN;
  const v=number(views??''), b=baseline.map(number);
  if(!name||!Number.isSafeInteger(v)||v<0||b.length<3||!b.every(n=>Number.isSafeInteger(n)&&n>=0)){
   errors.push(`Zeile ${i+1}: Name;Aufrufe;mindestens drei Vergleichswerte als ganze Zahlen.`);return;
  }
  b.sort((a,b)=>a-b);const mid=Math.floor(b.length/2), median=b.length%2?b[mid]:(b[mid-1]+b[mid])/2;
  if(median<=0){errors.push(`Zeile ${i+1}: Vergleichsmedian muss positiv sein.`);return;}
  rows.push({name,views:v,median,multiple:v/median});
 });
 return {rows:rows.sort((a,b)=>b.multiple-a.multiple),errors};
}
export function weekPlan(key){const b=BRANDS[brandKey(key)];return ['Mo','Di','Mi','Do','Fr','Sa','So'].map((day,i)=>({day,format:['Reel','Story','Reel','Foto','Reel','Story','Auswertung'][i],topic:b.topics[i]}))}
export function replyDraft(kind,name,details){
 const who=clean(name), fact=clean(details);
 const hi=who?`Hallo ${who}!`:'Hallo!';
 if(kind==='frage')return `${hi} Danke für deine Frage! ${fact||'Wir prüfen das gerne und melden uns mit den passenden Informationen.'}`;
 if(kind==='lob')return `${hi} Vielen Dank für die lieben Worte! Das freut uns sehr.${fact?' '+fact:''}`;
 if(kind==='anfrage')return `${hi} Danke für deine Anfrage! ${fact||'Bitte verrate uns den gewünschten Termin und was du dir vorstellst. Dann können wir die Verfügbarkeit prüfen.'}`;
 return `${hi} Danke für deine Rückmeldung. ${fact||'Wir würden uns das gerne genauer ansehen. Bitte schick uns die Details privat.'}`;
}

export const BUSINESS_GOALS=Object.freeze({
 markus:'Neue Follower, Profilbesuche oder Besucheraktionen',
 judith:'Tortenanfragen und bestätigte Bestellungen',
 friedrich:'Reservierungen, Brötchen-Bestellungen und Besuchsanfragen',
 dynastie:'Wiedergabedauer, wiederkehrende Zuschauer und neue Follower',
 mira:'Qualifizierte Affiliate-Klicks und bestätigte Verkäufe',
 park:'Mietanfragen, Besichtigungen und bestätigte Vermietungen'
});
const PLATFORM=new Set(['Instagram','Facebook','TikTok','YouTube','Google','X','Threads','Website']);
const stamp=s=>/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2})?(?:Z|[+-]\d{2}:\d{2})$/u.test(s)&&Number.isFinite(Date.parse(s))?Date.parse(s):null;
function optionalNumber(s,integer=true){if(s==='')return null;if(!/^\d+(?:[.,]\d+)?$/u.test(s))return NaN;const n=Number(s.replace(',','.'));return Number.isFinite(n)&&n>=0&&(!integer||Number.isSafeInteger(n))?n:NaN}
function pct(n,d){return n===null||d===null||d<=0?null:100*n/d}
export function performanceRows(input){
 const rows=[],errors=[],seen=new Set();
 String(input??'').split(/\r?\n/u).forEach((raw,i)=>{
  if(!raw.trim())return;
  const v=raw.split(';').map(clean);
  if(v.length!==11){errors.push('Zeile '+(i+1)+': genau 11 Felder (Semikolon) erforderlich.');return}
  const [id,platform,published,measured,views,clicks,goal,actions,avg,duration,hook]=v;
  const pub=stamp(published),meas=stamp(measured);
  const nums=[optionalNumber(views),optionalNumber(clicks),optionalNumber(actions),optionalNumber(avg,false),optionalNumber(duration,false)];
  if(!id||id.length>160||!PLATFORM.has(platform)||!goal||goal.length>80||hook.length>250||pub===null||meas===null||meas<pub||nums.some(Number.isNaN)||nums[4]===0){
   errors.push('Zeile '+(i+1)+': ID, Plattform, Ziel, vollständige Zeitstempel sowie gültige Zahlen prüfen.');return
  }
  const age=(meas-pub)/3600000, stage=age>=18&&age<=30?'24 Stunden':age>=144&&age<=192?'7 Tage':'Anderer Zeitpunkt';
  const [viewsN,clicksN,actionsN,avgN,durationN]=nums;
  const key=[id,platform,published,measured].join('|');
  if(seen.has(key)){errors.push('Zeile '+(i+1)+': doppelter Messzeitpunkt übersprungen.');return}
  seen.add(key);
  rows.push({id,platform,published,measured,age,stage,goal,views:viewsN,clicks:clicksN,actions:actionsN,avg:avgN,duration:durationN,hook,clickRate:pct(clicksN,viewsN),actionRate:pct(actionsN,viewsN),watchRate:pct(avgN,durationN)});
 });
 rows.sort((a,b)=>a.platform.localeCompare(b.platform)||a.goal.localeCompare(b.goal)||a.id.localeCompare(b.id)||Date.parse(a.measured)-Date.parse(b.measured));
 // Group only comparable platform, goal and measurement interval. Keep latest sample per reel and interval.
 const groups=new Map();
 for(const r of rows){
  if(r.stage==='Anderer Zeitpunkt'||r.actionRate===null||r.views<100)continue;
  const k=[r.platform,r.goal,r.stage].join(' · ');
  if(!groups.has(k))groups.set(k,new Map());
  groups.get(k).set([r.id,r.published].join('|'),r);
 }
 const comparisons=[];
 for(const [key,items] of groups){
  if(items.size<3)continue;
  const entries=[...items.values()].sort((a,b)=>b.actionRate-a.actionRate||b.actions-a.actions);
  comparisons.push({key,count:entries.length,top:entries[0],lowest:entries.at(-1),topThree:entries.slice(0,3)});
 }
 return {rows,errors,comparisons};
}

export const EDITORIAL_STEPS=Object.freeze([
 'Sofortiger konkreter Einstieg: erstes Bild oder erste Sekunde.',
 'Ein klares Versprechen oder eine erkennbare Frage.',
 'Erster echter Nutzen, eine Antwort oder Handlung sofort.',
 'Neugier: erste neue Frage oder überraschende Wendung.',
 'Zweiter konkreter Nutzen oder eine Konsequenz.',
 'Neugier steigern: zweite Wendung, höherer Einsatz.',
 'Den stärksten Moment und eine echte Auflösung liefern; bei Serien kann danach ein Cliffhanger folgen.',
 'Erst dann genau eine passende, natürliche Handlungsaufforderung.'
]);
export function editorialReview(checked=[]){
 const done=EDITORIAL_STEPS.filter((_,i)=>checked[i]===true).length;
 return {done,total:EDITORIAL_STEPS.length,complete:done===EDITORIAL_STEPS.length};
}
