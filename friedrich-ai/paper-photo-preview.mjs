export const MAX_PHOTO_BYTES=12*1024*1024;

export function photoIssue(file) {
  if(!file) return 'Kein Foto ausgewählt.';
  if(!/^image\/(?:jpeg|png|webp|heic|heif|avif)$/i.test(file.type||''))
    return 'Bitte ein Foto als JPG, PNG, WebP, HEIF oder AVIF auswählen.';
  if(file.size<1||file.size>MAX_PHOTO_BYTES)
    return 'Das Foto ist leer oder größer als 12 MB. Bitte ein neues Foto aufnehmen.';
  return null;
}

if(typeof document!=='undefined'){
  const id=name=>document.getElementById(name);
  const input=id('paperCamera'), preview=id('paperPhotoPreview'), status=id('paperPhotoStatus'), clear=id('paperPhotoClear');
  let active=null, generation=0;
  function reset(){
    generation++;
    if(active) URL.revokeObjectURL(active);
    active=null;
    preview.removeAttribute('src');
    preview.hidden=true;
    clear.hidden=true;
  }
  input.addEventListener('change',()=>{
    reset();
    const file=input.files?.[0];
    const issue=photoIssue(file);
    if(issue){input.value='';status.textContent=issue;return;}
    const now=generation;
    active=URL.createObjectURL(file);
    clear.hidden=false;
    status.textContent='Foto wird geöffnet …';
    preview.src=active;
    preview.decode().then(()=>{
      if(now!==generation)return;
      preview.hidden=false;
      status.textContent='Foto bereit. Prüfe, ob auch der untere Rand vollständig sichtbar ist.';
    }).catch(()=>{
      if(now!==generation)return;
      reset(); input.value='';
      status.textContent='Dieses Bild kann das Gerät nicht anzeigen. Bitte ein neues Foto aufnehmen oder JPG wählen.';
    });
  });
  clear.addEventListener('click',()=>{reset();input.value='';status.textContent='Foto entfernt.';input.focus();});
  window.addEventListener('pagehide',()=>{reset();input.value='';status.textContent='Noch kein Foto ausgewählt.';});
}
