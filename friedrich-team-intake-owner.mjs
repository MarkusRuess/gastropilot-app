export function manualTeamCard({kind,ref,day,time,items,guests,name}) {
  if(!/^\d{4}-\d{2}-\d{2}$/.test(day)||!/^\d{2}:\d{2}$/.test(time)) throw Error('Bitte Datum und Uhrzeit eintragen.');
  const args={p_kind:kind,p_ref:null,p_day:day,p_time:time,p_details:{}};
  if(kind==='order'){
    if(!/^\d{1,12}$/.test(ref))throw Error('Bitte die Shop-Bestellnummer eintragen.');
    const lines=items.split(/\r?\n/).map(x=>x.trim()).filter(Boolean);
    if(!lines.length||lines.length>100)throw Error('Bitte alle Bestellpositionen eintragen.');
    args.p_ref=ref;
    args.p_details.positions=lines.map(line=>{
      const match=line.match(/^([1-9]\d{0,3})\s+[x×]\s+(.+)$/i);
      if(!match||+match[1]>1000||match[2].length>160||/[<>\u0000-\u001f\u007f]/.test(match[2]))
        throw Error('Bitte jede Position nach diesem Muster eintragen: 4 × Lachs-Baguette.');
      return {product:match[2].trim(),quantity:+match[1]};
    });
  }else if(kind==='reservation_request'){
    if(!/^[1-9]\d{0,2}$/.test(guests)||+guests>150)throw Error('Bitte die Personenzahl eintragen.');
    if(name.length<2||name.length>80||/[<>]/.test(name))throw Error('Bitte den Reservierungsnamen eintragen.');
    args.p_details.guests=+guests;args.p_details.name=name;
  }else throw Error('Unbekannte Aufgabe.');
  return args;
}

export function mountTeamIntake({db,host,allowed}){
  const doc=host.ownerDocument;
  const make=(tag,label)=>Object.assign(doc.createElement(tag),label?{textContent:label}:{});
  const box=make('details'), form=make('form'), status=make('p');
  status.setAttribute('role','status');
  box.append(make('summary','Bestellung oder Reservierung ans Team'),make('p','Manuelle Übergabe nach Prüfung. Keine automatische Übernahme aus dem Postfach und keine Nachricht an Gäste.'),form,status);
  host.append(box);
  const fields={};
  function field(key,label,tag='input',type='text'){
    const wrap=make('label',label), input=make(tag);
    if(tag==='input')input.type=type;
    input.name=key;wrap.append(input);form.append(wrap);fields[key]=input;
    return wrap;
  }
  field('kind','Art','select');
  for(const [key,name] of [['order','Bestellung'],['reservation_request','Reservierungsanfrage']]){
    const option=make('option',name);option.value=key;fields.kind.append(option);
  }
  field('day','Datum','input','date');field('time','Uhrzeit (Wien)','input','time');
  const order=[field('ref','Shop-Bestellnummer'),field('items','Produkte und Mengen, je eine Zeile','textarea')];
  fields.ref.inputMode='numeric';fields.ref.maxLength=12;fields.items.placeholder='4 × Lachs-Baguette';fields.items.rows=4;
  const reservation=[field('guests','Personenzahl','input','number'),field('name','Name der Reservierung')];fields.name.maxLength=80;fields.guests.min=1;fields.guests.max=150;
  const send=make('button','Fürs Team eintragen');send.type='submit';form.append(send);
  function showFields(){
    const isOrder=fields.kind.value==='order';
    for(const row of order)row.hidden=!isOrder;
    for(const row of reservation)row.hidden=isOrder;
  }
  fields.kind.onchange=showFields;showFields();
  let generation=0;
  function clear(){++generation;form.reset();showFields();status.textContent='';send.disabled=false;}
  function sync(){
    box.hidden=!allowed();
    if(box.hidden){box.open=false;clear();}
  }
  box.addEventListener('toggle',()=>{if(!box.open)clear();});
  form.onsubmit=async e=>{
    e.preventDefault();
    if(!allowed()||!box.open||send.disabled)return;
    const run=++generation;send.disabled=true;
    try{
      const data=manualTeamCard(Object.fromEntries(Object.entries(fields).map(([k,v])=>[k,v.value])));
      const r=await db.rpc('friedrich_team_owner_add',data);
      if(run!==generation||!allowed()||!box.open)return;
      if(r.error||!['added','duplicate'].includes(r.data))throw Error('Übergabe nicht bestätigt. Bitte Angaben prüfen.');
      if(r.data==='added'){form.reset();showFields();}
      status.textContent=r.data==='added'?'Ans Team übergeben.':'Bereits im Team, kein Duplikat angelegt.';
    }catch(error){if(run===generation&&allowed())status.textContent=error.message;}
    finally{if(run===generation)send.disabled=false;}
  };
  sync();return {sync};
}
