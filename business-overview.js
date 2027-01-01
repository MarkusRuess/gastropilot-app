/* Startübersicht: ausschließlich Daten aus den freigegebenen Betrieben lesen. */
const number=value=>value===null||value===undefined||value===''?null:Number.isFinite(Number(value))?Number(value):null;
const total=(rows,key)=>rows.length&&rows.every(row=>number(row[key])!==null)?rows.reduce((sum,row)=>sum+number(row[key]),0):null;
const euro=value=>value===null?'–':new Intl.NumberFormat('de-AT',{style:'currency',currency:'EUR'}).format(value);
const percent=value=>value===null?'–':new Intl.NumberFormat('de-AT',{maximumFractionDigits:1,minimumFractionDigits:1}).format(value)+' %';
export const motivationForProgress=p=>p===null?'':p>=100?'Monatsziel erreicht – starkes Team!':p>=90?'Endspurt – wir schaffen das!':p>=75?'Das Ziel rückt näher!':p>=50?'Jeder Bon zählt!':'Gemeinsam Gas geben!';
const TICKET_TARGETS={friedrich:22,judith:100};
function setProgress(track,progress){
 if(!track)return;
 const capped=Math.max(0,Math.min(100,progress??0));
 track.querySelector('.homeProgressFill').style.width=capped+'%';
 track.dataset.level=progress===null?'unknown':progress>=100?'complete':progress>=70?'high':progress>=50?'mid':'low';
 track.setAttribute('aria-valuetext',progress===null?'Umsatzdaten fehlen':percent(progress)+' erreicht');
 if(progress===null)track.removeAttribute('aria-valuenow');
 else track.setAttribute('aria-valuenow',String(Math.round(capped)));
}
// Vorläufige Referenz aus der Judith-Gesamtanalyse Jan–Jul 2026; bisher nicht erneut anhand der BWA geprüft.
export const JUDITH_PERSONNEL_REFERENCE={ratio:100*149196/298214,period:'Jan–Jul 2026'};
// Vorläufige Monatsziele brutto; bewusst getrennt von echten Ist-Zahlen.
// Judith: Personal 19.958,75 netto + Miete 4.130,11 netto + sonstige Fixkosten 3.000 netto,
// 26 % Wareneinsatz, 10 % USt angenommen. Friedrich: Personal 18.000 netto,
// Fixkosten rund 5.000 netto, 26 % Wareneinsatz und pauschal 15 % Misch-USt.
export function monthlyRevenueTarget(month, isJudith, baseTarget) {
 if (!isJudith && month === '2026-12') return 65000;
 return baseTarget ?? (isJudith ? 60000 : 55000);
}

// Bestehende Friedrich-Modellwerte (11/2026). Höhere Umsatzstufen extrapolieren
// ausschließlich die bisherige Plansteigung; keine Ist-Kosten und keine Buchung.
export function friedrichPlanSteps(gross){
 const base=[[35000,-1446,'Verlust','🔴'],[40000,1736,'Knapp','🟡'],[45000,4918,'Gut','🟢'],[50000,8100,'Sehr gut','🟢'],[55000,11282,'Stark','🟢']];
 const valid=typeof gross==='number'&&Number.isFinite(gross)&&gross>=0?gross:0;
 const step=5000, cap=Math.max(70000,(Math.floor(valid/step)+1)*step);
 const thresholds=[60000,65000,70000];
 // Keep the overview compact even for exceptional turnover, while retaining the
 // reached step and the next step. For ordinary turnover, show every €5k step.
 for(let sales=75000;sales<=Math.min(cap,90000);sales+=step)thresholds.push(sales);
 if(cap>90000){const prior=cap-step;if(prior>90000)thresholds.push(prior);thresholds.push(cap);}
 return base.concat(thresholds.map(sales=>[sales,11282+Math.round((sales-55000)/step*3182),'Plan-Hochrechnung','🟢']));
}

