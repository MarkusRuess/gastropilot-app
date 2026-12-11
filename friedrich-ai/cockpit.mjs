export function category(row){
 if(!['order','reservation_request'].includes(row.kind))return 'review';
 if(row.woo_attention==='withdrawn'||row.woo_attention==='closed'||['collected','confirmed','declined'].includes(row.status))return 'done';
 if(row.woo_attention||!['open','taken','ready'].includes(row.status)||!row.event_at||!Number.isFinite(Date.parse(row.event_at))||(row.kind==='order'&&(!Array.isArray(row.details?.positions)||!row.details.positions.length||row.details.positions.some(p=>!p?.product||!Number.isSafeInteger(p.quantity)||p.quantity<1||p.note)))||(row.kind==='reservation_request'&&(!Number.isSafeInteger(row.details?.guests)||row.details.guests<1||!row.details?.name||row.details?.note)))return 'review';
 return row.kind==='order'?'orders':'tables';
}
const viennaDay=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Vienna',year:'numeric',month:'2-digit',day:'2-digit'});
export const calendarDay=value=>Number.isFinite(Date.parse(value))?viennaDay.format(new Date(value)):'';
// Keep tile controls in the grid and put their variable-height panels below it.
export function mountMenuPanel(host,{id,title,subtitle,panel,onOpen}){
 const nav=host.querySelector('.friedrich-cockpit-menu');
 const doc=host.ownerDocument,button=doc.createElement('button'),name=doc.createElement('strong'),sub=doc.createElement('small');
 button.type='button';button.className='friedrich-cockpit-tile friedrich-menu-panel-toggle';
 name.textContent=title;sub.textContent=subtitle;button.append(name,sub);
 panel.id=id;panel.setAttribute('aria-label',title);
 button.setAttribute('aria-controls',id);
 function setOpen(open){
   panel.hidden=!open;button.setAttribute('aria-expanded',String(open));
   if(open)onOpen?.();
 }
 setOpen(false);
 if(nav){
   nav.append(button);nav.nextElementSibling.append(panel);
   nav.addEventListener('friedrich-menu-open',ev=>{if(ev.detail!==id)setOpen(false);});
   button.onclick=()=>{
     const open=panel.hidden;
     if(open)nav.dispatchEvent(new CustomEvent('friedrich-menu-open',{detail:id}));
     setOpen(open);
   };
 }
 return {get open(){return !panel.hidden;},setSubtitle(value){sub.textContent=value;},setVisible(visible){button.hidden=!visible;if(!visible)setOpen(false);}};
}
export function mountCockpit(grid,review,{pickupCalendar=false,calendarFirst=false}={}){
 const doc=grid.ownerDocument,nav=doc.createElement('nav'),heading=doc.createElement('h2'),back=doc.createElement('button'),empty=doc.createElement('p');
 nav.className='friedrich-cockpit-nav';back.type='button';back.textContent='Zur Übersicht';empty.textContent='Keine Vorgänge in diesem Bereich.';
 const groups=[['orders','Bestellungen','Produkte · Mengen · Abholzeiten'],['tables','Reservierungen','Gäste · Uhrzeiten'],['review','Zu prüfen','Sonderwünsche · Freigaben'],['done','Erledigt','Abgeschlossene Vorgänge']];
 const initial=pickupCalendar&&calendarFirst?'calendar':null;
 const tasksTitle=doc.createElement('h2');tasksTitle.className='friedrich-menu-heading';tasksTitle.textContent='Aktuelle Aufgaben';
 let selected=initial,held=0;
 const chooseDate=()=>{if(initial){selected=initial;nav.dispatchEvent(new CustomEvent('friedrich-menu-open'));}sync();};
 nav.setAttribute('aria-label','Friedrich AI Bereiche');
 const buttons=groups.map(([key,title,description])=>{const b=doc.createElement('button'),name=doc.createElement('strong'),count=doc.createElement('span'),sub=doc.createElement('small');b.type='button';b.className='friedrich-cockpit-tile';name.textContent=title;count.className='friedrich-cockpit-count';sub.textContent=description;b.append(name,count,sub);b.onclick=()=>{selected=selected===key?initial:key;nav.dispatchEvent(new CustomEvent('friedrich-menu-open'));sync();if(selected)heading.focus({preventScroll:true});};nav.append(b);return {key,title,b,count};});
 const calendar=doc.createElement('button'),controls=doc.createElement('div'),date=doc.createElement('input'),label=doc.createElement('label'),today=doc.createElement('button'),prev=doc.createElement('button'),next=doc.createElement('button');
 calendar.type=today.type=prev.type=next.type='button';calendar.className='friedrich-pickup-button';calendar.textContent='Abholkalender';
 controls.className='friedrich-pickup-controls';date.type='date';date.value=calendarDay(new Date().toISOString());
 label.append('Abholdatum',date);prev.textContent='‹';next.textContent='›';today.textContent='Heute';
 prev.setAttribute('aria-label','Vorheriger Tag');next.setAttribute('aria-label','Nächster Tag');
 controls.append(prev,label,next,today);controls.hidden=true;
 function move(delta){const d=new Date((date.value||calendarDay(new Date().toISOString()))+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+delta);date.value=d.toISOString().slice(0,10);chooseDate();}
 prev.onclick=()=>move(-1);next.onclick=()=>move(1);today.onclick=()=>{date.value=calendarDay(new Date().toISOString());chooseDate();};date.onchange=chooseDate;
 calendar.onclick=()=>{selected='calendar';sync();heading.focus();};
 const month=doc.createElement('section'),monthHead=doc.createElement('div'),monthTitle=doc.createElement('h3'),monthDays=doc.createElement('div');
 const priorMonth=doc.createElement('button'),nextMonth=doc.createElement('button');
 const monthFormat=new Intl.DateTimeFormat('de-AT',{month:'long',year:'numeric',timeZone:'UTC'});
 const fullDate=new Intl.DateTimeFormat('de-AT',{dateStyle:'full',timeZone:'UTC'});
 month.className='friedrich-pickup-month';
 month.setAttribute('aria-label','Monatsübersicht');
 monthHead.className='friedrich-month-heading';monthDays.className='friedrich-month-days';
 monthTitle.setAttribute('aria-live','polite');
 priorMonth.type=nextMonth.type='button';
 priorMonth.textContent='‹';nextMonth.textContent='›';
 priorMonth.setAttribute('aria-label','Vorheriger Monat');nextMonth.setAttribute('aria-label','Nächster Monat');
 monthHead.append(priorMonth,monthTitle,nextMonth);month.append(monthHead,monthDays);
 function monthAt(delta=0){
   const first=new Date((date.value||calendarDay(new Date().toISOString())).slice(0,7)+'-01T12:00:00Z');
   first.setUTCMonth(first.getUTCMonth()+delta);
   return first;
 }
 function moveMonth(delta){const first=monthAt(delta);date.value=first.toISOString().slice(0,10);chooseDate();}
 priorMonth.onclick=()=>moveMonth(-1);nextMonth.onclick=()=>moveMonth(1);
 function drawMonth(cards){
   const first=monthAt(),days=new Date(Date.UTC(first.getUTCFullYear(),first.getUTCMonth()+1,0)).getUTCDate();
   const monthKey=first.toISOString().slice(0,7),activeDay=monthDays.contains(doc.activeElement)?doc.activeElement.dataset.day:null;
   const byDay=new Map(),dayToday=calendarDay(new Date().toISOString());
   for(const c of cards)if(c.dataset.pickupDay)byDay.set(c.dataset.pickupDay,(byDay.get(c.dataset.pickupDay)||0)+1);
   const title=monthFormat.format(first);if(monthTitle.textContent!==title)monthTitle.textContent=title;
   const nodes=[];
   for(const label of ['Mo','Di','Mi','Do','Fr','Sa','So']){
     const n=doc.createElement('span');n.className='friedrich-month-weekday';n.textContent=label;nodes.push(n);
   }
   for(let i=0;i<(first.getUTCDay()+6)%7;i++){
     const n=doc.createElement('span');n.setAttribute('aria-hidden','true');nodes.push(n);
   }
   for(let day=1;day<=days;day++){
     const key=monthKey+'-'+String(day).padStart(2,'0'),amount=byDay.get(key)||0;
     const b=doc.createElement('button'),number=doc.createElement('span'),count=doc.createElement('small');
     b.type='button';b.dataset.day=key;b.className='friedrich-month-day';
     b.setAttribute('aria-pressed',String(key===date.value));
     if(key===dayToday)b.setAttribute('aria-current','date');
     b.setAttribute('aria-label',fullDate.format(new Date(key+'T12:00:00Z'))+' · '+amount+' '+(amount===1?'Abholung':'Abholungen'));
     number.textContent=String(day);count.textContent=amount?String(amount):'';count.className='friedrich-month-count';
     if(amount)b.classList.add('has-pickups');b.append(number,count);
     b.onclick=()=>{date.value=key;chooseDate();};
     nodes.push(b);
   }
   monthDays.replaceChildren(...nodes);
   if(activeDay)for(const n of nodes)if(n.dataset?.day===activeDay){n.focus({preventScroll:true});break;}
 }
 const pickup=doc.createElement('section'),pickupTitle=doc.createElement('h2'),details=doc.createElement('div'),detailHome=doc.createElement('div');
 heading.tabIndex=-1;
 grid.before(nav,back,heading,empty);
 if(initial){
   nav.classList.add('friedrich-cockpit-menu');nav.before(tasksTitle);
   const panels=doc.createElement('div');panels.className='friedrich-menu-panels';nav.after(panels);
   nav.addEventListener('friedrich-menu-open',ev=>{if(ev.detail&&selected!==initial){selected=initial;sync();}});
   pickup.className='friedrich-pickup-open';pickup.setAttribute('aria-label','Abholkalender');
   pickupTitle.textContent='Abholkalender';
   pickup.append(pickupTitle,month,controls,details);
   heading.after(detailHome);
   nav.parentNode.prepend(pickup);
 }else if(pickupCalendar){nav.after(calendar);heading.after(month,controls);}
 back.onclick=()=>{const wasCalendar=selected==='calendar';selected=initial;sync();(wasCalendar?calendar:buttons[0].b).focus();};
 function sync(){
   const cards=Array.from(grid.children),inCalendar=selected==='calendar';
   for(const {key,count,b} of buttons){count.textContent=String(cards.filter(c=>c.dataset.category===key).length+(key==='review'?held:0));b.setAttribute('aria-pressed',String(selected===key));}
   nav.hidden=!initial&&selected!==null;tasksTitle.hidden=nav.hidden;
   calendar.hidden=selected!==null;
   back.hidden=heading.hidden=selected===null||Boolean(initial&&inCalendar);
   month.hidden=controls.hidden=!(initial||inCalendar);
   details.hidden=Boolean(initial&&!inCalendar);
   if(initial){
     const place=inCalendar?details:detailHome;
     if(grid.parentNode!==place)place.append(empty,grid);
   }
   if(initial||inCalendar)drawMonth(cards);
   heading.textContent=inCalendar?'Abholkalender':buttons.find(b=>b.key===selected)?.title??'';
   grid.hidden=selected===null;
   for(const c of cards)c.hidden=inCalendar?(!c.dataset.pickupDay||c.dataset.pickupDay!==date.value):c.dataset.category!==selected;
   if(review)review.hidden=selected!=='review'||!held;
   empty.textContent=inCalendar?'Keine Abholungen an diesem Tag.':'Keine Vorgänge in diesem Bereich.';
   empty.hidden=selected===null||cards.some(c=>!c.hidden)||(selected==='review'&&held>0);
 }
 sync();return {sync,setHeld(n){held=n;sync();},reset(){selected=initial;held=0;if(initial)date.value=calendarDay(new Date().toISOString());sync();}};
}
