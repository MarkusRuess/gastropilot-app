// Original editorial templates. Suggestions are editable, never verified facts or a forecast.
export const HOOK_TEMPLATES=Object.freeze([
 ['detail','Detail zuerst',t=>t+': Dieses Detail zählt.'],
 ['moment','Der Moment',t=>t+': Genau hier beginnt es.'],
 ['curiosity','Neugier',t=>'Was steckt hinter '+t+'?'],
 ['question','Echte Frage',t=>t+': Was würdest du wählen?'],
 ['contrast','Kontrast',t=>t+': Alltag oder etwas Besonderes?'],
 ['before','Vorher–Nachher',t=>t+': Vom Anfang zum Ergebnis.'],
 ['mistake','Fehler vermeiden',t=>t+': Worauf kommt es an?'],
 ['why','Warum?',t=>'Warum ist '+t+' so spannend?'],
 ['how','Wie gemacht?',t=>'Wie entsteht '+t+'?'],
 ['behind','Hinter den Kulissen',t=>'Hinter den Kulissen: '+t+'.'],
 ['decision','Entscheidung',t=>t+': Welche Entscheidung zählt?'],
 ['reveal','Enthüllung',t=>t+': Achte auf die nächste Szene.'],
 ['local','Ortsbezug',t=>t+': Was macht Baden besonders?'],
 ['taste','Genussmoment',t=>t+': Ein Moment zum Genießen.'],
 ['craft','Handwerk',t=>t+': Was steckt an Arbeit dahinter?'],
 ['occasion','Anlass',t=>t+': Für welchen Moment würdest du dich entscheiden?'],
 ['solution','Problem und Lösung',t=>t+': So könnte es einfacher gehen.'],
 ['compare','Vergleich',t=>t+': Welcher Weg passt besser?'],
 ['proof','Sichtbarer Beleg',t=>t+': Schau dir das Ergebnis an.'],
 ['tip','Konkreter Tipp',t=>'Ein Tipp zu '+t+'.'],
 ['myth','Annahme hinterfragen',t=>t+': Stimmt das wirklich?'],
 ['feeling','Emotion',t=>t+': Was bleibt dir davon im Kopf?'],
 ['secret','Geheimnis',t=>t+': Noch ist nicht alles gesagt.'],
 ['stakes','Konsequenz',t=>t+': Eine Entscheidung verändert alles.'],
 ['dialog','Dialogmoment',t=>t+': Was würdest du jetzt sagen?'],
 ['cliff','Offener Ausgang',t=>t+': Wie würdest du weitermachen?']
]);
const preferences={
 judith:['detail','craft','taste','moment','occasion','behind','question'],
 friedrich:['taste','local','moment','behind','detail','question','occasion'],
 markus:['local','solution','before','tip','proof','compare','question'],
 dynastie:['secret','stakes','dialog','reveal','cliff','decision','feeling'],
 retro:['feeling','dialog','moment','secret','cliff','local','reveal'],
 mira:['solution','proof','compare','tip','how','mistake','myth'],
 park:['solution','detail','compare','proof','tip','behind','question']
};
const patterns={
 judith:/tort|kuchen|punsch|mehlspeis|back|konditor|hochzeit|baden/i,
 friedrich:/friedrich|aperitiv|bar\b|spritzer|brötchen|kaffee|grünen markt|baden/i,
 markus:/baden|website|kunden|angebot|pilot|unternehmen|check|geschäft/i,
 dynastie:/baden|villa|familie|erbe|brief|geheimnis|verlobung|intrig|nora|alexander|helene|robert/i,
 retro:/baden|1986|martin|sabine|brief|kuss|liebe|wiedersehen/i,
 mira:/tool|werkzeug|check|planer|produkt|website|kunden|angebot|vergleich/i,
 park:/lager|container|garage|oberwaltersdorf|platz|zufahrt/i
};
const clean=s=>String(s??'').trim().replace(/\s+/gu,' ');
export function hookLibrary(topic,brand='markus'){
 const t=clean(topic).slice(0,160);
 if(!t)return [];
 const pref=preferences[brand]||preferences.markus;
 const list=HOOK_TEMPLATES.map(([id,label,format])=>({id,label,text:format(t),recommended:pref.includes(id),check:scoreHook(format(t),brand)}));
 // Ortsbezug nur als Vorschlag, niemals eine falsche Ortsbehauptung bei nicht regionalen Marken.
 const local=list.find(x=>x.id==='local');
 if(local&&['mira','park'].includes(brand)){local.text=brand==='park'?'In Oberwaltersdorf: '+t+'.':'Vor Ort: '+t+'.';local.check=scoreHook(local.text,brand);}
 return list.sort((a,b)=>{const pa=pref.indexOf(a.id),pb=pref.indexOf(b.id);return(pa<0?100:pa)-(pb<0?100:pb)||b.check.score-a.check.score;});
}
export function scoreHook(value,brand='markus'){
 const t=clean(value), words=t?t.split(/\s+/u).length:0, seconds=Math.round(words/2.5*10)/10;
 if(!t)return {score:0,seconds:0,flags:['Einstieg fehlt.'],criteria:[]};
 const context=patterns[brand]||patterns.markus;
 const criteria=[
 {label:'Kurzer Einstieg',max:25,points:words<=8?25:words<=12?15:5,hint:'Kürzer formulieren oder den ersten Bildmoment früher zeigen.'},
 {label:'Direkt beim Thema',max:20,points:/^(hallo|servus|willkommen|hey|in diesem video|heute zeige ich)\b/iu.test(t)?0:20,hint:'Begrüßung weglassen.'},
 {label:'Konkreter Marken-/Szenenbezug',max:25,points:context.test(t)||/\d/u.test(t)?25:10,hint:'Ein sichtbares Detail, Produkt oder einen belegten Ort nennen.'},
 {label:'Neugier oder klarer Nutzen',max:20,points:/[?]|detail|moment|ergebnis|schau|wie|warum|entscheidung|konsequenz|so |tipp|hinter|vom |achte|geheimnis/iu.test(t)?20:10,hint:'Eine echte Frage, Handlung oder einen konkreten Nutzen ergänzen.'},
 {label:'Glaubwürdigkeit',max:10,points:/\b(garantiert|immer|viral|einzigartig|unglaublich|revolutionär|sensationell)\b|\d+\s*€\s*(?:am tag|pro tag)/iu.test(t)?0:10,hint:'Unbelegte Versprechen entfernen oder nachweisen.'}
 ];
 return {score:criteria.reduce((n,x)=>n+x.points,0),seconds,criteria,flags:criteria.filter(x=>x.points<x.max).map(x=>x.hint)};
}
