// Judith AI: Weihnachtskeks-Katalog 2026. Geldbeträge in Cent.
export const COOKIE_CATALOG = Object.freeze([
["kakaostangerl", "Kakaostangerl",250,2790],
["kokoskuppeln","Kokoskuppeln",180,1600],
["sandzipf","Sandzipf",250,2790],
["vanillekipferl","Vanillekipferl",200,2800],
["badener-busserl","Badener Busserl",180,2490],
["mini-linzeraugen","Mini-Linzeraugen",175,1950],
["sortiment-300","Sortiment",300,2990],
["sortiment-850","Sortiment",850,8650]
].map(([id,name,grams,cents])=>Object.freeze({id,name,grams,cents})));
export function parseCookieOrderText(text) {
 if(typeof text!=='string')return [];
 const totals=new Map();
 const normalized=text.normalize('NFC');
 for(const product of COOKIE_CATALOG){
  const escaped=product.name.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
  const size=product.id.startsWith('sortiment-')
   ? `(?:[ \\t]+${product.grams}[ \\t]*g|[ \\t]*\\(${product.grams}[ \\t]*g\\))(?![ \\t]*(?:oder|/)[ \\t]*(?:300|850))`
   : '';
  const pattern=new RegExp('(?<![\\p{L}\\p{N}.,+−-])([0-9]{1,6})[ \\t]*(?:[x×][ \\t]*)?(?:pack(?:ungen|ung)?[ \\t]+)?'+escaped+size+'(?![\\p{L}\\p{N}])','giu');
  for(const match of normalized.matchAll(pattern)){
   const quantity=Number(match[1]);
   if(!Number.isSafeInteger(quantity)||quantity<1||quantity>100000)continue;
   const combined=(totals.get(product.id)?.quantity||0)+quantity;
   if(combined<=100000)totals.set(product.id,{quantity:combined,index:Math.min(totals.get(product.id)?.index??match.index,match.index)});
  }
 }
 return [...totals].sort((a,b)=>a[1].index-b[1].index).map(([id,value])=>({id,quantity:value.quantity}));
}
export function summarizeCookieOrder(lines) {
 if(!Array.isArray(lines)||!lines.length) throw new Error("Keine Positionen");
 const quantities=new Map();
 for(const line of lines){
  const product=COOKIE_CATALOG.find(p=>p.id===line.id);
  if(!product||!Number.isSafeInteger(line.quantity)||line.quantity<1||line.quantity>100000) throw new Error("Ungültige Position");
  const quantity=(quantities.get(line.id)||0)+line.quantity;
  if(quantity>100000) throw new Error("Menge zu groß");
  quantities.set(line.id,quantity);
 }
 const items=Array.from(quantities,([id,quantity])=>{const p=COOKIE_CATALOG.find(p=>p.id===id);return {...p,quantity,totalCents:p.cents*quantity,totalGrams:p.grams*quantity};});
 return {items,totalCents:items.reduce((s,p)=>s+p.totalCents,0),totalGrams:items.reduce((s,p)=>s+p.totalGrams,0)};
}

// Only orders that still need production; use saved, not current catalog weights.
export function cookieProduction(orders) {
 const totals=new Map();
 for(const {status,due_date:date,items} of orders){
  if(status!=='confirmed')continue;
  for(const {id,name,grams,quantity} of items){
   const key=JSON.stringify([date,id,grams]);
   const row=totals.get(key)||{date,id,name,grams,quantity:0,totalGrams:0};
   row.quantity+=quantity;
   row.totalGrams+=grams*quantity;
   totals.set(key,row);
  }
 }
 return [...totals.values()].sort((a,b)=>a.date.localeCompare(b.date)||a.id.localeCompare(b.id)||a.grams-b.grams);
}
