const months='januar februar marz april mai juni juli august september oktober november dezember'.split(' ');
const clean=s=>String(s??'').replace(/\s+/gu,' ').trim();
const normalized=s=>clean(s).normalize('NFD').replace(/\p{M}/gu,'').toLowerCase();
const legal=s=>normalized(s).replace(/[^a-z0-9]/g,'');
const companies=new Map([['brotwasserragmbh','friedrich'],['dasfriedrichbrotwasserragmbh','friedrich'],['jwgmbh','judith'],['judithunddietortenjwgmbh','judith']]);
export const payrollCompany=name=>companies.get(legal(name))??null;
export const payrollNameKey=name=>clean(name).toLowerCase();
const dateRx=/\b(Jänner|Januar|Februar|März|Maerz|April|Mai|Juni|Juli|August|September|Oktober|November|Dezember)\s+(20\d{2})\b/giu;
function pageMonth(text) {
 const values=new Set([...text.matchAll(dateRx)].map(([,m,y])=>y+'-'+String(months.indexOf(({janner:'januar',maerz:'marz'})[normalized(m)]||normalized(m))+1).padStart(2,'0')));
 return values.size===1?[...values][0]:null;
}
export function payrollLayout(items){
 const rows=[];
 for(const a of items){
  if(typeof a.str!=='string'||!a.str.trim()||!a.transform)continue;
  const [x,y]=a.transform.slice(4);
  let row=rows.find(r=>Math.abs(r.y-y)<=2);
  if(!row){row={y,items:[]};rows.push(row)}
  row.items.push({x,w:a.width||0,s:a.str.trim()});
 }
 return rows.sort((a,b)=>b.y-a.y).map(r=>r.items.sort((a,b)=>a.x-b.x).map((a,i,l)=>(i?(a.x-l[i-1].x-l[i-1].w>16?'   ':' '):'')+a.s).join('')).join('\n');
}
const amount=String.raw`(\d{1,3}(?:\.\d{3})+,\d{2}|\d+,\d{2})`;
function readValue(text,label){
 const matches=[...text.matchAll(new RegExp(label+String.raw`\s+`+amount+String.raw`[ \t]*$`,'gimu'))];
 if(matches.length!==1)return null;
 const n=Number(matches[0][1].replace(/[.,]/g,''));
 return Number.isSafeInteger(n)&&n<=99999999?n:null;
}
function identity(text){
 const matches=[...text.matchAll(/^Firma[ \t]*:[ \t]*(\d+)[ \t]+([^\n]+)$/gimu)];
 if(matches.length!==1)return null;
 const company=payrollCompany(matches[0][2]);
 return company?{company,firm:matches[0][1]}:null;
}
function salary(text){
 if(!/^Lohn\s*\/\s*Gehaltsabrechnung\b/imu.test(text))return null;
 const person=/^Person[ \t]*:[ \t]*(\d+)[ \t]*\([ \t]*(\d+)[ \t]*\)([^\n]*)$/imu.exec(text);
 if(!person)return null;
 const addressName=text.slice(person.index+person[0].length).split('\n').slice(1,4).map(x=>x.match(/^(.+?)\s{2,}Beruf\s*:/iu)?.[1]).find(Boolean);
 let name=clean(addressName??person[3].replace(/\bSV\s*-?\s*Nr.*$/iu,''));
 if(name.includes(',')){const [family,...given]=name.split(',');name=clean(given.join(' ')+' '+family)}
 if(!/^\p{L}[\p{L}\p{M} .’'\-]{2,89}$/u.test(name)||name.split(' ').length<2)return null;
 const gross=readValue(text,'^Brutto'),net=readValue(text,'^Auszahlung'),total=readValue(text,'^Der Gesamtaufwand Ihrer Lohn\\s*-?\\s*\\/\\s*Gehaltskosten beträgt somit');
 if([gross,net,total].some(v=>v===null)||total<gross)return null;
 return {name,person:person[1],gross,net,total,employer:total-gross};
}
export function analyzePayroll(pages,selected){
 const home=payrollCompany(selected), full=pages.join('\n');
 const types=[/^Lohn\s*\/\s*Gehaltsabrechnung\b/imu,/^Auszahlungsjournal\b/imu,/^Überweisungsliste\s+Körperschaften\b/imu];
 const kinds=types.map((re,i)=>re.test(full)?i:-1).filter(i=>i>=0);
 if(!kinds.length)return {type:'unclassified'};
 if(kinds.length!==1||!home)return {error:'Dokument oder ausgewählter Betrieb nicht eindeutig.'};
 const identities=pages.map(identity);
 if(identities.some(x=>!x))return {error:'Firma im Dokument nicht eindeutig erkannt.'};
 if(identities.some(x=>x.company!==home))return {error:'Datei gehört zu einem anderen Betrieb.'};
 if(new Set(identities.map(x=>x.firm)).size!==1)return {error:'Unterschiedliche Firmennummern in einer Datei.'};
 const dates=pages.map(pageMonth);
 if(dates.some(x=>!x)||new Set(dates).size!==1)return {error:'Abrechnungsmonat im Dokument nicht eindeutig.'};
 const meta={month:dates[0],firm:identities[0].firm};
 if(kinds[0]===0){
  const rows=pages.map(salary);
  if(rows.some(x=>!x)||new Set(rows.map(x=>x.person)).size!==rows.length||new Set(rows.map(x=>payrollNameKey(x.name))).size!==rows.length)return {...meta,error:'Nicht alle Lohnabrechnungen eindeutig erkannt oder Mitarbeitende doppelt im Dokument.'};
  const sums=Object.fromEntries(['gross','net','employer','total'].map(k=>[k,rows.reduce((n,r)=>n+r[k],0)]));
  return {...meta,type:'salary',rows,sums};
 }
 if(kinds[0]===1){
  const net=readValue(full,'Summe Dienstnehmer'), corporations=readValue(full,'^Summe Körperschaften'),total=readValue(full,'^Gesamt[ -]*Summe');
  const count=Number(full.match(/^Anzahl Dienstnehmer[ \t]+(\d+)[ \t]+Summe Dienstnehmer/imu)?.[1]??NaN);
  if([net,corporations,total].some(v=>v===null)||!Number.isSafeInteger(count)||net+corporations!==total)return {...meta,error:'Summen im Auszahlungsjournal nicht vollständig oder widersprüchlich.'};
  return {...meta,type:'payment_journal',net,corporations,total,count};
 }
 const total=readValue(full,'Gesamtsumme');
 return total===null?{...meta,error:'Gesamtsumme der Körperschaften fehlt.'}:{...meta,type:'corporations',total};
}
export function payrollBatch(entries) {
 const warnings=[],errors=[];
 if(new Set(entries.filter(x=>x.firm).map(x=>x.firm)).size>1)errors.push('Unterschiedliche Firmennummern in der Auswahl.');
 const months=new Map();
 for(const x of entries){
  if(!x.month||x.error)continue;
  const g=months.get(x.month)??{};
  if(g[x.type])errors.push(x.month+': Mehrere Dateien desselben Typs. Bitte nur eine passende Datei auswählen.');
  g[x.type]=x;months.set(x.month,g);
 }
 for(const [month,g] of months){
  const s=g.salary,j=g.payment_journal,c=g.corporations;
  if(s&&j){
   if(s.rows.length!==j.count||s.sums.net!==j.net)errors.push(month+': Anzahl oder Nettoauszahlungen stimmen nicht mit dem Journal überein.');
   const difference=j.total-s.sums.total;
   if(difference!==0)warnings.push(month+': Journal und Lohnset unterscheiden sich um '+new Intl.NumberFormat('de-AT',{style:'currency',currency:'EUR'}).format(difference/100)+'. Die Originalbeträge bleiben unverändert.');
  }
  if(j&&c&&j.corporations!==c.total)errors.push(month+': Körperschaftsliste stimmt nicht mit dem Journal überein.');
 }
 return {warnings,errors};
}
export function payrollRowState(row,current){
 const matches=current.filter(p=>payrollNameKey(p.employee_name)===payrollNameKey(row.name));
 if(!matches.length)return 'new';
 if(matches.length!==1)return 'conflict';
 const p=matches[0];
 return Object.entries({gross_salary:row.gross,net_payable:row.net,employer_costs:row.employer,total_costs:row.total}).every(([k,v])=>p[k]!=null&&Math.round(Number(p[k])*100)===v)?'existing':'conflict';
}
