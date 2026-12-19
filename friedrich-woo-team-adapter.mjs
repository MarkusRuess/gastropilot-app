// Inputs are authenticated WooCommerce order objects, never email content.
// Does not store records, change WooCommerce or send messages.
const review=reason=>({action:'review',reason});
const dateValid=s=>{
  if(typeof s!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(s))return false;
  const d=new Date(s+'T00:00:00Z');
  return Number.isFinite(+d)&&d.toISOString().slice(0,10)===s;
};
function clock(s){
  const m=/^(\d{1,2}):([0-5]\d)(?::00)?(?:\s*([ap]m))?$/i.exec(s);
  if(!m)return null;
  let h=Number(m[1]);
  if(m[3]){
    if(h<1||h>12)return null;
    h=h%12+(m[3].toLowerCase()==='pm'?12:0);
  }
  if(h>23)return null;
  return String(h).padStart(2,'0')+':'+m[2];
}
function slot(raw){
  if(typeof raw!=='string')return null;
  const pieces=raw.trim().split(/\s*[-–]\s*/);
  if(!pieces.length||pieces.length>2)return null;
  const start=clock(pieces[0]),end=pieces.length===2?clock(pieces[1]):null;
  if(!start||(pieces.length===2&&(!end||end<=start)))return null;
  return {start,end};
}
const plain=s=>typeof s==='string'&&s===s.trim()&&s.length>0&&s.length<=160&&!/[<>\x00-\x1f\x7f]/.test(s);
export function planAuthenticatedWooOrder(order){
  if(!Number.isSafeInteger(order?.id)||order.id<1)return review('Bestellung nicht eindeutig');
  const number=String(order.number??'');
  if(!/^\d{1,12}$/.test(number))return review('Bestellnummer fehlt');
  const key='order:'+number;
  if(['cancelled','refunded','failed','trash'].includes(order.status))return {action:'withdraw',key};
  if(!['processing','on-hold'].includes(order.status))return review('Bestellung nicht offen');
  const field=k=>(Array.isArray(order.meta_data)?order.meta_data:[]).filter(x=>x?.key===k).map(x=>x.value);
  const day=field('pickup_date'),time=field('pickup_time');
  if(day.length!==1||time.length!==1||!dateValid(day[0]))return review('Abholung nicht eindeutig');
  const hours=slot(time[0]);if(!hours)return review('Abholzeit nicht eindeutig');
  // The business confirms holiday availability separately. Don't turn checkout
  // suggestions into confirmed production instructions for these two days.
  if(['2026-12-24','2026-12-31'].includes(day[0])) return review('Feiertags-Abholung telefonisch abstimmen');
  if(!Array.isArray(order.line_items)||!order.line_items.length||order.line_items.length>100)return review('Bestellpositionen fehlen');
  const positions=[];
  for(const item of order.line_items){
    if(!plain(item?.name)||!Number.isSafeInteger(item.quantity)||item.quantity<1||item.quantity>1000)return review('Bestellposition unvollständig');
    // Keep exact catalogue label. A variation or option that the receiver does
    // not yet represent is kept in review instead of silently dropped.
    if(Number(item.variation_id??0)>0||item.meta_data?.length)return review('Variante oder Zusatzangabe prüfen');
    positions.push({product:item.name,quantity:item.quantity});
  }
  if(positions.reduce((n,x)=>n+x.product.length,0)>12500)return review('Bestellung für Teamansicht zu umfangreich');
  if(typeof order.customer_note==='string'&&order.customer_note.trim())return review('Bestellhinweis prüfen');
  return {action:'order',key,details:{orderNumber:number,positions},pickup:{day:day[0],...hours,timeZone:'Europe/Vienna'}};
}
