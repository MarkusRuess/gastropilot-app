import {createClient} from 'https://esm.sh/@supabase/supabase-js@2';
import {quarterMonths,spreadCents,quarterFields} from './special-pay-core.mjs?v=20261204-1';
const db=createClient('https://sjnwfwcpgwsavygewwzb.supabase.co','sb_publishable__tucXG-IQGUhibMqMSUzCw_5RnH_sbQ');
const $=id=>document.getElementById(id);
const panel=$('gpSpecialPay'), form=$('gpSpecialForm'), year=$('gpSpecialYear'), quarter=$('gpSpecialQuarter');
const status=text=>{$('gpSpecialStatus').textContent=text;};
const eur=new Intl.NumberFormat('de-AT',{style:'currency',currency:'EUR'});
const months=new Intl.DateTimeFormat('de-AT',{month:'long',timeZone:'UTC'});
const fmt=c=>eur.format(c/100);
const date=d=>d?d.split('-').reverse().join('.'):'';
const now=new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Vienna',year:'numeric',month:'numeric'}).formatToParts(new Date());
year.value=now.find(p=>p.type==='year').value;
quarter.value=Math.ceil(Number(now.find(p=>p.type==='month').value)/3);
let rev=0, context=null;
async function activeOwner(){
 const {data,error}=await db.auth.getUser();
 if(error||!data?.user)return null;
 const memberships=await db.from('business_members').select('business_id,role,businesses(name)').eq('user_id',data.user.id);
 if(memberships.error)throw Error('Betriebszugriff konnte nicht geprüft werden.');
 const m=window.GastroPilotBusiness.choose(memberships.data);
 return m?.role==='owner'?m:null;
}
function render(rec={}){
 const row=rec.cost_cents==null?'Monatsanteil: Noch kein Personalaufwand eingetragen.':quarterMonths(+year.value,+quarter.value).map((m,i)=>months.format(new Date(m+'-01T00:00:00Z'))+': '+fmt(spreadCents(rec.cost_cents)[i])).join(' · ');
 $('gpSpecialMonths').textContent=row;
 const planned=rec.planned_cents==null?'nicht eingetragen':fmt(rec.planned_cents)+(rec.planned_date?' am '+date(rec.planned_date):' (Tag offen)');
 const actual=rec.actual_cents==null?'nicht bestätigt':fmt(rec.actual_cents)+' (letzte Auszahlung: '+date(rec.actual_date)+')';
 $('gpSpecialCash').textContent='Geplant: '+planned+' · Laut Bankbeleg: '+actual;
}
async function load(){
 const request=++rev;
 context=null; form.reset(); form.hidden=true; panel.hidden=true;
 $('gpSpecialCompany').textContent=''; $('gpSpecialMonths').textContent=''; $('gpSpecialCash').textContent=''; status('');
 try{
  const owner=await activeOwner();
  if(request!==rev||!owner)return;
  panel.hidden=false;
  $('gpSpecialCompany').textContent=owner.businesses.name;
  const y=+year.value,q=+quarter.value;quarterMonths(y,q);
  const {data,error}=await db.from('gp_special_pay_quarters').select('cost_cents,planned_cents,planned_date,actual_cents,actual_date').eq('business_id',owner.business_id).eq('calendar_year',y).eq('quarter',q).maybeSingle();
  if(request!==rev)return;
  if(error)throw Error('Die Quartalsübersicht konnte nicht geladen werden.');
  const rec=data??{};
  for(const [field,key] of [['cost','cost_cents'],['plan','planned_cents'],['actual','actual_cents']]){
   const c=rec[key];form.elements[field].value=c==null?'':(c/100).toFixed(2).replace('.',',');
  }
  form.elements.plannedDate.value=rec.planned_date??'';
  form.elements.actualDate.value=rec.actual_date??'';
  render(rec);
  context={id:owner.business_id,y,q};
  form.hidden=false;
 }catch(e){if(request===rev)status(e.message);}
}
year.addEventListener('change',load);
quarter.addEventListener('change',load);
window.addEventListener('gastropilot:business-change',load);
let authUser=null;
db.auth.onAuthStateChange((event,session)=>{
 const id=session?.user?.id??null;
 if(id===authUser)return;
 authUser=id;
 setTimeout(load,0);
});
form.addEventListener('submit',async e=>{
 e.preventDefault();
 const snapshot=context, request=rev;
 if(!snapshot||+year.value!==snapshot.y||+quarter.value!==snapshot.q){status('Bitte das Quartal zuerst laden.');return;}
 const button=form.querySelector('button');if(button.disabled)return;button.disabled=true;
 try{
  const payload=quarterFields(snapshot.y,snapshot.q,Object.fromEntries(new FormData(form)));
  const owner=await activeOwner();
  if(request!==rev||context!==snapshot)return;
  if(owner?.business_id!==snapshot.id)throw Error('Der Betrieb wurde gewechselt. Bitte neu laden.');
  const {data,error}=await db.from('gp_special_pay_quarters').upsert({business_id:snapshot.id,...payload},{onConflict:'business_id,calendar_year,quarter'}).select('cost_cents,planned_cents,planned_date,actual_cents,actual_date').single();
  if(request!==rev)return;
  if(error||!data)throw Error('Die Quartalsübersicht wurde nicht gespeichert.');
  render(data);status('Übersicht gespeichert. Keine Buchung angelegt.');
 }catch(err){if(request===rev)status(err.message);}finally{button.disabled=false;}
});
void load();
