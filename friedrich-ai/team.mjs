import {mountTeamPrep} from './prep-overview.mjs?v=20261211-steady-menu';
import {mountTeamDayOverview,todayVienna} from './day-overview.mjs?v=20261211-steady-menu';
import {calendarDay,category,mountCockpit} from './cockpit.mjs?v=20261211-steady-menu';
const API='https://sjnwfwcpgwsavygewwzb.supabase.co/rest/v1/rpc/';
const KEY='sb_publishable__tucXG-IQGUhibMqMSUzCw_5RnH_sbQ';
const STORE='das-friedrich-ai:team-device:v1';
const isToken=v=>typeof v==='string' && /^[a-f0-9]{64}$/.test(v);
const id=n=>document.getElementById(n);
const status=id('teamStatus'), cards=id('teamCards'), board=id('teamBoard');
const cockpit=mountCockpit(cards,null,{pickupCalendar:true,calendarFirst:true});
const daily=mountTeamDayOverview(board);
const prep=mountTeamPrep(board);
let goal=null, goalDay=null, nextGoalCheck=0, rowsForDay=[];
let sales=null,salesDay=null,nextSalesCheck=0,salesGeneration=0;
function resetSales(){sales=null;salesDay=null;nextSalesCheck=0;salesGeneration++;}
const updateDaily=()=>daily.update(rowsForDay,goal,new Date(),sales);
const activate=id('activateDevice'), refresh=id('refreshTeam'), form=id('groupJoin'), join=id('joinTeam');
const fragment=new URLSearchParams(location.hash.slice(1));
let invite=fragment.get('einladung'), token=localStorage.getItem(STORE), busy=false;
if(location.hash) history.replaceState(null,'',location.pathname);
if(!isToken(token)) token=null;
const buttons={taken:'Übernommen',ready:'Vorbereitet',collected:'Abgeholt',confirmed:'Intern bestätigt',declined:'Intern abgelehnt'};
const labels={open:'Offen',taken:'Übernommen',ready:'Vorbereitet',collected:'Abgeholt',confirmed:'Intern bestätigt',declined:'Intern abgelehnt'};
const euros=new Intl.NumberFormat('de-AT',{style:'currency',currency:'EUR'});
const time=new Intl.DateTimeFormat('de-AT',{dateStyle:'short',timeStyle:'short',timeZone:'Europe/Vienna'});
const actionFor=row=>row.woo_attention?[]:row.status==='open'?['taken']:
  row.kind==='order'?(row.status==='taken'?['ready']:row.status==='ready'?['collected']:[]):
  row.status==='taken'?['confirmed','declined']:[];
const wooStatus={review:'Shop-Änderung · bitte prüfen, nicht vorbereiten',withdrawn:'Im Shop storniert · nicht vorbereiten',closed:'Im Shop abgeschlossen'};
const elem=(n,t)=>Object.assign(document.createElement(n),{textContent:t??''});

