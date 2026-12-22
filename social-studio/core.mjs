export const BRANDS = Object.freeze({
  markus: {name:'Markus Ruess', handle:'@mrschwanberg', back:'../facebook-markus/', topics:['Baden-Tipp mit echtem Ortsbezug','Baden, als wär’s 1986: neue Szene','Drei lokale Tipps fürs Wochenende','Ein Blick hinter die Kulissen','Kurzer Rückblick mit persönlicher Empfehlung','Lokale Frage an die Community','Beste Beiträge auswerten']},
  judith:{name:'Judith und die Torten',handle:'@judithunddietorten',back:'../meta-judith/',topics:['Anschnitt einer echten Torte','Hochzeitstorte: Detail und Location','Ein Blick in die Backstube','Mehlspeisen: Originalfoto und Frage','Wunschtorte: Termin und Gästezahl','Saisonprodukt nur bei bestätigter Verfügbarkeit','Anfragen und erfolgreiche Formate auswerten']},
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
