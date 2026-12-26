import { mkdir, readdir, readFile, writeFile, appendFile } from 'node:fs/promises';
import { join } from 'node:path';
import { publicBrandHosts, premiumReviewRubric } from './visual-review.mjs';

const escape = s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const safeShot = s=>/^[a-z-]+-(desktop|mobile|webkit)-(start|angebot)\.png$/.test(s)?s:null;
const names={judith:'Judith und die Torten',friedrich:'Das Friedrich',markus:'Markus Ruess',genusswelt:'Genusswelt Baden'};
const dir=process.argv[2]||'visual-review';
await mkdir(dir,{recursive:true});
const reports=[];
for(const name of Object.keys(publicBrandHosts))for(const project of ['desktop','mobile','webkit']){
  try{const r=JSON.parse(await readFile(join(dir,name+'-'+project+'.json'),'utf8'));reports.push({site:name,project,...r});}
  catch{reports.push({site:name,project,error:'Keine Messung vorhanden.'});}
}
const status=c=>({pass:'OK',warn:'Prüfen',fail:'Fehler',unknown:'Unbewertet'}[c]||'Unbekannt');
const cards=reports.map(r=>`<article><h2>${escape(names[r.site])} · ${escape(r.project)}</h2>${r.error?`<p class="bad">${escape(r.error)}</p>`:`<div class="score">${escape(r.technicalVisualScore??'—')}<small> / 100 technische Stichprobe · ${escape(r.measuredChecks)}/${escape(r.totalChecks)} Kriterien bewertet</small></div><div class="images">${(r.screenshots||[]).map(safeShot).filter(Boolean).map(s=>`<figure><img src="${escape(s)}" alt="${escape(s)}"><figcaption>${s.includes('angebot')?'Weiter unten':'Erster Bildschirm'}</figcaption></figure>`).join('')}</div><ul>${(r.checks||[]).map(c=>`<li><strong class="${escape(c.state)}">${escape(status(c.state))}</strong> · ${escape(c.label)}: ${escape(c.evidence)} ${c.state==='warn'||c.state==='fail'?'<br>'+escape(c.recommendation):''}</li>`).join('')}</ul>`}</article>`).join('');
const html=`<!doctype html><html lang="de"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Website-Qualität · GastroPilot</title><style>body{font:16px/1.5 system-ui;background:#f7f5f4;color:#302b29;margin:0}main{max-width:1180px;padding:24px;margin:auto}h1{font-size:clamp(28px,5vw,45px)}h2{font-size:20px}.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,360px),1fr));gap:18px}article{border:1px solid #e6ddd8;border-radius:12px;padding:18px;background:white;min-width:0}.score{font-size:32px;font-weight:700;color:#673e51}.score small{font-size:12px;font-weight:400;color:#746764;display:block}.images{display:flex;gap:12px;flex-wrap:wrap}figure{margin:0;flex:1;min-width:120px}img{width:100%;height:auto;border:1px solid #ded5d2;border-radius:6px}figcaption{font-size:12px}ul{padding-left:17px}.pass{color:#246743}.warn{color:#9a640a}.bad,.fail{color:#a63b45}.unknown{color:#85746c}.manual{background:#fff5f0;padding:16px;border-radius:12px;margin:18px 0}</style></head><body><main><h1>Website-Qualitätscheck</h1><p>Technische Messungen und echte Screenshots. Keine automatische Design-, Trend- oder WCAG-Gesamtbewertung. Jede Website erhält zusätzlich eine menschliche Premium-Sichtprüfung.</p><div class="manual"><h2>Premium-Review · noch zu bewerten</h2><ul>${premiumReviewRubric.map(s=>'<li>'+escape(s)+'</li>').join('')}</ul></div><div class="grid">${cards}</div></main></body></html>`;
await writeFile(join(dir,'index.html'),html);
const md=['## Visuelle Website-Stichprobe','Technische Signale, kein ästhetisches Urteil. Screenshots und Details: Artefakt **website-visual-review**.','','| Website | Ansicht | Messwert | Abdeckung | Auffälligkeiten |','|---|---|---|---|---|',...reports.map(r=>`| ${names[r.site]} | ${r.project} | ${r.error?'nicht verfügbar':(r.technicalVisualScore??'—')+'/100'} | ${r.error?'—':r.measuredChecks+'/'+r.totalChecks} | ${r.error?'Keine Messung':(r.checks||[]).filter(c=>c.state==='fail'||c.state==='warn').map(c=>c.label).join(', ')||'Keine gemessenen'} |`),'','**Premium-Sichtprüfung:** noch ausstehend; nach Screenshot beurteilen: Bildsprache, Typografie, Layout, aktuelle Markenwirkung, Verkaufsführung und Mobilqualität.'];
await writeFile(join(dir,'summary.md'),md.join('\n')+'\n');
if(process.env.GITHUB_STEP_SUMMARY)await appendFile(process.env.GITHUB_STEP_SUMMARY,md.join('\n')+'\n');
console.log(md.join('\n'));
