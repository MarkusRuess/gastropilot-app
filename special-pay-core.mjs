export function euroCents(value) {
 const input=String(value??'').trim();
 if (!input) return null;
 const pattern=/^(?:\d+|\d{1,3}(?:\.\d{3})+)(?:,\d{1,2})?$/;
 if (!pattern.test(input) || input.length>13) throw Error('Bitte Eurobeträge z. B. als 1234,56 eingeben.');
 const [euros,fraction='']=input.replaceAll('.','').split(',');
 const cents=Number(euros)*100+Number(fraction.padEnd(2,'0'));
 if (!Number.isSafeInteger(cents)||cents>99999999) throw Error('Der eingegebene Betrag ist zu groß.');
 return cents;
}
export function quarterMonths(year,quarter) {
 if(!Number.isInteger(year)||year<2020||year>2099||!Number.isInteger(quarter)||quarter<1||quarter>4) throw Error('Bitte gültiges Jahr und Quartal wählen.');
 return Array.from({length:3},(_,i)=>year+'-'+String((quarter-1)*3+i+1).padStart(2,'0'));
}
export function spreadCents(cents) {
 if(cents==null) return [null,null,null];
 if(!Number.isInteger(cents)||cents<0||cents>99999999) throw Error('Ungültiger Quartalsaufwand.');
 const base=Math.floor(cents/3);
 return [base,base,base+cents%3];
}
export function quarterFields(year,q,fields) {
 const months=quarterMonths(year,q);
 const cost_cents=euroCents(fields.cost), planned_cents=euroCents(fields.plan), actual_cents=euroCents(fields.actual);
 const planned_date=fields.plannedDate||null, actual_date=fields.actualDate||null;
 for(const date of [planned_date,actual_date]){
  if(date && (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !months.includes(date.slice(0,7)) || Number.isNaN(Date.parse(date)) || new Date(date).toISOString().slice(0,10)!==date)) throw Error('Der Auszahlungstag muss im gewählten Quartal liegen.');
 }
 if(planned_date && planned_cents===null) throw Error('Zum geplanten Tag bitte auch den Betrag eintragen.');
 if(Boolean(actual_date)!==(actual_cents!==null)) throw Error('Für die tatsächliche Auszahlung bitte Betrag und Datum gemeinsam eingeben.');
 return {calendar_year:year,quarter:q,cost_cents,planned_cents,planned_date,actual_cents,actual_date};
}
