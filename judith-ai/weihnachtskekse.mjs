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
