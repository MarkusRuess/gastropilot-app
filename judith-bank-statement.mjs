import {hashText,parseBankPages,readBankPages} from './friedrich-bank-pdf.mjs';
const accounts={
 a07b0db4c5eb365f42b0698bd9f6ce9e475cc80f2a4379159cd08390591b1bfe:'Volksbank',
 '00332f6798f188b9f8c52d83ed759b81c49a338a6ae9061294dfae667e0e56d9':'Raika',
};
const date=/\b\d{2}\.\d{2}\.\d{4}\b/g;
const accountHeader=/^(?:IBAN:\s*)+(AT(?:\s?\d){18})(?!\d)/i;

// Use the actual statement account field, not transfer counterparties whose memo can contain "IBAN:".
export async function parseJudithStatement(pages,{resolveAccount=async iban=>accounts[await hashText(iban)]}={}){
 const headers=[...new Set((pages[0]??[]).slice(0,25).map(l=>l.trim().match(accountHeader)?.[1]?.replace(/\s/g,'').toUpperCase()).filter(Boolean))];
 if(headers.length!==1)throw Error('Bankkonto im Auszug nicht eindeutig erkennbar.');
 const account=await resolveAccount(headers[0]);
 if(!['Volksbank','Raika'].includes(account))throw Error('Das Konto gehört nicht zum Judith-Bankimport.');
 const prepared=pages.map((lines,i)=>lines.map((raw,j)=>{
  let l=raw.trim();
  if(i===0&&j<25&&!accountHeader.test(l))l=l.replace(/\bIBAN:/gi,'Kontoreferenz:');
  // Numbered transaction rows and dated EUR-balance rows are left untouched.
  // Some payee memo lines start with just a reference date and have no value-date or EUR amount.
  const dated=/^\d{2}\.\d{2}\.\d{4}(?:\s|$)/.test(l);
  const looksLikeFooter=/^\d{2}\.\d{2}\.\d{4} \d{2}:\d{2} /.test(l);
  const dates=(l.match(date)||[]).length;
  if(dated&&!looksLikeFooter&&!/\bEUR\s*$/i.test(l)&&(dates===1||account==='Raika'&&!/[,.-]\d{2}\s*$/.test(l))) l='Vermerk: '+l;
  return l;
 }));
 return parseBankPages(prepared,{resolveAccount:async iban=>iban===headers[0]?account:undefined});
}

export async function readJudithStatement(pdf){
 return parseJudithStatement(await readBankPages(pdf));
}
