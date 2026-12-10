export function category(row){
 if(!['order','reservation_request'].includes(row.kind))return 'review';
 if(row.woo_attention==='withdrawn'||row.woo_attention==='closed'||['collected','confirmed','declined'].includes(row.status))return 'done';
 if(row.woo_attention||!['open','taken','ready'].includes(row.status)||!row.event_at||!Number.isFinite(Date.parse(row.event_at))||(row.kind==='order'&&(!Array.isArray(row.details?.positions)||!row.details.positions.length||row.details.positions.some(p=>!p?.product||!Number.isSafeInteger(p.quantity)||p.quantity<1||p.note)))||(row.kind==='reservation_request'&&(!Number.isSafeInteger(row.details?.guests)||row.details.guests<1||!row.details?.name||row.details?.note)))return 'review';
 return row.kind==='order'?'orders':'tables';
}
export function mountCockpit(grid,review){
 const doc=grid.ownerDocument,nav=doc.createElement('nav'),heading=doc.createElement('h2'),back=doc.createElement('button'),empty=doc.createElement('p');
 nav.className='friedrich-cockpit-nav';back.type='button';back.textContent='Zur Übersicht';empty.textContent='Keine Vorgänge in diesem Bereich.';
 const groups=[['orders','Bestellungen','Produkte · Mengen · Abholzeiten'],['tables','Reservierungen','Gäste · Uhrzeiten'],['review','Zu prüfen','Sonderwünsche · Freigaben'],['done','Erledigt','Abgeschlossene Vorgänge']];
 let selected=null,held=0;
 nav.setAttribute('aria-label','Friedrich AI Bereiche');
 const buttons=groups.map(([key,title,description])=>{const b=doc.createElement('button'),name=doc.createElement('strong'),count=doc.createElement('span'),sub=doc.createElement('small');b.type='button';b.className='friedrich-cockpit-tile';name.textContent=title;count.className='friedrich-cockpit-count';sub.textContent=description;b.append(name,count,sub);b.onclick=()=>{selected=key;sync();heading.focus();};nav.append(b);return {key,title,b,count};});
 heading.tabIndex=-1;
 grid.before(nav,back,heading,empty);back.onclick=()=>{selected=null;sync();buttons[0].b.focus();};
 function sync(){const cards=Array.from(grid.children);for(const {key,count} of buttons)count.textContent=String(cards.filter(c=>c.dataset.category===key).length+(key==='review'?held:0));nav.hidden=selected!==null;back.hidden=heading.hidden=selected===null;heading.textContent=buttons.find(b=>b.key===selected)?.title??'';grid.hidden=selected===null;for(const c of cards)c.hidden=c.dataset.category!==selected;if(review)review.hidden=selected!=='review'||!held;empty.hidden=selected===null||cards.some(c=>!c.hidden)||(selected==='review'&&held>0);}
 sync();return {sync,setHeld(n){held=n;sync();},reset(){selected=null;held=0;sync();}};
}
