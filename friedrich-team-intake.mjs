import {planFriedrichMail} from './friedrich-mail-routing.mjs';

const review = reason => ({type:'review',reason});
function plain(v,max=160) {
  return typeof v==='string' && v.length<=max && v===v.trim() &&
    v.length>0 && !/[<>\x00-\x1f\x7f]/.test(v) ? v : null;
}
function when(v) {
  if(typeof v!=='string' || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2})?(Z|[+-]\d{2}:\d{2})$/.test(v)) return null;
  const [day,hm]=v.split('T');
  const d=new Date(day+'T00:00:00Z');
  return Number.isFinite(d.getTime()) && d.toISOString().slice(0,10)===day &&
    Number(hm.slice(0,2))<24 && Number(hm.slice(3,5))<60 && Number.isFinite(Date.parse(v)) ? v : null;
}
function quantity(v,max=1000) {return Number.isSafeInteger(v) && v>0 && v<=max;}

export function previewFriedrichTeamMessage(message,{wooOrder,reservation,seen,
  seenTeamKeys=new Set()}={}) {
  const plan=planFriedrichMail(message,{seen});
  if(plan.type==='order_lookup') {
    // Only the authenticated Friedrich WooCommerce adapter may supply this
    // object. Do not populate it from the mail body or forwarded headers.
    if(!wooOrder || String(wooOrder.number)!==plan.orderNumber ||
      !Number.isSafeInteger(wooOrder.id) || wooOrder.id<=0 ||
      !['processing','on-hold'].includes(wooOrder.status)) return review('Shop-Bestellung nicht eindeutig offen');
    const pickupAt=when(wooOrder.pickupAt);
    const rows=wooOrder.line_items;
    if(!pickupAt || !Array.isArray(rows) || !rows.length || rows.length>100)
      return review('Abholung oder Bestellpositionen fehlen');
    const positions=[];
    for(const row of rows) {
      const product=plain(row?.name);
      const variant=row?.variant==null ? null : plain(row.variant);
      const note=row?.productionNote==null ? null : plain(row.productionNote,300);
      if(!product || !quantity(row?.quantity) ||
        (row.variant!=null&&!variant) || (row.productionNote!=null&&!note))
        return review('Bestellposition unvollständig');
      positions.push({product,quantity:row.quantity,...(variant?{variant}:{}),...(note?{note}:{})});
    }
    const key='woo:'+wooOrder.id;
    if(seenTeamKeys.has(key)) return {type:'duplicate'};
    return {type:'team',card:{kind:'order',key,orderNumber:plan.orderNumber,pickupAt,positions,status:'open'}};
  }
  if(plan.type==='reservation_review') {
    // Adapter must verify reservation provenance independently of user content,
    // or an operator must approve these two fields. Never treat mail as confirmed.
    const arrivalAt=when(reservation?.arrivalAt);
    if(reservation?.verified!==true || !arrivalAt || !quantity(reservation?.guests,150))
      return review('Reservierung manuell prüfen');
    const key='reservation:'+plan.key;
    if(seenTeamKeys.has(key)) return {type:'duplicate'};
    return {type:'team',card:{kind:'reservation_request',key,arrivalAt,guests:reservation.guests,status:'open'}};
  }
  if(plan.type==='duplicate' || plan.type==='ignored') return {type:plan.type};
  return review('Nur für Friedrich-Verwaltung');
}
