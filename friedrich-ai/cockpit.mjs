export function category(row){
 if(!['order','reservation_request'].includes(row.kind))return 'review';
 if(row.woo_attention==='withdrawn'||row.woo_attention==='closed'||['collected','confirmed','declined'].includes(row.status))return 'done';
 if(row.woo_attention||!['open','taken','ready'].includes(row.status)||!row.event_at||!Number.isFinite(Date.parse(row.event_at))||(row.kind==='order'&&(!Array.isArray(row.details?.positions)||!row.details.positions.length||row.details.positions.some(p=>!p?.product||!Number.isSafeInteger(p.quantity)||p.quantity<1||p.note)))||(row.kind==='reservation_request'&&(!Number.isSafeInteger(row.details?.guests)||row.details.guests<1||!row.details?.name||row.details?.note)))return 'review';
 return row.kind==='order'?'orders':'tables';
}
const viennaDay=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Vienna',year:'numeric',month:'2-digit',day:'2-digit'});
export const calendarDay=value=>Number.isFinite(Date.parse(value))?viennaDay.format(new Date(value)):'';
export function mountCockpit(grid,review,{pickupCalendar=false}={}){
 const doc=grid.ownerDocument,nav=doc.createElement('nav'),heading=doc.createElement('h2'),back=doc.createElement('button'),empty=doc.createElement('p');
 nav.className='friedrich-cockpit-nav';back.type='button';back.textContent='Zur Übersicht';empty.textContent='Keine Vorgänge in diesem Bereich.';
 const groups=[['orders','Bestellungen','Produkte · Mengen · Abholzeiten'],['tables','Reservierungen','Gäste · Uhrzeiten'],['review','Zu prüfen','Sonderwünsche · Freigaben'],['done','Erledigt','Abgeschlossene Vorgänge']];
 let selected=null,held=0;
 nav.setAttribute('aria-label','Friedrich AI Bereiche');
 const buttons=groups.map(([key,title,description])=>{const b=doc.createElement('button'),name=doc.createElement('strong'),count=doc.createElement('span'),sub=doc.createElement('small');b.type='button';b.className='friedrich-cockpit-tile';name.textContent=title;count.className='friedrich-cockpit-count';sub.textContent=description;b.append(name,count,sub);b.onclick=()=>{selected=key;sync();heading.focus();};nav.append(b);return {key,title,b,count};});
 const calendar=doc.createElement('button'),controls=doc.createElement('div'),date=doc.createElement('input'),label=doc.createElement('label'),today=doc.createElement('button'),prev=doc.createElement('button'),next=doc.createElement('button');
 calendar.type=today.type=prev.type=next.type='button';calendar.className='friedrich-pickup-button';calendar.textContent='Abholkalender';
 controls.className='friedrich-pickup-controls';date.type='date';date.value=calendarDay(new Date().toISOString());
 label.append('Abholdatum',date);prev.textContent='‹';next.textContent='›';today.textContent='Heute';
 prev.setAttribute('aria-label','Vorheriger Tag');next.setAttribute('aria-label','Nächster Tag');
 controls.append(prev,label,next,today);controls.hidden=true;
 function move(delta){const d=new Date((date.value||calendarDay(new Date().toISOString()))+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+delta);date.value=d.toISOString().slice(0,10);sync();}
 prev.onclick=()=>move(-1);next.onclick=()=>move(1);today.onclick=()=>{date.value=calendarDay(new Date().toISOString());sync();};date.onchange=sync;
 calendar.onclick=()=>{selected='calendar';sync();heading.focus();};
 heading.tabIndex=-1;
 grid.before(nav,back,heading,empty);
 if(pickupCalendar){nav.after(calendar);heading.after(controls);}
 back.onclick=()=>{const wasCalendar=selected==='calendar';selected=null;sync();(wasCalendar?calendar:buttons[0].b).focus();};
 function sync(){
   const cards=Array.from(grid.children),inCalendar=selected==='calendar';
   for(const {key,count} of buttons)count.textContent=String(cards.filter(c=>c.dataset.category===key).length+(key==='review'?held:0));
   nav.hidden=calendar.hidden=selected!==null;back.hidden=heading.hidden=selected===null;
   controls.hidden=!inCalendar;
   heading.textContent=inCalendar?'Abholkalender':buttons.find(b=>b.key===selected)?.title??'';
   grid.hidden=selected===null;
   for(const c of cards)c.hidden=inCalendar?(!c.dataset.pickupDay||c.dataset.pickupDay!==date.value):c.dataset.category!==selected;
   if(review)review.hidden=selected!=='review'||!held;
   empty.textContent=inCalendar?'Keine Abholungen an diesem Tag.':'Keine Vorgänge in diesem Bereich.';
   empty.hidden=selected===null||cards.some(c=>!c.hidden)||(selected==='review'&&held>0);
 }
 sync();return {sync,setHeld(n){held=n;sync();},reset(){selected=null;held=0;sync();}};
}
