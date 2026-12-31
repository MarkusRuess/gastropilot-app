export const identity = 'Mira Navell · virtuelle KI-Moderatorin der Brot & Wasser RA GmbH. Originalporträt mira.png, braunes Haar, heller Blazer, grünes Oberteil. Nachtblau, Elfenbein und Kupfer. Deutsch, Piper de_DE-kerstin-low, ruhig, direkt, kurze Sätze mit Pausen. Keine fremden Stimmen oder Gesichter.';
export const beats = ['Hook','Ausgangslage','Eingabe','Re-Hook','Ergebnis','Handlung'];
export const example = [
  'Was kosten dich vierzig Cent mehr pro Brot?',
  'Du verkaufst es für vier Euro neunzig.',
  'Die Ware kostet bisher einen Euro achtundfünfzig.',
  'Und jetzt? Einen Euro achtundneunzig.',
  'Pro Brot bleiben nur noch zweiundneunzig Cent übrig.',
  'Prüfe deinen Einkaufspreis, bevor du die Karte druckst.'
];

const stamp = s => '00:00:' + String(s).padStart(2,'0') + ',000';
export function cut(lines, seconds) {
  if (![3,4,5].includes(seconds) || lines.length !== beats.length)
    throw Error('Bitte sechs Einstellungen mit je 3 bis 5 Sekunden planen.');
  const shots = lines.map((line,i) => {
    const text = line.trim().replace(/\s+/g,' ');
    if (!text || text.length > seconds*16 || /[<>{}\\]/.test(text))
      throw Error(beats[i] + ' prüfen. Nur Klartext, 1 bis ' + seconds*16 + ' Zeichen.');
    return {start:i*seconds, end:(i+1)*seconds, text};
  });
  const srt = shots.map(({start,end,text},i) =>
    (i+1)+'\n'+stamp(start)+' --> '+stamp(end)+'\n'+text+'\n').join('\n');
  return {srt, project:{version:1, brand:'mira', seconds, shots}};
}
