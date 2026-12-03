import {JUDITH_BANK_LEDGER, planJudithBankLedger} from './judith-bank-ledger.mjs';

const JUDITH = '87889eaf-f865-4e3a-8f9a-cd01db483e0e';
const accountCode = {Volksbank:'volksbank',Raika:'raika'};
const pageSize = 250;

async function readAll(query, access) {
  const rows=[];
  for(let offset=0;;offset+=pageSize) {
    if(!access())throw Error('Judith-Inhaberzugriff ist nicht mehr aktiv.');
    const {data,error}=await query().range(offset,offset+pageSize-1);
    if(error || !Array.isArray(data))throw error||Error('Der Vergleichsbestand konnte nicht vollständig geladen werden.');
    rows.push(...data);
    if(data.length<pageSize)return rows;
  }
}
function planSignature(plan) {
  return JSON.stringify([plan.fresh.map(x=>x.fingerprint),plan.duplicates,plan.review]);
}

export function createJudithLedgerReview({db,statement,access}){
  let accepted=null, working=false;
  async function getPlan(){
    if(!access())throw Error('Nur Inhaber von GastroPilot Judith können Bankbewegungen übernehmen.');
    const {account,firstDate,lastDate}=statement;
    const code=Object.hasOwn(accountCode,account)?accountCode[account]:null;
    if(!code)throw Error('Das Bankkonto wurde nicht eindeutig erkannt.');
    const [ledger,legacy]=await Promise.all([
      readAll(()=>db.from(JUDITH_BANK_LEDGER).select('account_code,booking_date,amount_cents,fingerprint')
        .eq('business_id',JUDITH).eq('account_code',code).gte('booking_date',firstDate).lte('booking_date',lastDate)
        .order('booking_date').order('fingerprint'),access),
      readAll(()=>db.from('bank_transactions').select('booking_date,amount')
        .eq('business_id',JUDITH).neq('amount',0).gte('booking_date',firstDate).lte('booking_date',lastDate)
        .order('booking_date').order('id'),access)
    ]);
    if(!access())throw Error('Der Betrieb wurde gewechselt; keine Daten gespeichert.');
    return planJudithBankLedger(statement,{ledger,legacy});
  }
  async function prepare(){
    if(working)throw Error('Es läuft bereits eine Prüfung.');
    working=true;
    accepted=null;
    try{accepted=await getPlan();return accepted;}
    finally{working=false;}
  }
  async function confirm(){
    if(working||!accepted?.fresh.length||!access())throw Error('Bitte die Übernahme zuerst neu prüfen.');
    working=true;
    const previous=accepted;
    accepted=null; // Every write requires a fresh, explicit review.
    try{
      const latest=await getPlan();
      if(planSignature(latest)!==planSignature(previous)){
        accepted=latest;
        return {changed:true,plan:latest};
      }
      if(!access())throw Error('Der Betrieb wurde gewechselt; keine Daten gespeichert.');
      // One atomic request; exact repeats never overwrite prior rows. A conflicting
      // fingerprint variant hits the counterparty uniqueness guard and rolls back.
      const {data,error}=await db.from(JUDITH_BANK_LEDGER)
        .upsert(latest.fresh,{onConflict:'business_id,account_code,fingerprint',ignoreDuplicates:true,defaultToNull:false})
        .select('fingerprint');
      if(error||!Array.isArray(data))throw error||Error('Speicherung nicht bestätigt.');
      return {saved:data.length,alreadySaved:latest.fresh.length-data.length};
    }finally{working=false;}
  }
  return {prepare,confirm};
}

