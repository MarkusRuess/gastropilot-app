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
// Germanized 4.2.1 copies these fixed product properties onto each line in
// WC_GZD_Order_Helper::refresh_item_data; they aren't customer selections.
// WooCommerce's reduced stock is bookkeeping, never the requested quantity.
const catalogueDecimalKeys=new Set([
  '_unit_base','_unit_product','_unit_price_raw','_unit_price_subtotal_raw',
  '_unit_price_net_raw','_unit_price_subtotal_net_raw','_guarantee_length'
]);
const catalogueTextKeys=new Set([
  '_unit','_delivery_time','_garan_label_manufacturer_name','_garan_label_model_id'
]);
const emptyOrZeroKeys=new Set([
  '_min_age','_deposit_amount','_deposit_net_amount','_deposit_amount_per_unit',
  '_deposit_net_amount_per_unit','_deposit_packaging_amount','_deposit_packaging_net_amount'
]);
const finiteDecimal=v=>(typeof v==='string'||typeof v==='number')&&
  /^(?:[0-9]{1,9})(?:\.[0-9]{1,12})?$/.test(String(v));
const empty=v=>v===''||v===null;
function hasOnlyBookkeeping(item){
  if(item.meta_data==null)return true;
  if(!Array.isArray(item.meta_data)||item.meta_data.length>40)return false;
  const seen=new Set();
  for(const entry of item.meta_data){
    if(!entry||typeof entry.key!=='string'||!Object.hasOwn(entry,'value')||seen.has(entry.key))
      return false;
    const {key,value}=entry;seen.add(key);
    if(catalogueDecimalKeys.has(key)&&(empty(value)||finiteDecimal(value)))continue;
    if(catalogueTextKeys.has(key)&&(empty(value)||(typeof value==='string'&&value.length<=2048)))continue;
    if(emptyOrZeroKeys.has(key)&&(empty(value)||(finiteDecimal(value)&&Number(value)===0)))continue;
    if(['_deposit_quantity','_deposit_packaging_number_contents'].includes(key)&&
       (empty(value)||(finiteDecimal(value)&&Number(value)<=1)))continue;
    if(['_item_desc','_defect_description','_deposit_type','_deposit_tax_status','_deposit_packaging_type'].includes(key)&&empty(value))continue;
    if(key==='_reduced_stock'&&finiteDecimal(value)&&Number.isSafeInteger(Number(value))&&Number(value)===item.quantity)continue;
    // Unknown private as well as visible metadata may carry production choices.
    return false;
  }
  return true;
}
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
    if(![0,'0',null,undefined].includes(item.variation_id)||!hasOnlyBookkeeping(item))return review('Variante oder Zusatzangabe prüfen');
    positions.push({product:item.name,quantity:item.quantity});
  }
  if(positions.reduce((n,x)=>n+x.product.length,0)>12500)return review('Bestellung für Teamansicht zu umfangreich');
  if(typeof order.customer_note==='string'&&order.customer_note.trim())return review('Bestellhinweis prüfen');
  return {action:'order',key,details:{orderNumber:number,positions},pickup:{day:day[0],...hours,timeZone:'Europe/Vienna'}};
}
