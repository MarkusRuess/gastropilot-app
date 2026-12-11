import {mountTeamPrep} from './friedrich-ai/prep-overview.mjs?v=20261211-steady-menu';
import {mountTeamDayOverview,todayVienna} from './friedrich-ai/day-overview.mjs?v=20261211-steady-menu';
import {calendarDay,category,mountCockpit} from './friedrich-ai/cockpit.mjs?v=20261211-steady-menu';
const time=new Intl.DateTimeFormat('de-AT',{dateStyle:'short',timeStyle:'short',timeZone:'Europe/Vienna'});
const labels={open:'Offen',taken:'Übernommen',ready:'Vorbereitet',collected:'Abgeholt',confirmed:'Intern bestätigt',declined:'Intern abgelehnt'};
const actions=row=>row.woo_attention?[]:row.status==='open'?['taken']:
  row.kind==='order'?(row.status==='taken'?['ready']:row.status==='ready'?['collected']:[]):
  row.status==='taken'?['confirmed','declined']:[];
const wooStatus={review:'Shop-Änderung · bitte prüfen, nicht vorbereiten',withdrawn:'Im Shop storniert · nicht vorbereiten',closed:'Im Shop abgeschlossen'};
export function mountFriedrichTeamPilot({db,host,allowed,calendarFirst=false}){
  const doc=host.ownerDocument;
  const make=(tag,label)=>Object.assign(doc.createElement(tag),label?{textContent:label}:{});
  const section=make('section');section.className='card friedrich-team-pilot';
  const refresh=make('button','Team-Übersicht aktualisieren');refresh.type='button';
  const status=make('p');status.setAttribute('role','status');
  const grid=make('ul');grid.className='friedrich-pilot-tasks';
  const review=make('section');review.hidden=true;
  const reviewRows=make('ul');review.append(make('h3','Shop-Bestellungen zur Prüfung'),reviewRows);
  if(calendarFirst){
    const tools=make('div');tools.className='friedrich-menu-tools';
    refresh.className='friedrich-refresh-secondary';
    tools.append(status,refresh);
    section.append(tools,review,grid);
  }else section.append(make('p','Bestellungen und Reservierungen · Änderungen gelten nur intern.'),refresh,status,review,grid);
  host.append(section);
  const cockpit=mountCockpit(grid,review,{pickupCalendar:true,calendarFirst});
  const daily=mountTeamDayOverview(section,{showSales:calendarFirst});
  const prep=calendarFirst?mountTeamPrep(section,{owner:true}):null;
  let goal=null, goalDay=null, nextGoalCheck=0, rowsForDay=[];
  let sales=null,salesDay=null,nextSalesCheck=0,salesGeneration=0;
  function resetSales(){sales=null;salesDay=null;nextSalesCheck=0;salesGeneration++;}
  const updateDaily=()=>daily.update(rowsForDay,goal,new Date(),sales);
  let open=false,generation=0,busy=false;
  const active=n=>open&&allowed()&&n===generation;
  function enable(disabled){
    refresh.disabled=disabled;
    for(const option of grid.querySelectorAll('button'))option.disabled=disabled;
  }
  function draw(rows,n,contacts){
    grid.replaceChildren();
    for(const task of [...rows].sort((a,b)=>(Date.parse(a.event_at)||0)-(Date.parse(b.event_at)||0))){
      if(!['order','reservation_request'].includes(task.kind)||typeof task.id!=='string'||!Number.isSafeInteger(task.version))continue;
      const card=make('li'), order=task.kind==='order', when=new Date(task.event_at??'');
      card.dataset.category=category(task);
      if(order&&!task.woo_attention&&(card.dataset.category==='orders'||task.status==='collected'))card.dataset.pickupDay=calendarDay(task.event_at);
      const number=typeof task.details?.orderNumber==='string' && /^\d{1,12}$/.test(task.details.orderNumber)?' #'+task.details.orderNumber:'';
      card.append(make('h3',order?'Bestellung'+number:'Tischreservierung'),
        make('p',(Number.isFinite(when.getTime())?(order?'Abholung: ':'')+time.format(when)+' · ':'')+(wooStatus[task.woo_attention]??labels[task.status]??'Bitte prüfen')));
      if(order&&typeof task.woo_pickup_until==='string')card.append(make('p','Abholfenster bis '+task.woo_pickup_until.slice(0,5)+' Uhr'));
      const contact=order&&contacts[task.id];
      if(contact&&typeof contact.name==='string'&&contact.name)card.append(make('p','Name: '+contact.name));
      if(contact&&typeof contact.phone==='string'&&/^[+0-9(). /-]+$/.test(contact.phone)){
        const dial=contact.phone.replace(/[^+\d]/g,'');
        if(/^\+?\d{5,20}$/.test(dial)){
          const phone=make('a',contact.phone);phone.href='tel:'+dial;
          const line=make('p','Telefon: ');line.append(phone);card.append(line);
        }
      }
      if(order&&Array.isArray(task.details?.positions)){
        const list=make('ul');
        for(const item of task.details.positions){
          if(!item||typeof item.product!=='string'||!Number.isSafeInteger(item.quantity)||item.quantity<1)continue;
          list.append(make('li',item.quantity+' × '+item.product+(item.variant?' · '+item.variant:'')+(item.note?' · '+item.note:'')));
        }
        card.append(list);
      }
      if(!order&&Number.isSafeInteger(task.details?.guests))card.append(make('p',(task.details.name?task.details.name+' · ':'')+task.details.guests+' Gäste'));
      for(const action of actions(task)){
        const button=make('button',labels[action]);button.type='button';
        button.onclick=()=>void run(n,async()=>{
          const {data,error}=await db.rpc('friedrich_team_pilot_change',{p_id:task.id,p_version:task.version,p_status:action});
          if(!active(n))return;
          if(error||data!==task.version+1)throw Error('Status nicht bestätigt. Bitte aktualisieren.');
          await load(n,'Status gespeichert. ');
        });
        card.append(button);
      }
      grid.append(card);
    }
    cockpit.sync();
  }
  async function load(n,message=''){
    const {data,error}=await db.rpc('friedrich_team_pilot_feed');
    if(!active(n))return;
    if(error||!Array.isArray(data)){
      grid.replaceChildren();reviewRows.replaceChildren();cockpit.setHeld(0);daily.clear();prep?.clear();resetSales();
      throw Error(message+'Die Team-Übersicht ist gerade nicht verfügbar.');
    }
    const ids=data.filter(row=>row.kind==='order'&&typeof row.id==='string'&&/^[0-9a-f-]{36}$/i.test(row.id)).map(row=>row.id).slice(0,100);
    let contacts={};
    if(ids.length){
      try{
        const result=await db.rpc('friedrich_team_pilot_contacts',{p_ids:ids});
        if(!result.error&&result.data&&typeof result.data==='object'&&!Array.isArray(result.data))contacts=result.data;
      }catch{}
    }
    if(!active(n))return;
    draw(data,n,contacts);
    rowsForDay=data.filter(row=>!row.woo_attention);
    const day=todayVienna(), now=Date.now();
    if(salesDay!==day){resetSales();salesDay=day;}
    updateDaily();
    if(prep){
      const rpc=async(name,args)=>{const {data,error}=await db.rpc(name,args);if(error)throw error;return data;};
      prep.update({id:n,active:()=>active(n),read:()=>rpc('friedrich_team_prep_overview'),save:(day,values)=>rpc('friedrich_team_prep_save',{p_day:day,p_values:values})});
    }
    if(calendarFirst&&now>=nextSalesCheck){
      nextSalesCheck=now+300000;
      const salesRequest=++salesGeneration;
      const receive=summary=>{
        if(active(n)&&salesRequest===salesGeneration&&day===todayVienna()){sales=summary;updateDaily();}
      };
      void Promise.resolve(db.rpc('friedrich_team_sales_overview')).then(({data,error})=>receive(error?null:data)).catch(()=>receive(null));
    }
    if(goalDay!==day || now>=nextGoalCheck){
      if(goalDay!==day){goal=null;goalDay=day;}
      nextGoalCheck=now+300000;
      void Promise.resolve(db.rpc('friedrich_team_goal_progress')).then(({data,error})=>{
        if(!error&&active(n)&&day===todayVienna()){goal=data;updateDaily();}
      }).catch(()=>{});
    }
    const held=await db.rpc('friedrich_team_woo_review');
    if(!active(n))return;
    if(!held.error&&Array.isArray(held.data)){
      reviewRows.replaceChildren(...held.data.filter(x=>typeof x.reason==='string'&&/^\d{1,16}$/.test(x.order_number??'')).map(x=>make('li','Bestellung #'+x.order_number+' · '+x.reason)));
      cockpit.setHeld(reviewRows.childElementCount);
    }else{reviewRows.replaceChildren();cockpit.setHeld(0);}
    status.textContent=message+(grid.childElementCount?(calendarFirst?'Übersicht aktuell · Änderungen bleiben intern.':'Aktuelle Aufgaben'): 'Noch keine Bestellungen oder Reservierungen in Friedrich AI.');
  }
  async function run(n,fn){
    if(!active(n)||busy)return;
    busy=true;enable(true);
    try{await fn();}catch(err){if(active(n))status.textContent=err.message||'Verbindung fehlgeschlagen.';}
    finally{if(active(n)){busy=false;enable(false);}}
  }
  function setOpen(next){
    const show=next&&allowed();
    if(open===show&&section.hidden===!show)return;
    open=show;++generation;busy=false;
    section.hidden=!show;grid.replaceChildren();reviewRows.replaceChildren();cockpit.reset();daily.clear();prep?.clear();goal=null;goalDay=null;nextGoalCheck=0;rowsForDay=[];resetSales();enable(false);
    status.textContent=show?'Wird geladen …':'';
    const n=generation;
    if(open)void run(n,()=>load(n));
  }
  function sync(){
    if(!allowed())setOpen(false);
  }
  section.hidden=true;
  refresh.onclick=()=>{const n=generation;void run(n,()=>load(n));};
  doc.defaultView?.addEventListener('gp:friedrich-ai-area',({detail})=>setOpen(detail===true));
  const refreshVisible=()=>{const n=generation;if(active(n)&&!doc.hidden)void run(n,()=>load(n));};
  doc.addEventListener('visibilitychange',refreshVisible);
  doc.defaultView?.setInterval(refreshVisible,60000);
  return {sync};
}