export function addJudithLedgerControls({panel,statement,db,access,formatAmount}){
  const doc=panel.ownerDocument;
  const box=doc.createElement('div'), status=doc.createElement('p'), list=doc.createElement('ul');
  const prepare=doc.createElement('button'), save=doc.createElement('button');
  const review=createJudithLedgerReview({db,statement,access:()=>access()&&panel.isConnected});
  box.className='review';
  status.setAttribute('role','status');
  status.textContent='Erst mögliche Doppelbuchungen abgleichen. Nur eindeutige Bewegungen werden nach deiner Bestätigung ins private Judith-Bankregister übernommen.';
  prepare.type='button';prepare.textContent='Übernahme vorbereiten';
  save.type='button';save.hidden=true;save.textContent='Eindeutig neue Bankbewegungen speichern';
  const show=(p,prefix='')=>{
    status.textContent=prefix+p.fresh.length+' eindeutig neu · '+p.duplicates+' bereits im Register · '+p.review.length+' zur Prüfung; diese werden nicht gespeichert.';
    list.replaceChildren();
    for(const row of p.review.slice(0,20)){
      const line=doc.createElement('li');
      line.textContent=row.booking_date+' · '+formatAmount(row.amount_cents/100)+' · '+row.counterparty+' · möglicher doppelter Eintrag.';
      list.append(line);
    }
    if(p.review.length>20){const line=doc.createElement('li');line.textContent='Weitere '+(p.review.length-20)+' Einträge bleiben ungeklärt und ungespeichert.';list.append(line);}
    save.hidden=!p.fresh.length;
  };
  prepare.onclick=async()=>{
    if(!access()||prepare.disabled||save.disabled)return;
    prepare.disabled=true;save.hidden=true;list.replaceChildren();status.textContent='Vorhandene Bankbewegungen werden verglichen …';
    try{show(await review.prepare());}
    catch(_){status.textContent='Übernahme derzeit nicht verfügbar. Die lokale Vorschau bleibt nutzbar; nichts wurde gespeichert.';}
    finally{prepare.disabled=false;}
  };
  save.onclick=async()=>{
    if(!access()||prepare.disabled||save.disabled||save.hidden)return;
    save.disabled=true;prepare.disabled=true;
    status.textContent='Neu-Abgleich vor dem Speichern …';
    try{
      const result=await review.confirm();
      if(result.changed){show(result.plan,'Der Bestand hat sich geändert. Bitte nochmals bestätigen. ');return;}
      save.hidden=true;list.replaceChildren();
      status.textContent=result.saved+' Bankbewegungen im privaten Judith-Register gespeichert.'+
        (result.alreadySaved?' '+result.alreadySaved+' waren schon vorhanden.':'')+
        ' Keine Änderung an Kundenzahlungen oder am Umsatz.';
    }catch(_){
      save.hidden=true;
      status.textContent='Speicherung nicht bestätigt. Bitte „Übernahme vorbereiten“ erneut wählen und den Bestand prüfen.';
    }finally{prepare.disabled=false;save.disabled=false;}
  };
  box.append(status,prepare,save,list);panel.append(box);
}

export async function showJudithLedger({box,db,access,formatAmount}){
  if(!access())return;
  const doc=box.ownerDocument, panel=doc.createElement('div'), heading=doc.createElement('h3');
  panel.className='review';heading.textContent='Privates Judith-Bankregister · letzte 50 Bewegungen';
  const notice=doc.createElement('p');notice.setAttribute('role','status');
  notice.textContent='Register wird geladen …';
  panel.append(heading,notice);box.replaceChildren(panel);
  const current=()=>access()&&panel.isConnected;
  let response;
  try{
    response=await db.from(JUDITH_BANK_LEDGER).select('account_code,booking_date,amount_cents,counterparty')
      .eq('business_id',JUDITH).order('booking_date',{ascending:false}).order('fingerprint').limit(50);
  }catch(_err){if(current())notice.textContent='Bankregister derzeit nicht erreichbar.';return;}
  if(!current())return;
  const {data,error}=response;
  if(error||!Array.isArray(data)){notice.textContent='Bankregister derzeit nicht erreichbar.';return;}
  notice.textContent=data.length?'Diese Bewegungen sind keine freigegebenen Kundenzahlungen und kein berechneter Umsatz.':'Noch keine Bankbewegungen in diesem Register gespeichert.';
  const list=doc.createElement('ul');
  for(const row of data){
    const li=doc.createElement('li');
    li.textContent=row.booking_date+' · '+(row.account_code==='raika'?'Raiffeisen':'Volksbank')+' · '+formatAmount(row.amount_cents/100)+' · '+row.counterparty;
    list.append(li);
  }
  panel.append(list);
}
