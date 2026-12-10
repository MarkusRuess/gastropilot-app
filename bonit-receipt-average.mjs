const number=value=>(typeof value==='number'||(typeof value==='string'&&value.trim()!==''))?Number(value):NaN;

// Use the same BONit daily closing for both the amount and its receipt count.
// External invoices and archive summaries are not part of this denominator.
export function bonitReceiptAverage(closings,month){
  if(!Array.isArray(closings)||!/^\d{4}-\d{2}$/.test(month??''))return null;
  const byDay=new Map();
  for(const row of closings){
    const day=row?.closing_date;
    if(typeof day!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(day)||!day.startsWith(month+'-'))continue;
    byDay.set(day,byDay.has(day)?null:row);
  }
  let cents=0,count=0,days=0;
  for(const row of byDay.values()){
    const raw=number(row?.gross_amount), receipts=number(row?.receipt_count), gross=Math.round(raw*100);
    if(!Number.isSafeInteger(gross)||gross<0||!Number.isSafeInteger(receipts)||receipts<1)continue;
    if(!Number.isSafeInteger(cents+gross)||!Number.isSafeInteger(count+receipts))return null;
    cents+=gross;count+=receipts;days++;
  }
  return count?{value:Math.round(cents/count)/100,count,days}:null;
}