export const SALES_TARGETS={
 judith:{breakEven:60000,profit5000:60000,note:'Plan: September-Personal 19.958,75 €, Miete 4.130,11 €, sonstige Fixkosten 3.000 €, Wareneinsatz 26 %, angenommene USt 10 %.'},
 friedrich:{breakEven:50000,profit5000:50000,note:'Plan: Personal 18.000 €, Fixkosten rund 5.000 €, Wareneinsatz 26 %, angenommene Misch-USt 15 %. Noch nicht vollständig abgestimmt.'}
};
const monthEnd=month=>new Date(Date.UTC(Number(month.slice(0,4)),Number(month.slice(5,7)),1)).toISOString().slice(0,10);
const result=(value,context)=>{if(value.error)throw new Error(context+': '+value.error.message);return value.data||[];};

// Net revenue from an explicitly recorded, complete VAT breakdown only.
// Do not assume a flat tax rate or persist reconstructed financial values.
function verifiedNetFromVat(raw){
 const gross=number(raw?.gross_total);
 if(gross===null||gross<0)return null;
 const byVat=raw?.gross_sales_by_vat;
 if(!byVat||typeof byVat!=='object'||Array.isArray(byVat))return null;
 const entries=Object.entries(byVat);
 if(!entries.length)return null;
 let sumGross=0,sumNet=0;
 for(const [rate,amount] of entries){
  const vat=Number(rate),value=number(amount);
  if(!Number.isFinite(vat)||vat<0||vat>30||value===null||value<0)return null;
  sumGross+=value;
  sumNet+=value/(1+vat/100);
 }
 if(Math.abs(sumGross-gross)>0.02)return null;
 return Math.round((sumNet+Number.EPSILON)*100)/100;
}
export async function loadBusinessMetrics(db,businessId,month,isJudith=false){
 if(!/^\d{4}-(0[1-9]|1[0-2])$/.test(month))throw new Error('Ungültiger Monat.');
 const start=month+'-01',end=monthEnd(month);
 const previousMonthStart=new Date(Date.UTC(Number(month.slice(0,4)),Number(month.slice(5,7))-2,1)).toISOString().slice(0,10);
 const [salesResult,documentsResult,staffResult,costResult,ratioResult,summaryResult,planStaffResult,invoicesResult]=await Promise.all([
  db.from('bonit_daily_closings').select('closing_date,gross_amount,net_amount,receipt_count,raw_data').eq('business_id',businessId).gte('closing_date',start).lt('closing_date',end),
  db.from('documents').select('document_date,document_type,status,created_at,extracted_data').eq('business_id',businessId).gte('document_date',start).lt('document_date',end).in('document_type',['cash_report']),
  db.from('personnel_costs').select('total_costs').eq('business_id',businessId).eq('accounting_month',start),
  db.from('expenses').select('category,net_amount').eq('business_id',businessId).gte('expense_date',start).lt('expense_date',end).in('category',['food','drinks','beverages']),
  db.from('monthly_cost_ratio_inputs').select('net_revenue,inventory_change').eq('business_id',businessId).eq('month',start).maybeSingle(),
  ['2026-08','2026-09'].includes(month)?db.from('monthly_bonit_summaries').select('summary').eq('business_id',businessId).eq('month_start',start).maybeSingle():Promise.resolve({data:null,error:null}),
  db.from('personnel_costs').select('total_costs').eq('business_id',businessId).eq('accounting_month',previousMonthStart),
  db.from('sales_invoices').select('service_date,gross_total,net_total').eq('business_id',businessId).gte('service_date',start).lt('service_date',end)
 ]);
 const sales=result(salesResult,'Umsätze'),documents=result(documentsResult,'Tagesabschlüsse');
 const staff=result(staffResult,'Personal'),costs=result(costResult,'Einkäufe'),planStaff=result(planStaffResult,'Personal Vormonat'),invoices=result(invoicesResult,'Ausgangsrechnungen');
 if(ratioResult.error)throw new Error('Monatswerte: '+ratioResult.error.message);
 if(summaryResult.error)throw new Error('Monatsabschluss: '+summaryResult.error.message);
 const days=new Map();
 for(const row of documents){
  if(!['reviewed','auto_imported'].includes(row.status))continue;
  const previous=days.get(row.document_date);
  if(previous&&previous.created_at>=row.created_at)continue;
  const raw=row.extracted_data||{};
  days.set(row.document_date,{gross:number(raw.gross_total),net:number(raw.net_total)??verifiedNetFromVat(raw),receipts:number(raw.receipt_count),created_at:row.created_at});
 }
 for(const row of sales){const existing=days.get(row.closing_date);days.set(row.closing_date,{gross:number(row.gross_amount)??existing?.gross??null,net:number(row.net_amount)??verifiedNetFromVat(row.raw_data)??existing?.net??null,receipts:number(row.receipt_count)??existing?.receipts??null});}
 const daily=[...days.values()],summary=summaryResult.data?.summary;
 const invoiceGross=total(invoices,'gross_total')??0,invoiceNet=total(invoices,'net_total')??0;
 const posGross=number(summary?.gross)??total(daily,'gross'),posNet=number(summary?.net)??total(daily,'net');
 const gross=posGross===null&&!invoices.length?null:(posGross??0)+invoiceGross;
 const net=number(ratioResult.data?.net_revenue)??(posNet===null&&!invoices.length?null:(posNet??0)+invoiceNet);
 const receipts=total(daily,'receipts');
 const personnelPlan=planStaff.length?total(planStaff,'total_costs'):null;
 // Match register revenue and receipt counts for the same daily closings.
 // Separately recorded outgoing invoices and monthly revenue-only summaries have no matching POS receipts.
 const receiptDays=daily.filter(row=>row.receipts!==null&&row.gross!==null);
 const ticketDays=isJudith||receiptDays.length===daily.length?receiptDays:[];
 const ticketReceipts=total(ticketDays,'receipts'),ticketGross=total(ticketDays,'gross');
 const average=ticketReceipts>0&&ticketGross!==null?ticketGross/ticketReceipts:null;
 const staffAmount=total(staff,'total_costs');
 const personnel=net>0&&staffAmount!==null?100*staffAmount/net:null;
 const purchases=total(costs,'net_amount'),inventory=number(ratioResult.data?.inventory_change);
 const goods=net>0&&purchases!==null&&inventory!==null?100*(purchases+inventory)/net:null;
 const dayCount=new Set([...days.keys(),...invoices.map(x=>x.service_date)]).size;
 return {gross,net,receipts,average,personnel,personnelPlan,goods,days:dayCount,ticketDays:ticketDays.length,hasSummary:gross!==null&&!!summary};
}

