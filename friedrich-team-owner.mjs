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
  const group=make('button','Gemeinsamen Gruppenlink erstellen');group.type='button';
  const close=make('button','Gruppenanmeldung schließen');close.type='button';
  const groupText=make('textarea');groupText.readOnly=true;groupText.hidden=true;groupText.rows=5;
  groupText.setAttribute('aria-label','Link und Anmeldedaten für die Gruppe');
  const groupCopy=make('button','Gruppennachricht kopieren');groupCopy.type='button';groupCopy.hidden=true;
  const activity=make('ul');
  const presence=make('p');
  box.append(make('summary','Friedrich AI · Team-Zugänge'),group,close,groupText,groupCopy,
    label,issue,refresh,msg,copy,manual,presence,list,make('h4','Letzte Änderungen'),activity);
  host.append(box);
  let gen=0,refreshing=false;
  const active=n=>n===gen&&allowed()&&box.open;
  const clear=()=>{manual.value='';manual.hidden=true;copy.hidden=true;groupText.value='';groupText.hidden=true;groupCopy.hidden=true;};
  async function load(n,includeHistory=true){
    const res=await db.rpc('friedrich_team_devices');
    if(!active(n))return;
    if(res.error||!Array.isArray(res.data))throw Error('not available');
    list.replaceChildren();
    const online=res.data.filter(device=>device.online===true).length;
    presence.textContent=online===1?'1 Gerät online':online+' Geräte online';
    for(const device of res.data){
      const disabled=!!device.revoked_at, expired=Date.parse(device.token_until??device.invite_until)<=Date.now();
      const entry=make('li');
      entry.append(make('span',device.label+' · '+(disabled?'Gesperrt':expired?'Abgelaufen':device.activated_at?(device.online===true?'Online':'Offline'):'Einladung offen')),' ');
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
    if(!includeHistory)return;
    const history=await db.rpc('friedrich_team_activity');
    if(!active(n))return;
    activity.replaceChildren();
    const statusNames={taken:'übernommen',ready:'vorbereitet',collected:'abgeholt',confirmed:'intern bestätigt',declined:'intern abgelehnt'};
    if(!history.error&&Array.isArray(history.data))for(const row of history.data){
      const t=new Date(row.recorded_at);
      const time=Number.isFinite(t.getTime())?new Intl.DateTimeFormat('de-AT',{dateStyle:'short',timeStyle:'short',timeZone:'Europe/Vienna'}).format(t):'';
      activity.append(make('li',time+' · '+row.employee_name+' · '+(row.kind==='order'?'Bestellung':'Reservierung')+' '+(statusNames[row.status]??row.status)));
    }
  }
  async function guarded(fn){
    if(!active(gen))return;
    const n=gen; issue.disabled=true;refresh.disabled=true;group.disabled=true;close.disabled=true;
    try{await fn(n);}catch{if(active(n))msg.textContent='Team-Zugänge sind noch nicht verfügbar.';}
    finally{if(active(n)){issue.disabled=false;refresh.disabled=false;group.disabled=false;close.disabled=false;}}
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
  group.onclick=()=>void guarded(async n=>{
    if(!doc.defaultView.confirm('Eine neue Gruppenanmeldung erstellen? Das vorige Team-Passwort wird ungültig. Bereits angemeldete Handys bleiben angemeldet.'))return;
    clear();const r=await db.rpc('friedrich_team_group_open',{p_slots:30});
    if(!active(n))return;
    if(r.error||!(/^[a-f0-9]{24}$/.test(r.data?.password??'')))throw Error('enrollment unavailable');
    const url=new URL('./friedrich-ai/',doc.location.href);
    groupText.value=['Friedrich AI für unser Team: '+url.href,
      'Benutzername: '+r.data.username,'Team-Passwort: '+r.data.password,
      'Bitte im Browser öffnen und zuerst als Symbol zum Startbildschirm hinzufügen. Dann einmal mit deinem eigenen Namen anmelden. Passwort nicht weitergeben.'].join('\n');
    groupText.hidden=false;groupCopy.hidden=false;
    msg.textContent='Gemeinsame Anmeldung: 72 Stunden gültig. Bereits angemeldete Geräte bleiben aktiv.';
  });
  groupCopy.onclick=async()=>{
    if(!active(gen)||!groupText.value)return;
    try{await doc.defaultView.navigator.clipboard.writeText(groupText.value);msg.textContent='Gruppennachricht kopiert. Bitte nur mit dem Friedrich-Team teilen.';}
    catch{groupText.focus();groupText.select();}
  };
  close.onclick=()=>void guarded(async n=>{
    if(!doc.defaultView.confirm('Neue Gruppenanmeldungen sperren? Bereits angemeldete Geräte bleiben aktiv.'))return;
    const r=await db.rpc('friedrich_team_group_close');if(!active(n))return;
    if(r.error||!r.data)throw Error('close not confirmed');
    clear();msg.textContent='Gruppenanmeldung geschlossen.';
  });
  refresh.onclick=()=>void guarded(load);
  doc.defaultView?.setInterval(()=>{
    if(!active(gen)||doc.hidden||refresh.disabled||refreshing)return;
    const n=gen;
    refreshing=true;
    void load(n,false).catch(()=>{
      if(active(n)){presence.textContent='Online-Status gerade nicht verfügbar.';list.replaceChildren();}
    }).finally(()=>{refreshing=false;});
  },30000);
  box.addEventListener('toggle',()=>{if(box.open&&allowed())void guarded(load);else{++gen;clear();list.replaceChildren();presence.textContent='';activity.replaceChildren();issue.disabled=false;refresh.disabled=false;group.disabled=false;close.disabled=false;}});
  function sync(){
    if(!allowed()){++gen;box.open=false;clear();field.value='';msg.textContent='';list.replaceChildren();presence.textContent='';activity.replaceChildren();issue.disabled=false;refresh.disabled=false;group.disabled=false;close.disabled=false;}
    box.hidden=!allowed();
  }
  sync();
  return {sync};
}
