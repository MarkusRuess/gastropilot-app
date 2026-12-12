// Pure review model. A recognizer can offer values, but cannot confirm them.
export function paperOrderPickup(date,time){
  if(typeof date!=='string'||typeof time!=='string')return null;
  const m=/^(\d{4})-(\d{2})-(\d{2})$/.exec(date);
  if(!m||!/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(time))return null;
  if(!Number.isFinite(Date.parse(date))||new Date(date).toISOString().slice(0,10)!==date)return null;
  return date+'T'+time;
}
const scalar=(value,max)=>typeof value==='string'&&value.trim().length<=max
  && !/[<>\u0000-\u001f\u007f]/.test(value)?value.trim():'';
export function reviewPaperOrder(candidate,{confirmed=false}={}){
  const issues=[], positions=[], seen=new Set();
  const data=candidate&&typeof candidate==='object'?candidate:{};
  const pickup=paperOrderPickup(data.date,data.time);
  if(!pickup)issues.push('Abholdatum oder Uhrzeit');
  const name=scalar(data.name,100);
  if(name.length<2)issues.push('Kundenname');
  const raw=scalar(data.phone,32),phone=raw.replace(/[^+0-9]/g,'');
  if(!/^[+0-9(). /-]+$/.test(raw)||!/^\+?\d{5,20}$/.test(phone)||data.phoneSource!=='customer')
    issues.push('Kundentelefon');
  const rows=Array.isArray(data.positions)?data.positions:[];
  if(!rows.length||rows.length>30)issues.push('Artikel');
  for(const row of rows.slice(0,30)){
    const product=scalar(row?.product,120);
    const quantity=row?.quantity;
    if(product.length<2||!Number.isInteger(quantity)||quantity<1||quantity>999||row?.needsReview===true||seen.has(product.toLowerCase())){
      issues.push(product?'Menge oder Zuordnung: '+product:'Artikel oder Menge');
      continue;
    }
    seen.add(product.toLowerCase());
    positions.push({product,quantity});
  }
  if(data.completePhoto!==true)issues.push('Ganzer Bestellschein einschließlich unterem Rand');
  return {
    issues,
    positions,
    payload:(!issues.length&&confirmed===true)
      ?{p_pickup:pickup,p_name:name,p_phone:phone,p_positions:positions}:null,
  };
}