// Jahresdurchschnitt nur aus abgeschlossenen Monaten mit Nettoumsatz und Personalkosten.
export async function loadPersonnelAverage(db,businessId,month){
 const today=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Vienna',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
 const todayMonth=today.slice(0,7),currentYear=month.slice(0,4);
 const completedEnd=month<todayMonth?month:new Date(Date.UTC(Number(todayMonth.slice(0,4)),Number(todayMonth.slice(5,7))-2,1)).toISOString().slice(0,7);
 const start=currentYear+'-01-01',end=monthEnd(completedEnd);
 if(completedEnd<currentYear+'-01')return {average:null,threeMonth:null,count:0,threeCount:0,exact:null};
 if(businessId==='87889eaf-f865-4e3a-8f9a-cd01db483e0e'){
  const ledger=result(await db.from('gp_ledger_monthly').select('month_start,metric_key,amount').eq('business_id',businessId).eq('verification_status','verified').in('metric_key',['personnel','net_revenue']).gte('month_start',start).lt('month_start',end),'Geprüfte Personalkosten Judith');
  const grouped=new Map();
  for(const row of ledger){const key=String(row.month_start).slice(0,7);const item=grouped.get(key)||{month:key};item[row.metric_key]=number(row.amount);grouped.set(key,item);}
  const rows=[...grouped.values()].filter(r=>r.personnel!=null&&r.net_revenue>0).sort((a,b)=>a.month.localeCompare(b.month));
  const weighted=rs=>rs.length?100*rs.reduce((a,r)=>a+r.personnel,0)/rs.reduce((a,r)=>a+r.net_revenue,0):null;
  const last=rows.at(-1)?.month;
  const recentStart=last?new Date(Date.UTC(Number(last.slice(0,4)),Number(last.slice(5,7))-3,1)).toISOString().slice(0,7):'';
  const recent=rows.filter(r=>r.month>=recentStart);
  return {average:weighted(rows),threeMonth:recent.length===3?weighted(recent):null,count:rows.length,threeCount:recent.length,exact:weighted(rows.filter(r=>r.month===month)),verifiedThrough:last,verifiedFrom:rows[0]?.month,recentStart};
 }
 const [staffResult,ratioResult,summaryResult]=await Promise.all([
  db.from('personnel_costs').select('accounting_month,total_costs').eq('business_id',businessId).gte('accounting_month',start).lt('accounting_month',end),
  db.from('monthly_cost_ratio_inputs').select('month,net_revenue').eq('business_id',businessId).gte('month',start).lt('month',end),
  db.from('monthly_bonit_summaries').select('month_start,summary').eq('business_id',businessId).gte('month_start',start).lt('month_start',end)
 ]);
 const staff=result(staffResult,'Personalkosten im Jahresverlauf'),inputs=result(ratioResult,'Nettoumsatz im Jahresverlauf'),summaries=result(summaryResult,'Monatsabschlüsse im Jahresverlauf');
 const payroll=new Map(),revenues=new Map(),incomplete=new Set();
 for(const row of staff){const key=String(row.accounting_month).slice(0,7),cost=number(row.total_costs);if(cost===null)incomplete.add(key);else payroll.set(key,(payroll.get(key)||0)+cost);}
 for(const row of summaries){const net=number(row.summary?.net);if(net>0)revenues.set(String(row.month_start).slice(0,7),net);}
 for(const row of inputs){const net=number(row.net_revenue);if(net>0)revenues.set(String(row.month).slice(0,7),net);}
 const months=[...payroll].filter(([key])=>revenues.has(key)&&!incomplete.has(key)).map(([key,cost])=>({month:key,cost,net:revenues.get(key)})).sort((a,b)=>a.month.localeCompare(b.month));
 const weighted=rows=>rows.length&&rows.reduce((s,r)=>s+r.net,0)>0?100*rows.reduce((s,r)=>s+r.cost,0)/rows.reduce((s,r)=>s+r.net,0):null;
 // The 3-month KPI covers the last three calendar months, not any three historical months.
 const threeStart=new Date(Date.UTC(Number(completedEnd.slice(0,4)),Number(completedEnd.slice(5,7))-3,1)).toISOString().slice(0,7);
 const lastThree=months.filter(row=>row.month>=threeStart&&row.month<=completedEnd);
 return {average:weighted(months),threeMonth:weighted(lastThree),count:months.length,threeCount:lastThree.length,exact:months.find(row=>row.month===month)?100*months.find(row=>row.month===month).cost/months.find(row=>row.month===month).net:null};
}