async function request(name,body){
  const res=await fetch(API+name,{method:'POST',credentials:'omit',cache:'no-store',
    referrerPolicy:'no-referrer',headers:{apikey:KEY,'Content-Type':'application/json'},body:JSON.stringify(body)});
  if(!res.ok){
    const error=new Error('request_failed');
    error.auth=res.status===401||res.status===403;throw error;
  }
  return res.json();
}
function render(rows){
  cards.replaceChildren();
  for(const row of rows){
    if(!['order','reservation_request'].includes(row.kind))continue;
    const card=elem('li'), order=row.kind==='order', when=new Date(row.event_at);
    card.dataset.category=category(row);
    if(order&&!row.woo_attention&&(card.dataset.category==='orders'||row.status==='collected'))card.dataset.pickupDay=calendarDay(row.event_at);
    const number=typeof row.details?.orderNumber==='string' && /^\d{1,12}$/.test(row.details.orderNumber)?' #'+row.details.orderNumber:'';
    card.append(elem('h2',order?'Bestellung'+number:'Tischreservierung'),
      elem('p',(Number.isFinite(when.getTime())?(order?'Abholung: ':'')+time.format(when)+' · ':'')+(wooStatus[row.woo_attention]??labels[row.status]??'Bitte prüfen')));
    if(order&&typeof row.woo_pickup_until==='string')card.append(elem('p','Abholfenster bis '+row.woo_pickup_until.slice(0,5)+' Uhr'));
    const contact=order&&row.contact;
    if(contact&&typeof contact.name==='string'&&contact.name)card.append(elem('p','Name: '+contact.name));
    if(contact&&typeof contact.phone==='string'&&/^[+0-9(). /-]+$/.test(contact.phone)){
      const dial=contact.phone.replace(/[^+\d]/g,'');
      if(/^\+?\d{5,20}$/.test(dial)){
        const phone=elem('a',contact.phone);phone.href='tel:'+dial;
        const line=elem('p','Telefon: ');line.append(phone);card.append(line);
      }
    }
    if(order && Array.isArray(row.details?.positions)){
      const items=elem('ul');
      for(const [index,p] of row.details.positions.entries()){
        if(!p||typeof p.product!=='string'||!Number.isSafeInteger(p.quantity)||p.quantity<=0)continue;
        const line=row.shop?.items?.[index], li=elem('li');
        if(typeof line?.image==='string'&&/^https:\/\/(www\.)?dasfriedrich\.at\/wp-content\/uploads\/[^?#\s]+$/.test(line.image)){
          const img=elem('img');img.src=line.image;img.alt='';img.width=40;img.height=40;img.loading='lazy';img.className='friedrich-shop-thumb';li.append(img);
        }
        li.append(elem('span',p.quantity+' × '+p.product+(p.variant?' · '+p.variant:'')+(p.note?' · '+p.note:'')+
          (line?.sku?' · '+line.sku:'')+(Number.isSafeInteger(line?.price)?' · '+euros.format(line.price/100):'')));
        items.append(li);
      }
      card.append(items);
      if(row.shop&&Number.isSafeInteger(row.shop.total)&&row.shop.currency==='EUR'){
        card.append(elem('p','Gesamt: '+euros.format(row.shop.total/100)),elem('p',row.shop.atPickup?'Zahlung bei Abholung · bar oder Karte':'Zahlung im Shop prüfen'));
        if(typeof row.shop.address==='string'&&row.shop.address)card.append(elem('p','Rechnungsadresse: '+row.shop.address));
      }
    }
    if(!order&&Number.isSafeInteger(row.details?.guests))card.append(elem('p',(row.details.name?row.details.name+' · ':'')+row.details.guests+' Gäste'));
    for(const action of actionFor(row)){
      const button=elem('button',buttons[action]);button.type='button';
      button.onclick=()=>void run(async()=>{
        await request('friedrich_team_change',{p_token:token,p_id:row.id,p_version:row.version,p_status:action});
        await load();
      });card.append(button);
    }
    cards.append(card);
  }
  cockpit.sync();
}
async function load(){
  const loadToken=token;
  const rows=await request('friedrich_team_feed',{p_token:loadToken});
  if(token!==loadToken)return;
  if(!Array.isArray(rows))throw new Error('inaccessible');
  if(!document.hidden)void request('friedrich_team_presence',{p_token:token,p_active:true}).catch(()=>{});
  board.hidden=false;render(rows);
  rowsForDay=rows.filter(row=>!row.woo_attention);
  const day=todayVienna(), activeToken=token, now=Date.now();
  prep.update({id:activeToken,active:()=>token===activeToken&&!board.hidden,read:()=>request('friedrich_team_prep_overview',{p_token:activeToken})});
  if(salesDay!==day){resetSales();salesDay=day;}
  updateDaily();
  if(now>=nextSalesCheck){
    nextSalesCheck=now+300000;
    const generation=++salesGeneration;
    const receive=data=>{
      if(generation===salesGeneration && token===activeToken && !board.hidden && day===todayVienna()){sales=data;updateDaily();}
    };
    void request('friedrich_team_sales_overview',{p_token:activeToken}).then(receive).catch(()=>receive(null));
  }
  if(goalDay!==day || now>=nextGoalCheck){
    if(goalDay!==day){goal=null;goalDay=day;}
    nextGoalCheck=now+300000;
    void request('friedrich_team_goal_progress',{p_token:activeToken}).then(data=>{
      if(token===activeToken && !board.hidden && day===todayVienna()){goal=data;updateDaily();}
    }).catch(()=>{});
  }
  status.textContent=rows.length?'Übersicht aktuell · Änderungen bleiben intern.':'Keine Einträge vorhanden. Das ist keine Bestätigung, dass der Mailabruf läuft.';
}
async function run(fn){
  if(busy)return;
  busy=true;refresh.disabled=true;activate.disabled=true;join.disabled=true;
  try{await fn();}catch(e){
    if(e.auth){localStorage.removeItem(STORE);token=null;board.hidden=true;cards.replaceChildren();cockpit.reset();daily.clear();prep.clear();goal=null;goalDay=null;nextGoalCheck=0;resetSales();
      form.hidden=false;status.textContent='Anmeldung abgelehnt. Bitte Team-Passwort prüfen oder bei Markus nachfragen.';}
    else status.textContent='Verbindung oder Änderung fehlgeschlagen. Bitte aktualisieren.';
  }finally{busy=false;refresh.disabled=false;activate.disabled=false;join.disabled=false;}
}
activate.onclick=()=>void run(async()=>{
  const data=await request('friedrich_team_activate',{p_invite:invite});
  if(!isToken(data?.device_token)) throw new Error('invalid');
  token=data.device_token;localStorage.setItem(STORE,token);
  invite=null;activate.hidden=true;
  await load();
});
form.onsubmit=event=>{
  event.preventDefault();
  void run(async()=>{
    const pass=id('joinPassword');
    try{
      const data=await request('friedrich_team_group_join',{
        p_name:id('joinName').value.trim(),p_username:id('joinUsername').value.trim(),
        p_password:pass.value.trim()
      });
      if(!isToken(data?.device_token)) throw new Error('invalid');
      token=data.device_token;localStorage.setItem(STORE,token);
      form.hidden=true;form.reset();await load();
    }finally{pass.value='';}
  });
};
id('leaveTeam').onclick=async()=>{
  const leaving=token;token=null;board.hidden=true;cards.replaceChildren();cockpit.reset();daily.clear();prep.clear();resetSales();
  localStorage.removeItem(STORE);
  if(leaving)await Promise.race([request('friedrich_team_presence',{p_token:leaving,p_active:false}).catch(()=>{}),new Promise(resolve=>setTimeout(resolve,750))]);
  location.reload();
};
refresh.onclick=()=>void run(load);
if(isToken(invite)){activate.hidden=false;status.textContent='Persönliche Einladung zum Friedrich-Team. Bitte verwende dein eigenes Handy.';}
else if(token) void run(load);
else {form.hidden=false;status.textContent='Melde dein Handy einmal mit deinem Namen und dem Team-Passwort an.';}
setInterval(()=>{if(token&&!document.hidden)void run(load);},60000);

document.addEventListener('visibilitychange',()=>{if(token&&!document.hidden)void run(load);});
