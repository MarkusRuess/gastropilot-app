const fields='id,received_at,kind,order_number,event_at,guest_count,review_required';
const hub={order:'Bestellung',reservation:'Reservierungsanfrage',invoice:'Rechnung',review:'Zur Prüfung'};
function time(value){
  const d=new Date(value);
  return value && Number.isFinite(d.getTime())
    ? new Intl.DateTimeFormat('de-AT',{dateStyle:'short',timeStyle:'short',timeZone:'Europe/Vienna'}).format(d)
    : 'Zeit fehlt';
}

export function mountFriedrichInbox({db,host,allowed,businessId}){
  if(!host || typeof allowed!=='function') throw new TypeError('Fehlender Zugriffskontext');
  const doc=host.ownerDocument;
  const el=(name,value)=>Object.assign(doc.createElement(name),value===undefined?{}:{textContent:value});
  const section=el('section');section.className='card';section.hidden=true;
  const area=el('details'), summary=el('summary','✉ Posteingang – Das Friedrich');
  const intro=el('p','Bestellungen, Reservierungen und zu prüfende Eingänge. Keine Nachricht wird von hier versendet.');
  const status=el('p','');status.setAttribute('role','status');
  const control=el('button','Aktualisieren');control.type='button';
  const list=el('ul');area.append(summary,intro,control,status,list);section.append(area);host.append(section);
  let generation=0;

  async function refresh(){
    if(!allowed() || section.hidden || !area.open) return;
    const run=++generation;list.replaceChildren();status.textContent='Posteingang wird geladen …';control.disabled=true;
    try{
      const response=await db.from('friedrich_inbox').select(fields)
        .eq('business_id',businessId).order('received_at',{ascending:false}).limit(40);
      if(run!==generation || !allowed() || section.hidden || !area.open) return;
      if(response.error || !Array.isArray(response.data)) throw new Error('inbox unavailable');
      for(const row of response.data){
        if(!Object.hasOwn(hub,row.kind)) continue;
        const text=[hub[row.kind],time(row.received_at)];
        if(row.kind==='order' && /^\d{1,12}$/.test(row.order_number??'')) text.push('Nr. '+row.order_number);
        if(['order','reservation'].includes(row.kind) && row.event_at) text.push(time(row.event_at));
        if(row.kind==='reservation' && Number.isSafeInteger(row.guest_count) && row.guest_count>0)
          text.push(row.guest_count+' Gäste');
        if(row.review_required) text.push('Bitte prüfen');
        list.append(el('li',text.join(' · ')));
      }
      status.textContent=list.childElementCount
        ? list.childElementCount+' Eingänge angezeigt.'
        : 'Keine Eingänge gespeichert. Das bestätigt noch keinen aktiven Mailabruf.';
    }catch{
      if(run===generation && allowed() && !section.hidden && area.open)
        status.textContent='Posteingang noch nicht verfügbar. Verwende weiterhin office@dasfriedrich.at.';
    }finally{
      if(run===generation) control.disabled=false;
    }
  }

  function sync(){
    if(!allowed()){
      ++generation;
      area.open=false;section.hidden=true;list.replaceChildren();status.textContent='';control.disabled=false;
      return;
    }
    section.hidden=false;
  }
  control.addEventListener('click',()=>void refresh());
  area.addEventListener('toggle',()=>{if(area.open)void refresh();else{++generation;list.replaceChildren();status.textContent='';control.disabled=false;}});
  sync();
  return {sync,refresh};
}
