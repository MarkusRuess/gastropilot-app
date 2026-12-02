const date = String.raw`\d{2}\.\d{2}\.\d{4}`;
const euro = String.raw`[+\-−]?(?:\d{1,3}(?:\.\d{3})+|\d+),\d{2}`;
const money = v => Math.round(Number(v.replace(/\./g, '').replace(',', '.').replace('−', '-')) * 100);
const clean = v => String(v ?? '').replace(/\s+/g,' ').trim();
const fold = v => clean(v).normalize('NFKC').toLocaleLowerCase('de-AT');
const day = v => {
  const iso = v.split('.').reverse().join('-');
  const ts = Date.parse(iso);
  if (!Number.isFinite(ts) || new Date(ts).toISOString().slice(0,10) !== iso) throw Error('Ungültiges Buchungsdatum im PDF.');
  return iso;
};
const accounts = {
  e4e45bdbcbd11782a3fbd81548ade660f4260da6e9c9ab87ad65e7d110d60e23: 'Volksbank',
  eb3bd3063c493b3b7e7780374699b9d8838f83fa9cd3801847526452fcf4f676: 'Raika'
};
export async function hashText(v) {
  return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(v))),x=>x.toString(16).padStart(2,'0')).join('');
}
export async function readBankPages(pdf) {
  const pages = [];
  for(let n=1;n<=pdf.numPages;n++){
    const page=await pdf.getPage(n), groups=new Map();
    for(const item of (await page.getTextContent()).items){
      if(!item.str?.trim() || !item.transform) continue;
      const [x,y]=item.transform.slice(4,6);
      const key=Math.round(y*2)/2;
      if(!groups.has(key)) groups.set(key,[]);
      groups.get(key).push({x,s:item.str});
    }
    pages.push([...groups].sort(([a],[b])=>b-a).map(([,row])=>clean(row.sort((a,b)=>a.x-b.x).map(x=>x.s).join(' '))));
    page.cleanup?.();
  }
  return pages;
}
const rowPattern = new RegExp(`^(?:(\\d+) )?(${date}) (.+?) (${date}) (${euro}) EUR$`,'i');
const dayBalance = new RegExp(`^(${date}) (${euro}) EUR$`,'i');
const startsDate = new RegExp(`^(?:\\d+ )?${date}(?: |$)`);
const footerBalance = new RegExp(`^Kontostand per (${date})(?: \\d{2}:\\d{2})? (${euro}) EUR$`,'i');
const soloDate = new RegExp(`^${date}$`);
const generatedAt = new RegExp(`^${date} \\d{2}:\\d{2} [^0-9]+$`);
const saldo = new RegExp(`(?:Aktueller Kontostand|Saldo):\\s*(${euro}) EUR(?: |$)`,'i');
const ignore = /^(?:Dieser Ausdruck|Bei Fragen|Gedruckt am|Seite \d|Datum Buchungstext|# Buchungsdatum|Umsatzübersicht|Produziert am|IBAN:|Buchungstag:|Aktueller Kontostand:|Gesamtsaldo|Raiffeisenbank|www\.|Mein ELBA)/i;
export async function parseBankPages(pages, {resolveAccount=async iban=>accounts[await hashText(iban)]}={}) {
  if(!pages.length || pages.some(p=>!p.map(clean).filter(Boolean).length)) throw Error('Mindestens eine PDF-Seite ist nicht als Text lesbar. Keine Buchung übernommen.');
  // The account comes only from the labelled statement header, never from a counterparty or the filename.
  const header = pages[0].slice(0,25).map(clean);
  const ibans = [...new Set(header.flatMap(l=>[...l.matchAll(/(?:^| )IBAN:\s*(AT(?:\s?\d){18})(?!\d)/gi)].map(m=>m[1].replace(/\s/g,'').toUpperCase())))];
  if(ibans.length!==1) throw Error('Bankkonto im Auszug nicht eindeutig erkennbar.');
  const account=await resolveAccount(ibans[0]);
  if(!['Volksbank','Raika'].includes(account)) throw Error('Konto ist nicht als Friedrich-Konto hinterlegt. Keine Buchung übernommen.');
  const rows=[], balances=new Map(), unsupported=[], footer=[];
  let current=null;
  for(const [idx,p] of pages.entries()){
    let pageRecords=0;
    for(const raw of p){
      const l=clean(raw);
      const pageNo=l.match(/\bSeite (\d+)\s*\/\s*(\d+)\s*$/i);
      if(pageNo&&(Number(pageNo[1])!==idx+1||Number(pageNo[2])!==pages.length)) throw Error('Seitennummern stimmen nicht mit der PDF überein.');
      if(!l||ignore.test(l)) continue;
      const f=l.match(footerBalance);
      if(f){footer.push({date:day(f[1]),amount:money(f[2])});current=null;continue;}
      if(account==='Raika'&&generatedAt.test(l)&&idx===pages.length-1&&footer.length>=2){current=null;continue;}
      if(account==='Raika'&&soloDate.test(l)&&current){current.description=clean(current.description+' '+l);continue;}
      const m=l.match(rowPattern);
      if(m&&(account==='Raika'||m[1]!==undefined)){
        current={booking_date:day(m[2]),value_date:day(m[4]),payee:m[3],amount_cents:money(m[5]),description:''};
        rows.push(current);pageRecords++;continue;
      }
      const b=l.match(dayBalance);
      if(b&&account==='Volksbank'){const d=day(b[1]);if(balances.has(d)&&balances.get(d)!==money(b[2]))throw Error('Widersprüchliche Tagessalden im Auszug.');balances.set(d,money(b[2]));current=null;continue;}
      if(startsDate.test(l)){unsupported.push(idx+1);current=null;continue;}
      if(current)current.description=clean(current.description+' '+l);
    }
    if(!pageRecords) throw Error('Auf Seite '+(idx+1)+' waren keine eindeutigen Buchungszeilen erkennbar.');
  }
  if(unsupported.length) throw Error('Nicht eindeutig lesbare Buchungszeilen auf Seite '+[...new Set(unsupported)].join(', ')+'. Keine Buchung übernommen.');
  const totals=new Map();
  for(const x of rows)totals.set(x.booking_date,(totals.get(x.booking_date)||0)+x.amount_cents);
  const days=[...totals.keys()].sort();
  const headerSaldo=header.map(x=>x.match(saldo)).find(Boolean);
  const reportedBalance=headerSaldo?money(headerSaldo[1]):null;
  let checked=0;
  if(account==='Volksbank'){
    for(let i=1;i<days.length;i++){
      const before=balances.get(days[i-1]),after=balances.get(days[i]);
      if(before==null||after==null) continue;
      if(before+totals.get(days[i])!==after) throw Error('Buchungen stimmen am '+days[i]+' nicht mit dem Tagessaldo überein.');
      checked++;
    }
  }
  if(account==='Raika'){
    if(footer.length!==2 || !(footer[0].date<days[0]&&days.at(-1)<=footer[1].date))throw Error('Anfangs- und Endsaldo sind nicht eindeutig. Raika-Auszug nicht übernommen.');
    if(footer[0].amount+rows.reduce((n,x)=>n+x.amount_cents,0)!==footer[1].amount)throw Error('Raika-Buchungen stimmen nicht mit Anfangs- und Endsaldo überein.');
    checked=1;
  }
  if(account==='Volksbank' && checked!==days.length-1)throw Error('Nicht alle verfügbaren Tagessalden sind nachvollziehbar.');
  return {account, rows, pages:pages.length, firstDate:days[0],lastDate:days.at(-1),reportedBalance:account==='Raika'?footer[1].amount:reportedBalance,checked,net:rows.reduce((n,x)=>n+x.amount_cents,0)};
}
const category = row => {
  const t=fold(row.payee+' '+row.description);
  if(/sammel(?:buchung|überweisung|zahlung|auftrag)|sepa.{0,12}sammler/.test(t))return 'sepa_batch';
  if(row.amount_cents>0){
    if(/sb einzahlung|bareinzahlung|bar einzahlung|bargeldeinzahlung/.test(t))return 'cash_deposit';
    if(/payone|mollie|paylife|kartenzahlung auszahlung/.test(t))return 'card_settlement';
    return 'unassigned';
  }
  if(/finanzamt|abgabenkonto|körperschaftsteuer|umsatzsteuer/.test(t))return 'tax_payment';
  if(/lohnzahlung|gehaltszahlung|lohn\/gehalt|^lohn |^gehalt /.test(t))return 'payroll';
  if(/\bmiete\b|\bmietzins\b|\bpachtzins\b/.test(t))return 'rent';
  if(/versicherungsprämie|versicherungsgesellschaft|wechselseitige/.test(t))return 'insurance';
  if(/stromrechnung|energierechnung|gasrechnung/.test(t))return 'energy';
  return 'unassigned';
};
export async function planBankRows(statement, existing) {
  const prior=new Map(), priorHashes=new Set(), incoming=new Map();
  const fresh=[],ambiguous=[];let duplicates=0;
  const amountKey=(d,c)=>d+'|'+c;
  for(const x of existing){
    if(x.account_name!==statement.account)continue;
    if(x.source_hash) priorHashes.add(x.source_hash);
    const k=amountKey(x.booking_date,Math.round(Number(x.amount)*100));
    if(!prior.has(k))prior.set(k,[]);
    prior.get(k).push(x);
  }
  // Match exact identity before asking about legacy aliases. Never update an old record.
  const candidates=[];
  for(const x of statement.rows){
    const base=JSON.stringify([statement.account,x.booking_date,x.value_date,x.amount_cents,fold(x.payee)]);
    const occurrence=(incoming.get(base)||0)+1;
    incoming.set(base,occurrence);
    const source_hash='friedrich-pdf-v1-'+await hashText(base+'|'+occurrence);
    candidates.push({x,source_hash,k:amountKey(x.booking_date,x.amount_cents)});
  }
  const unmatched=[];
  const consume=(bucket,predicate)=>{const i=bucket.findIndex(predicate);if(i<0)return false;bucket.splice(i,1);return true;};
  for(const c of candidates){
    const b=prior.get(c.k)||[];
    if(priorHashes.has(c.source_hash) && consume(b,m=>m.source_hash===c.source_hash)){duplicates++;continue;}
    unmatched.push(c);
  }
  const uncertain=[];
  for(const c of unmatched){
    const b=prior.get(c.k)||[];
    if(consume(b,m=>!String(m.source_hash??'').startsWith('friedrich-pdf-v1-')&&fold(m.payee)===fold(c.x.payee))){duplicates++;continue;}
    uncertain.push(c);
  }
  for(const {x,source_hash,k} of uncertain){
    if((prior.get(k)||[]).length){ambiguous.push(x);continue;}
    fresh.push({account_name:statement.account,booking_date:x.booking_date,payee:x.payee,description:x.description.replace(/\b[A-Z]{2}\d{2}(?: ?[A-Z0-9]){11,30}(?=\s|$)/g,'[Kontoreferenz entfernt]').slice(0,700),amount:x.amount_cents/100,category:category(x),match_status:'unmatched',source_hash});
  }
  return {fresh,duplicates,ambiguous};
}
