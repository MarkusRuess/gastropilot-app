import {EDITORIAL_STEPS} from './core.mjs';
export const BRANDS=Object.freeze({
 markus:{name:'Markus Ruess',place:'Baden bei Wien',style:'Dunkelgrün, warmes Gold, authentische Stadtaufnahmen, elegante Typografie.',goal:'Baden entdecken · dem Profil folgen'},
 judith:{name:'Judith und die Torten',place:'Backstube in Baden bei Wien',style:'Rosé, Elfenbein, Schokolade; echte Produktfotos, appetitliche Texturen, feine Handarbeit.',goal:'Torte anfragen · judithwalli.at'},
 friedrich:{name:'Das Friedrich',place:'Grüner Markt, Baden bei Wien',style:'Dunkelgrün, Creme und Gold; echtes Lokal, freundliche Gäste, warmes Abendlicht.',goal:'Den Abend im Friedrich beginnen · dasfriedrich.at'},
 'baden1986':{name:'Baden, als wär’s 1986',place:'Baden bei Wien',style:'1980er-Jahre, natürliche Hauttextur, analoge Filmkörnung, warme Stadtkulisse; dieselben freigegebenen Figuren und Stimmen.',goal:'Folgen und das nächste Kapitel sehen'},
 dynastie:{name:'Baden – Die Dynastie',place:'Baden bei Wien',style:'Elegantes Familiendrama, reale Lichtquellen, natürliche Haut, echtes Schauspiel, dieselben freigegebenen Figuren und Stimmen.',goal:'Folgen und die nächste Wendung erleben'},
 mira:{name:'Mira Navell',place:'neutrales Markenstudio',style:'Nachtblau, Elfenbein und Kupfer; wiedererkennbare virtuelle Moderatorin, dezentes Make-up.',goal:'Mehr über das vorgestellte Angebot erfahren'},
 park:{name:'Friedrich Park',place:'Oberwaltersdorf',style:'Modernes Grün, klare Perspektiven, echte Standortaufnahmen.',goal:'Verfügbarkeit anfragen · friedrichpark.at'}
});
export const PREMIUM_STEPS=Object.freeze([
 '1. Standbild: Licht, Komposition und natürliche Details zuerst gestalten. ChatGPT-Bildwerkzeuge oder eigene Fotos nutzen.',
 '2. Referenz-Treue: Originalprodukt, Gesicht, Kleidung und Ort gegen die freigegebene Vorlage prüfen. Fehler am Standbild korrigieren, nicht im Video kaschieren.',
 '3. Animation: Freigegebenes Standbild als Startbild in Grok innerhalb des bestehenden Web-Abos verwenden. Kontingent vorher prüfen, eine Schlüsselaufnahme als Test; keine API, keine Nachladung, keine automatische Wiederholung.',
 '4. Finish: Material lokal schneiden, Farbe und Ton behutsam angleichen; 1080p-Ausgabe nur aus geeigneter Vorlage, keine erfundenen Details durch Hochskalierung.',
 '5. Sicht- und Hörprüfung: Bild für Bild auf Identität, Hände, Produkt, Bewegung, Untertitel, Lippen und Ton achten. Unstimmige Aufnahmen nicht veröffentlichen; Lizenz, KI-Kennzeichnung und Freigabe prüfen.'
]);
const DURATIONS=[15,30,45,60];
const FRAMES={'9:16':'9:16 Hochformat, Gesichter und Text innerhalb mittlerer 80 %; UI-Ränder freihalten','16:9':'16:9 Querformat, klare Silhouetten und ausreichend Platz für Titel'};
const MODES={
 commercial:[
 ['Einstieg','85 mm, Nahaufnahme, ruhiger Vorwärtszug','Ein überraschendes Produktdetail oder echter visueller Moment eröffnet sofort.','Ein konkretes Detail macht neugierig.'],
 ['Kontext','35 mm, halbtotale, statisch','Zeige den echten Ort und die Ausgangssituation mit einer klaren Handlung.','Ein kurzer Satz erklärt den Nutzen.'],
 ['Handwerk','50 mm, Detail, stabil','Ein einzelner plausibler Arbeitsschritt oder das Produkt in echter Benutzung.','Fakt oder visuelles Detail statt allgemeiner Behauptung.'],
 ['Ergebnis','50 mm, mittlere Einstellung, sanfter Schwenk','Das Produkt ist klar erkennbar, authentisch und unverändert.','Ein kurzer, überprüfbarer Vorteil.'],
 ['Emotion','85 mm, Reaktion, statisch','Zeige die natürliche Reaktion einer erwachsenen Person; kein gespieltes Testimonial.','Keine erfundene Kundenaussage oder Garantie.'],
 ['Abschluss','50 mm, ruhiges Schlussbild','Halte Platz für Markenname und eindeutige Handlungsaufforderung frei.','Marke und nächste Handlung im Schnitt ergänzen.']
 ],
 fiction:[
 ['Konflikt','85 mm, Großaufnahme, statisch','Beginne unmittelbar mit einer konkreten unerwarteten Handlung oder einem Vorwurf.','Kurzer Satz von Figur A, keine lange Einleitung.'],
 ['Gegenspiel','85 mm, Gegenschuss, gleiche Achse','Figur B antwortet direkt und blickt plausibel zu Figur A.','Figur B antwortet; Stimme und Blickrichtung konsistent.'],
 ['Beweis','50 mm, Detailaufnahme, statisch','Zeige ein relevantes Objekt, einen Hinweis oder eine Reaktion; keine unleserliche generierte Schrift.','Eine neue Information verändert die Situation.'],
 ['Wendung','35 mm, Zweier-Einstellung, stabil','Eine konkrete Enthüllung kippt die Machtverhältnisse; Figuren bewegen sich natürlich.','Kurzer Wechsel A/B; Raum für echte Pausen.'],
 ['Konsequenz','85 mm, Reaktion, statisch','Die Reaktion zeigt, was auf dem Spiel steht. Keine künstliche Mimik.','Wenige Wörter mit emotionaler Konsequenz.'],
 ['Cliffhanger','85 mm, Nahaufnahme, langsamer Zug','Ein offener Konflikt oder eine überraschende Frage; Schnitt vor der Antwort.','Spannender Untertitel im Schnitt; Fiktionshinweis im Abspann und Plattformkennzeichnung beachten.']
 ]
};
const clean=(v,n)=>String(v??'').trim().slice(0,n);
export function createPlan(input={}){
 const brand=Object.hasOwn(BRANDS,input.brand)?input.brand:'markus', b=BRANDS[brand];
 const mode=input.mode==='fiction'?'fiction':'commercial';
 const duration=Number(input.duration);if(!DURATIONS.includes(duration))throw new Error('Bitte eine gültige Laufzeit wählen.');
 const brief=clean(input.brief,1000);if(!brief)throw new Error('Bitte die Idee oder Handlung beschreiben.');
 const ref=clean(input.reference,600), cast=clean(input.cast,600), CTA=clean(input.cta,160)||b.goal;
 const frame=Object.hasOwn(FRAMES,input.frame)?input.frame:'9:16';
 const count=duration===15?3:duration===30?4:duration===45?5:6;
 const indices=count===3?[0,2,5]:count===4?[0,1,3,5]:count===5?[0,1,2,3,5]:[0,1,2,3,4,5];
 if(mode==='fiction'&&count===3)indices.splice(0,3,0,1,5);
 const base=Math.floor(duration/count),rem=duration%count;
 let time=0;
 const consistency='Identität, Gesicht, Frisur, Kleidung, Produktform, Farben, Ort und Achse über alle Einstellungen beibehalten. Natürliche Gesichter mit feiner Hautstruktur, kein Plastiklook. Anatomie, Hände, Blickrichtung, Lippen und Physik korrekt; keine widersprüchlichen Türen, keine künstlichen Übergänge.';
 const shots=indices.map((which,i)=>{
  const [title,camera,action,audio]=MODES[mode][which];
  const length=base+(i<rem?1:0),start=time;time+=length;
  const prompt=[
   'EINSTELLUNG '+(i+1)+' · '+length+' Sekunden · '+title,
   'Format: '+FRAMES[frame]+'. Ort: '+b.place+'. Stil: '+b.style,
   'Kamera: '+camera+'; natürliche Schärfentiefe, reale Lichtquellen, subtile Filmkörnung.',
   'Auftrag / Handlung: '+brief+'. Ziel dieser Einstellung: '+action,
   ref?'Originalreferenz separat als Bild beifügen: '+ref+'.':'Wenn vorhanden, freigegebenes Originalfoto separat beifügen.',
   cast?'Verbindliche Figuren / Stimmen: '+cast+'.':'Keine neuen Gesichter oder Stimmen ohne Freigabe.',
   consistency,'Ton: '+audio+' Dialog nur falls im Brief enthalten, Sprecher klar trennen; keine bekannte Musik, keine fremden Logos. Kein unleserlicher Text im Bild. Text erst im Schnitt.'
  ].join('\n');
  const stillPrompt=[
   'STANDBILD · '+title+' · '+frame,
   'Ort: '+b.place+'. Markenlook: '+b.style,
   'Konzept: '+brief+'. Bildmoment: '+action,
   'Komposition: '+camera+'; als einzelner ruhiger Fotomoment ohne Kamerabewegung, echte Schatten, natürliche Oberflächen, glaubwürdige Proportionen.',
   ref?'Freigegebene Originalreferenz beifügen und exakt abgleichen: '+ref:'Bei realen Produkten oder Orten zuerst eigene freigegebene Fotos verwenden; keine erfundenen Produktdetails.',
   cast?'Identität anhand freigegebener Figurenreferenzen sichern: '+cast:'Keine neuen Gesichter ohne Freigabe.',
   consistency,'Keine Schrift, kein eingebranntes Logo, kein Beauty-Filter. Standbild vor jeder Animation prüfen.'
  ].join('\n');
  const motionPrompt=[
   'ANIMATION AB FREIGEGEBENEM STANDBILD · '+title+' · '+length+' s geplante Schnittlänge',
   'Das geprüfte Startbild unverändert übernehmen; keine Neugestaltung. '+consistency,
   'Kamera: '+camera+'. Bewegung nur soweit für diese Einstellung notwendig: '+action,
   'Dauerhafte räumliche Kontinuität, sanfte reale Bewegung, plausibler Blickwechsel; keine sprunghaften Morphs, keine künstliche Zeitlupe oder übertriebene Mimik.',
   'Ton: '+audio+' Stimmen, Untertitel und eigene oder passend lizenzierte Musik erst beim Schnitt zuverlässig prüfen. Kein bekannter Song.',
   'Nur bestehendes Grok-Web-Abo und verfügbares Kontingent; kein API-Aufruf, keine automatische Wiederholung. Renderlänge nach tatsächlicher Modelloption wählen; bei Abweichung im Schnitt kürzen.'
  ].join('\n');
  return {number:i+1,start,end:time,length,title,camera,action,audio,prompt,stillPrompt,motionPrompt};
 });
 const single='SPARPRODUKTION: Nur erste, vorab freigegebene Schlüsselaufnahme generieren; maximal ein Auftrag, keine automatische Wiederholung. Rest mit vorhandenen freigegebenen Aufnahmen und Schnitt planen. Mehrere Prompts sind Optionen, nicht automatisch einzelne KI-Aufträge.';
 const checklist=['Standbild vor Animation per Sichtvergleich geprüft; echte Produkte und freigegebene Gesichter unverändert','Bewegung des Startbildes geprüft: keine Sprünge, keine Morphs, reale Lichtquellen und natürliche Mikrobewegungen','Acht Redaktionsschritte geprüft: frühe Auflösung, zwei Spannungsimpulse, stärkster Moment, ein CTA','Originalreferenzen und Nutzungsrechte geklärt','Figuren und Stimmen konsistent; bei Dialog mindestens zwei klar getrennte Sprecher','Einstieg innerhalb der ersten zwei Sekunden, Handlung glaubwürdig','Text und Preise bestätigt; Untertitel im Schnitt, keine geschützte Titelmusik','Kontingent vor Produktion prüfen; keine Wiederholung ohne Entscheidung','Finish bei Originalauflösung kontrolliert; Export, Lautstärke, Untertitel und Rechte geprüft','Freigabe der finalen Vorschau; nichts automatisch veröffentlichen'];
 const master=[b.name+' · '+duration+' Sekunden · '+frame,'KONZEPT: '+brief,'Markenlook: '+b.style,'Ziel: '+CTA,'REDAKTIONSSTANDARD: '+EDITORIAL_STEPS.map((s,i)=>(i+1)+'. '+s).join(' | ')+' Bei kurzen Clips kombinieren; in Dialogen natürliche zwei Spannungsimpulse und echte Auflösung statt künstlicher Wiederholung. Nur ein CTA. Keine falschen Versprechen.','PREMIUM-WORKFLOW (Planung, keine automatische Ausführung):',...PREMIUM_STEPS,single,'Storyboard (Zeitangaben sind geplante Schnittlängen, keine Garantie des Videomodells):',...shots.map(s=>s.start+'–'+s.end+' s | '+s.title+' | '+s.camera+' | '+s.action),'STANDBILDER UND ANIMATIONSPROMPTS:',...shots.flatMap(s=>[s.stillPrompt,s.motionPrompt]),'SCHLUSSBILD: '+CTA,'QUALITÄTSKONTROLLE: '+checklist.join(' | ')].join('\n\n');
 return {brand,name:b.name,mode,duration,frame,brief,CTA,shots,single,checklist,master,productionSteps:[...PREMIUM_STEPS]};
}
