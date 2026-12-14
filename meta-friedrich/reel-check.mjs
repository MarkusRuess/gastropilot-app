export const MAX_PREVIEW_BYTES=200*1024*1024;
export const fileNameOK=name=>typeof name==='string'&&/\.(mp4|mov)$/i.test(name);
export function videoChecks({width,height,duration}){
 const issues=[];
 if(!Number.isSafeInteger(width)||!Number.isSafeInteger(height)||width<540||height<960||width>1920)issues.push('Auflösung: mindestens 540 × 960 und höchstens 1920 Pixel Breite.');
 if(width*16!==height*9)issues.push('Hochformat 9:16 verwenden.');
 if(!Number.isFinite(duration)||duration<4||duration>60)issues.push('Videolänge für beide Kanäle: 4 bis 60 Sekunden.');
 return issues;
}
export function hasIsoMediaHeader(prefix){
 // Expect a sane first ISO BMFF box; this does not verify codecs, frame rate or bitrate.
 return prefix.length>=12&&prefix[4]===102&&prefix[5]===116&&prefix[6]===121&&prefix[7]===112;
}