export async function renderBusinessOverview(db,members,month,host,onSelect){
 host.replaceChildren();
 const whole=value=>value===null?'–':new Intl.NumberFormat('de-AT',{style:'currency',currency:'EUR',maximumFractionDigits:0,minimumFractionDigits:0}).format(value);
 const allowed=(members||[]).filter(member=>member.business_id&&member.businesses?.name);
 let combined=document.getElementById('combinedGrossHome');
 if(!combined){
  combined=document.createElement('button');combined.id='combinedGrossHome';combined.type='button';combined.className='combinedGrossHome';
  combined.innerHTML='<span>Gesamtumsatz beider Betriebe · brutto</span><strong>–</strong><small hidden></small>';
  host.before(combined);
  combined.addEventListener('click',()=>{const detail=combined.querySelector('small');detail.hidden=!detail.hidden;combined.setAttribute('aria-expanded',String(!detail.hidden));});
 }
 const bothAllowed=['Friedrich','Judith'].every(name=>allowed.some(member=>member.businesses.name.includes(name)));
 combined.hidden=!bothAllowed;
 combined.querySelector('strong').textContent='Wird geladen …';
 combined.querySelector('small').hidden=true;
 combined.setAttribute('aria-expanded','false');
 combined.disabled=true;
 const cards=allowed.map(member=>{
  const name=member.businesses.name.includes('Friedrich')?'Das Friedrich':member.businesses.name.includes('Judith')?'Judith und die Torten':member.businesses.name;
  const card=document.createElement('button');card.type='button';card.className='homeBusiness';
  const heading=document.createElement('h2');heading.textContent=name;
  const hint=document.createElement('span');hint.className='homeHint';hint.textContent='Monatsdaten werden geladen …';
  const metrics=document.createElement('div');metrics.className='homeMetrics';
  const isJudith=name==='Judith und die Torten';
  const labels=['Umsatz brutto','Ø Bon','Personalquote · aktueller Monat','Wareneinkäufe · laufender Monat','Ø Personalquote · 3 Monate','Ø Personalquote · Jahr','Nettoumsatz','Belege','Personal · Vormonat (Plan)','Monatsziel · brutto','Zielerreichung · verbleibende Tage'];
  for(const label of labels){
   const box=document.createElement('div');box.className='homeMetric';const small=document.createElement('small');small.textContent=label;const strong=document.createElement('strong');strong.textContent='–';box.append(small,strong);
   if(label==='Ø Bon'){const target=document.createElement('span');target.className='homeTicketTarget';target.textContent='Soll '+euro(TICKET_TARGETS[isJudith?'judith':'friedrich']);box.append(target);}
   if(label.startsWith('Zielerreichung')||label==='Ø Bon'){const track=document.createElement('span');track.className='homeProgress';track.setAttribute('role','progressbar');track.setAttribute('aria-label',label==='Ø Bon'?'Ø Bon Soll erreicht':'Monatsziel erreicht');track.setAttribute('aria-valuemin','0');track.setAttribute('aria-valuemax','100');const fill=document.createElement('span');fill.className='homeProgressFill';track.append(fill);box.append(track);}
   metrics.append(box);
  }
  const action=document.createElement('span');action.className='homeOpen';action.textContent='Betrieb öffnen';
  const motivation=document.createElement('span');motivation.className='homeMotivation';motivation.hidden=true;
  const header=document.createElement('div');header.className='homeGoalHeader';const countdown=document.createElement('span');countdown.className='homeCountdown';countdown.hidden=true;header.append(heading,countdown);
  card.append(header,motivation,hint,metrics,action);card.addEventListener('click',()=>onSelect(member));host.append(card);
  return {member,hint,motivation,countdown,values:[...metrics.querySelectorAll('strong')]};
 });
 const combinedRows=await Promise.all(cards.map(async({member,hint,motivation,countdown,values})=>{
  try{
   const isJudith=member.businesses.name.includes('Judith');
   const [data,history,purchaseRows,goalRow]=await Promise.all([loadBusinessMetrics(db,member.business_id,month,isJudith),loadPersonnelAverage(db,member.business_id,month),db.from('expenses').select('category,net_amount,expense_date,accounting_month').eq('business_id',member.business_id).in('category',['food','drinks','beverages']),db.from('gp_revenue_targets').select('target_monthly_gross,estimated_food_cost_pct').eq('business_id',member.business_id).maybeSingle()]);
   if(!host.isConnected||document.getElementById('homeMonth')?.value!==month)return;
   values[0].dataset.exactGross=data.gross===null?'':String(data.gross);values[0].textContent=whole(data.gross);values[1].textContent=euro(data.average);
   const ticketTarget=TICKET_TARGETS[isJudith?'judith':'friedrich'];
   const ticketProgress=data.average===null?null:100*data.average/ticketTarget;
   const ticketBox=values[1].parentElement;
   ticketBox.querySelector('.homeTicketTarget').textContent='Soll '+euro(ticketTarget)+(ticketProgress===null?'':' · '+percent(ticketProgress));
   setProgress(ticketBox.querySelector('.homeProgress'),ticketProgress);
   const todayVienna=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Vienna',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
   const isRunning=month===todayVienna.slice(0,7);
   const daysInSelectedMonth=new Date(Date.UTC(Number(month.slice(0,4)),Number(month.slice(5,7)),0)).getUTCDate();
   const elapsed=isRunning?Number(todayVienna.slice(8)):month<todayVienna.slice(0,7)?daysInSelectedMonth:0;
   const plannedCost=isRunning&&data.personnelPlan!==null?data.personnelPlan*elapsed/daysInSelectedMonth:null;
   const currentRatio=data.net>0?(isRunning&&plannedCost!==null?100*plannedCost/data.net:data.personnel):null;
   values[2].textContent=percent(currentRatio);
   values[2].previousElementSibling.textContent='Personalquote · '+(isRunning?'laufender Monat / Plan':'Monat / Ist')+' · Ziel 35 %';
   values[2].title=isRunning?'Zeitanteiliger Personalplan ('+elapsed+'/'+daysInSelectedMonth+' Kalendertage) aus dem Vormonat geteilt durch bisher erfassten Nettoumsatz. Vorläufig, Ziel 35 %.':'Abgerechnete Personalkosten geteilt durch Nettoumsatz des Monats. Ziel 35 %.';
   const relevantPurchases=(purchaseRows.data||[]).filter(x=>String(x.accounting_month||x.expense_date||'').slice(0,7)===month);
   const purchaseNet=relevantPurchases.length&&relevantPurchases.every(x=>number(x.net_amount)!==null)?total(relevantPurchases,'net_amount'):null;
   const purchaseRatio=data.net>0&&purchaseNet!==null?100*purchaseNet/data.net:null;
   const target=number(goalRow.data?.estimated_food_cost_pct)??26;
   values[3].textContent=purchaseRatio===null?'Ist – / Ziel '+percent(target):'Ist '+percent(purchaseRatio)+' / Ziel '+percent(target);
   values[3].previousElementSibling.textContent='Wareneinkäufe · laufender Monat';
   values[3].title='Vorläufige Einkaufsquote: erfasste Netto-Wareneinkäufe / Nettoumsatz. Noch kein tatsächlicher Verbrauch; fehlende Rechnungen und Lagerbewegungen können die Quote verfälschen.';
   const monthlyTarget=monthlyRevenueTarget(month,isJudith,number(goalRow.data?.target_monthly_gross));
   const monthStart=new Date(Number(month.slice(0,4)),Number(month.slice(5,7))-1,1);
   const daysInMonth=new Date(Number(month.slice(0,4)),Number(month.slice(5,7)),0).getDate();
   const today=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Vienna',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
   const remainingDays=month===today.slice(0,7)?Math.max(0,daysInMonth-Number(today.slice(8))):month<today.slice(0,7)?0:daysInMonth;
   const actual=number(data.gross),missing=actual===null?null:Math.max(0,monthlyTarget-actual);
   const progress=actual===null||monthlyTarget<=0?null:100*actual/monthlyTarget;
   motivation.textContent=isRunning?motivationForProgress(progress):'';motivation.hidden=!motivation.textContent;
   values[values.length-2].textContent=whole(monthlyTarget);
   values[values.length-2].previousElementSibling.textContent='Monatsziel · brutto';
   values[values.length-1].textContent=progress===null?'–':percent(progress)+' erreicht'+(progress>=100?' ✓':'');
   countdown.textContent=remainingDays+' '+(remainingDays===1?'Tag':'Tage')+' bis Monatsende';countdown.hidden=!isRunning;
   const goalValue=values[values.length-1];goalValue.parentElement.classList.add('homeGoalHighlight');goalValue.previousElementSibling.textContent='Zielerreichung';
   const goalDetail=document.createElement('span');goalDetail.className='homeGoalDetail';goalDetail.textContent=missing===null?'':missing===0?'Monatsziel erreicht!':whole(missing)+' fehlen'+(isRunning&&remainingDays>0?' · '+whole(missing/remainingDays)+' je verbleibendem Kalendertag':'');goalValue.parentElement.append(goalDetail);
   setProgress(values[values.length-1].parentElement.querySelector('.homeProgress'),progress);
   values[values.length-1].title=missing===null?'Umsatzdaten fehlen.':actual>=monthlyTarget?'Monatsziel erreicht.':euro(missing)+' fehlen zum Monatsziel; '+(remainingDays?euro(missing/remainingDays)+' pro verbleibendem Kalendertag.':'Monat abgelaufen.');
   values[values.length-2].title=missing===null?'Noch keine Umsätze erfasst.':euro(missing)+' fehlen zum Monatsziel.';
   values[4].textContent=percent(history.threeMonth);values[5].textContent=percent(history.average);
   values[6].textContent=whole(data.net);values[7].textContent=data.receipts===null?'–':new Intl.NumberFormat('de-AT').format(data.receipts);values[8].textContent=whole(data.personnelPlan);values[8].title='Personalkosten des Vormonats als Planwert; Ist-Kosten des ausgewählten Monats folgen mit der Abrechnung.';
   hint.textContent=data.gross===null?'Noch keine Umsätze erfasst':data.hasSummary?'Geprüfter Monatsabschluss':data.days+' Tag(e) erfasst · bisheriger Stand';
   values[1].previousElementSibling.textContent='Ø Bon';
   values[1].title=data.average===null?(isJudith?'Beleganzahl oder Umsatz fehlen.':'Für die erfassten Tagesabschlüsse fehlen Bruttoumsatz oder Belege.'):(isJudith?'Umsatz / Belege aus ':'Kassenumsatz brutto / Belege aus ')+data.ticketDays+' Tag(en).'+(isJudith?'':' Separate Ausgangsrechnungen sind nicht enthalten.');
   values[4].title='Gewichteter Durchschnitt: Summe Personalaufwand / Summe Nettoumsatz der letzten '+history.threeCount+' vollständigen Monate mit beiden Werten. Ziel 35 %.';
   if(history.verifiedThrough){values[4].previousElementSibling.textContent='Ø Personalquote · 3 Monate ('+history.recentStart+'–'+history.verifiedThrough+')';values[5].previousElementSibling.textContent='Ø Personalquote · Jahr (bis '+history.verifiedThrough+')';}
   values[5].title='Gewichteter Durchschnitt: Summe Personalaufwand / Summe Nettoumsatz aus '+history.count+' vollständigen Monaten dieses Jahres mit beiden Werten. Ziel 35 %.';
   return {name:member.businesses.name,gross:data.gross};
  }catch(error){hint.textContent='Kennzahlen konnten nicht geladen werden';values[0].title=error.message;return null;}
 }));
 if(!bothAllowed||!host.isConnected||document.getElementById('homeMonth')?.value!==month)return;
 const friedrich=combinedRows.find(row=>row?.name.includes('Friedrich'));
 const judith=combinedRows.find(row=>row?.name.includes('Judith'));
 const valid=friedrich?.gross!==null&&friedrich?.gross!==undefined&&judith?.gross!==null&&judith?.gross!==undefined;
 combined.querySelector('strong').textContent=valid?euro(friedrich.gross+judith.gross):'–';
 combined.querySelector('small').textContent=valid?'Das Friedrich '+euro(friedrich.gross)+' + Judith und die Torten '+euro(judith.gross):'Für mindestens einen Betrieb fehlen die Bruttoumsätze dieses Monats.';
 combined.disabled=false;
}
