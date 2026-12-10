export function mountTeamInvites({db,host,allowed}){
  const doc=host.ownerDocument;
  const make=(tag,label)=>Object.assign(doc.createElement(tag),label?{textContent:label}:{});
  const box=make('details'), label=make('label','Mitarbeiter oder Gerät'), field=make('input');
  field.type='text';field.maxLength=80;field.placeholder='z. B. Küche';label.append(field);
  const issue=make('button','Persönlichen Link erstellen');issue.type='button';
  const refresh=make('button','Team-Zugänge aktualisieren');refresh.type='button';
  const list=make('ul');const msg=make('p');msg.setAttribute('role','status');
  const copy=make('button','Link kopieren');copy.type='button';copy.hidden=true;
  const manual=make('input');manual.type='url';manual.readOnly=true;manual.hidden=true;manual.setAttribute('aria-label','Persönlicher Einladungslink');
  box.append(make('summary','Friedrich AI · Team-Zugänge'),label,issue,refresh,msg,copy,manual,list);
  host.append(box);
  let gen=0;
  const active=n=>n===gen&&allowed()&&box.open;
  const clear=()=>{manual.value='';manual.hidden=true;copy.hidden=true;};
  async function load(n){
    const res=await db.rpc('friedrich_team_devices');
    if(!active(n))return;
    if(res.error||!Array.isArray(res.data))throw Error('not available');
    list.replaceChildren();
    for(const device of res.data){
      const disabled=!!device.revoked_at, expired=Date.parse(device.token_until??device.invite_until)<=Date.now();
      const entry=make('li',device.label+' · '+(disabled?'Gesperrt':expired?'Abgelaufen':device.activated_at?'Aktiv':'Einladung offen'));
      if(!disabled&&!expired){
        const revoke=make('button','Zugang sperren');revoke.type='button';
        revoke.onclick=async()=>{
          if(!active(n)||!doc.defaultView.confirm('Diesen Team-Zugang sperren?'))return;
          const result=await db.rpc('friedrich_team_revoke',{p_id:device.id});
          if(!active(n))return;
          if(result.error||!result.data){msg.textContent='Sperren nicht bestätigt. Bitte aktualisieren.';return;}
          clear();msg.textContent='Zugang gesperrt.';
          await load(n).catch(()=>{if(active(n))msg.textContent='Zugang gesperrt. Liste bitte aktualisieren.';});
        };
        entry.append(revoke);
      }
      list.append(entry);
    }
  }
  async function guarded(fn){
    if(!active(gen))return;
    const n=gen; issue.disabled=true;refresh.disabled=true;
    try{await fn(n);}catch{if(active(n))msg.textContent='Team-Zugänge sind noch nicht verfügbar.';}
    finally{if(active(n)){issue.disabled=false;refresh.disabled=false;}}
  }
  issue.onclick=()=>void guarded(async n=>{
    clear(); const value=field.value.trim();
    if(!value){msg.textContent='Bitte einen Namen für das Gerät eintragen.';return;}
    const r=await db.rpc('friedrich_team_invite',{p_label:value});
    if(!active(n))return;
    if(r.error||!(/^[a-f0-9]{64}$/.test(r.data?.invite??'')))throw Error('invite not available');
    const url=new URL('./friedrich-ai/',doc.location.href);
    url.hash=new URLSearchParams({einladung:r.data.invite}).toString();
    manual.value=url.href;manual.hidden=false;copy.hidden=false;field.value='';
    msg.textContent='24 Stunden gültig, einmal verwendbar. Bitte nur privat weitergeben.';
    await load(n).catch(()=>{});
  });
  copy.onclick=async()=>{
    if(!active(gen)||!manual.value)return;
    try{await doc.defaultView.navigator.clipboard.writeText(manual.value);msg.textContent='Persönlichen Link kopiert. Bitte nur diesem Mitarbeiter schicken.';}
    catch{manual.focus();manual.select();}
  };
  refresh.onclick=()=>void guarded(load);
  box.addEventListener('toggle',()=>{if(box.open&&allowed())void guarded(load);else{++gen;clear();list.replaceChildren();issue.disabled=false;refresh.disabled=false;}});
  function sync(){
    if(!allowed()){++gen;box.open=false;clear();field.value='';msg.textContent='';list.replaceChildren();issue.disabled=false;refresh.disabled=false;}
    box.hidden=!allowed();
  }
  sync();
  return {sync};
}
