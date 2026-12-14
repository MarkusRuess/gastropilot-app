import {fileNameOK,hasIsoMediaHeader,MAX_PREVIEW_BYTES,videoChecks} from './reel-check.mjs';
const input=document.querySelector('#reel-file'),status=document.querySelector('#reel-status'),video=document.querySelector('#reel-preview');
let current=null,serial=0;
function release(){
 if(current){URL.revokeObjectURL(current);current=null;}
 input.dispatchEvent(new CustomEvent('reel:preflight',{detail:false}));
 video.onloadedmetadata=null;video.onerror=null;video.hidden=true;video.removeAttribute('src');video.load();
}
async function preview(){
 const n=++serial,file=input.files?.[0];
 release();
 if(!file){status.textContent='Noch keine Datei ausgewählt.';return;}
 if(!fileNameOK(file.name)||file.size<12||file.size>MAX_PREVIEW_BYTES){status.textContent='Bitte eine MP4- oder MOV-Datei bis 200 MB verwenden.';return;}
 status.textContent='Datei wird auf diesem Gerät geprüft …';
 try{
  const header=new Uint8Array(await file.slice(0,12).arrayBuffer());
  if(n!==serial)return;
  if(!hasIsoMediaHeader(header)){status.textContent='Die Datei hat kein unterstütztes MP4-/MOV-Format.';return;}
  const url=URL.createObjectURL(file);current=url;
  video.onloadstart=()=>{if(n===serial&&current===url)video.hidden=true;};
  video.onloadedmetadata=()=>{
   if(n!==serial||current!==url)return;
   const issues=videoChecks({width:video.videoWidth,height:video.videoHeight,duration:video.duration});
   status.textContent=issues.length?'Vor der Übergabe prüfen: '+issues.join(' '):
     'Vorschau bereit. Auflösung, Format und Länge passen. Bildrate, Ton und Meta-Freigabe wurden noch nicht geprüft.';
   video.hidden=false;
   input.dispatchEvent(new CustomEvent('reel:preflight',{detail:issues.length===0}));
  };
  video.onerror=()=>{if(n===serial&&current===url){release();status.textContent='Dieses Gerät konnte das Video nicht öffnen.';}};
  video.src=url;
 }catch{if(n===serial){release();status.textContent='Die Datei konnte nicht gelesen werden.';}}
}
input.onchange=()=>void preview();
window.addEventListener('pagehide',()=>{++serial;release();});
