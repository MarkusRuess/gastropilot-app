import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

export const publicBrandHosts = {
  judith: ['judithwalli.at', 'www.judithwalli.at'],
  friedrich: ['dasfriedrich.at', 'www.dasfriedrich.at'],
  markus: ['markusruess.at', 'www.markusruess.at'],
  genusswelt: ['genussweltbaden.at', 'www.genussweltbaden.at'],
};

export function allowedPublicPage(name, url) {
  try {
    const u = new URL(url);
    return u.protocol === 'https:' &&
      (publicBrandHosts[name] || []).includes(u.hostname) &&
      u.pathname === '/' && !u.username && !u.password;
  } catch { return false; }
}

const levels = { pass: 1, warn: .5, fail: 0 };
export function scoreVisualChecks(checks) {
  const evaluated = checks.filter(c => Object.hasOwn(levels, c.state));
  const weight = evaluated.reduce((n, c) => n + c.weight, 0);
  return weight ? Math.round(100 * evaluated.reduce((n,c) => n+c.weight*levels[c.state], 0)/weight) : null;
}

function check(id, label, weight, state, evidence, recommendation) {
  return { id, label, weight, state, evidence, recommendation };
}

export function assessVisualMetrics(first, second, mobile) {
  const views = [first, second].filter(Boolean);
  if (!views.length) return [];
  const sum = k => views.reduce((n,v)=>n+(v[k] || 0),0);
  const max = k => Math.max(...views.map(v=>v[k]||0));
  const checks = [];
  const overflow = max('overflow');
  checks.push(check('overflow','Horizontales Überlaufen',22,overflow>2?'fail':'pass',overflow+' px','Breite und Grid/Slider auf kleinen Geräten begrenzen.'));
  const h1 = first.h1Count;
  checks.push(check('h1','Hauptüberschrift',12,h1===1?'pass':h1===0?'fail':'warn',h1+' sichtbare H1 im Dokument','Eine eindeutige H1 mit Angebot und Ort verwenden.'));
  const images = sum('eligibleImages');
  const broken = sum('brokenImages');
  checks.push(check('images','Bilder im geprüften Bereich',18,!images?'unknown':broken?'fail':'pass',broken+' defekt / '+images+' geprüfte Bildvorkommen','Defekte Bild-URLs, Lazy Loading und Bildoptimierung prüfen.'));
  const text = sum('textSamples');
  const small = sum('smallText');
  const tinyRatio = text ? small/text : null;
  checks.push(check('readability','Lesbare Schriftgrößen',16,!text?'unknown':tinyRatio>.25?'fail':tinyRatio>.10?'warn':'pass',small+' unter '+(mobile?14:13)+' px / '+text+' Textstichproben','Wichtige Texte, Preise und Schaltflächen lesbar setzen; kleine Metadaten gesondert bewerten.'));
  const targets = sum('actionSamples');
  const short = sum('smallTargets');
  const smallRatio = targets ? short/targets : null;
  checks.push(check('targets','Handy-Bedienflächen',14,!mobile||!targets?'unknown':smallRatio>.30?'fail':smallRatio>.10?'warn':'pass',short+' kleine Zielbereiche / '+targets+' Stichproben','Wichtige Angebots- und Bestellbuttons mit mindestens 44 px Höhe gestalten.'));
  const blocked = sum('occludedActions');
  checks.push(check('occlusion','Verdeckte Schaltflächen',18,!targets?'unknown':blocked>=3?'fail':blocked?'warn':'pass',blocked+' von '+targets+' sichtbaren Aktionsstichproben verdeckt','Schwebende Warenkörbe, Cookiebanner und feste Buttons auf Überlagerungen prüfen.'));
  return checks;
}

export async function collectViewport(page, mobile) {
  return page.evaluate(({mobile}) => {
    const width=innerWidth,height=innerHeight;
    const rect = el=>el.getBoundingClientRect();
    function shown(el) {
      const r=rect(el); if(r.width<=0||r.height<=0) return false;
      const s=getComputedStyle(el);
      return s.visibility!=='hidden'&&s.display!=='none'&&s.opacity!=='0';
    }
    function inView(el) {
      const r=rect(el); return shown(el)&&r.bottom>0&&r.top<height&&r.right>0&&r.left<width;
    }
    const clean = s => (s||'').replace(/\s+/g,' ').trim().slice(0,100);
    const images=[...document.querySelectorAll('img')].filter(i=>inView(i)&&((rect(i).width>=45&&rect(i).height>=45)||(i.complete&&i.naturalWidth===0&&Boolean(i.getAttribute('src')||i.currentSrc))));
    const usable=images.filter(i=>i.complete && !i.currentSrc.startsWith('data:image/svg+xml'));
    const imgErrors = usable.filter(i=>i.naturalWidth===0).map(i=>clean(i.alt)||'Bild ohne Beschreibung');
    const text=[...document.querySelectorAll('h1,h2,h3,h4,p,li,label,button,a')].filter(el=>inView(el)&&clean(el.innerText).length>=8&&!el.querySelector('p,h1,h2,h3,h4,li')).slice(0,120);
    const small=text.filter(el=>parseFloat(getComputedStyle(el).fontSize)<(mobile?14:13));
    // Exclude inline prose links and menu items; evaluate visible button-like controls only.
    const allActions=[...document.querySelectorAll('button,a[href], [role="button"],input[type="submit"]')].filter(el=>{
      if(!inView(el)||el.closest('nav[aria-label="Schnell anfragen und bestellen"]')===null&&el.closest('header nav, footer nav'))return false;
      const r=rect(el),s=getComputedStyle(el);
      return (el.tagName==='BUTTON'||el.matches('[role="button"],input[type="submit"]')||s.display==='inline-block'||s.display==='flex'||s.display==='inline-flex')&&r.width>=24&&clean(el.innerText||el.getAttribute('aria-label')||el.value).length>0;
    }).slice(0,80);
    const smallTargets=allActions.filter(el=>{const r=rect(el);return r.width<44||r.height<44;});
    const obscured=allActions.filter(el=>{
      const r=rect(el);
      // Avoid viewport-clipping false positives. Check the center and both horizontal thirds.
      if(r.left<0||r.right>width||r.top<0||r.bottom>height) return false;
      const y=(r.top+r.bottom)/2, points=[.25,.5,.75].map(t=>r.left+r.width*t);
      return points.filter(x=>{const hit=document.elementFromPoint(x,y);return hit && hit!==el&&!el.contains(hit);}).length>=2;
    });
    const h1s=[...document.querySelectorAll('h1')].filter(shown);
    return {
      viewport:{width,height},scrollY:Math.round(scrollY),overflow:Math.max(0,document.documentElement.scrollWidth-document.documentElement.clientWidth),
      h1Count:h1s.length,h1Examples:h1s.slice(0,3).map(e=>clean(e.innerText)),
      eligibleImages:usable.length,brokenImages:imgErrors.length,brokenImageExamples:imgErrors.slice(0,5),lazyOrPendingImages:images.length-usable.length,
      textSamples:text.length,smallText:small.length,smallTextExamples:small.slice(0,5).map(e=>({text:clean(e.innerText),font:getComputedStyle(e).fontSize})),
      actionSamples:allActions.length,smallTargets:smallTargets.length,smallTargetExamples:smallTargets.slice(0,5).map(e=>({text:clean(e.innerText||e.getAttribute('aria-label')),height:Math.round(rect(e).height),width:Math.round(rect(e).width)})),
      occludedActions:obscured.length,occludedExamples:obscured.slice(0,5).map(e=>clean(e.innerText||e.getAttribute('aria-label'))),
    };
  },{mobile});
}

export const premiumReviewRubric = [
  'Bildsprache (0–5): authentische, hochwertige Produktbilder, einheitliche Lichtstimmung und passende Ausschnitte; keine künstlich wirkenden Motive.',
  'Typografie (0–5): ruhige Hierarchie, lesbare Größen, wenige stimmige Schriftarten; Preise nicht verstecken.',
  'Layout (0–5): großzügiger, gezielter Weißraum; einheitliche Karten und Abstände; keine visuellen Ablenkungen.',
  'Marke & Zeitgeist (0–5): zeitgemäßer, edler Auftritt statt Trendkopie; Farben, Formen und Ton passen zur tatsächlichen Premium-Positionierung.',
  'Verkaufsführung (0–5): innert weniger Sekunden ist klar, was angeboten wird, was der nächste Schritt kostet bzw. wo angefragt wird; starke Fotos vor langen Erklärungen.',
  'Mobilqualität (0–5): Angebot auch auf kleinem Handy einfach erfassbar; Bestellbuttons, Warenkorb und Navigation überdecken sich nicht.',
];

export async function captureVisualReview(page,{name,project,mobile,output='visual-review'}={}) {
  if(!allowedPublicPage(name,page.url())) return { skipped:true, reason:'Nicht freigegebene öffentliche Startseiten-URL.' };
  const id=name+'-'+project;
  await mkdir(output,{recursive:true});
  // Bounded wait: do not hang on third-party content.
  await page.evaluate(()=>Promise.race([document.fonts?.ready || Promise.resolve(),new Promise(r=>setTimeout(r,1500))]));
  const first=await collectViewport(page,mobile);
  await page.screenshot({path:join(output,id+'-start.png'),fullPage:false,animations:'disabled',timeout:8000});
  let second=null;
  const scrollDistance=await page.evaluate(()=>Math.max(0,Math.min(innerHeight*2,document.documentElement.scrollHeight-innerHeight)));
  if(scrollDistance>100){
    await page.evaluate(y=>window.scrollTo(0,y),scrollDistance);
    await page.waitForTimeout(350); // Allow lazy-loaded photos to settle before measuring.
    second=await collectViewport(page,mobile);
    await page.screenshot({path:join(output,id+'-angebot.png'),fullPage:false,animations:'disabled',timeout:8000});
    await page.evaluate(()=>window.scrollTo(0,0));
  }
  const checks=assessVisualMetrics(first,second,mobile);
  const report={site:name,project,url:page.url().split('?')[0],checkedAt:new Date().toISOString(),technicalVisualScore:scoreVisualChecks(checks),measuredChecks:checks.filter(c=>c.state!=='unknown').length,totalChecks:checks.length,note:'Technische Stichproben, keine ästhetische KI-Bewertung und kein WCAG-Volltest. Ungeprüfte Bereiche sind unbekannt. Fotos und Gestaltung benötigen Sichtprüfung.',checks,first,second,manualPremiumReview:{status:'ausstehend',rubric:premiumReviewRubric},screenshots:[id+'-start.png',...(second?[id+'-angebot.png']:[])]};
  await writeFile(join(output,id+'.json'),JSON.stringify(report,null,2));
  console.log('[VISUELL]',name,project,report.technicalVisualScore??'unbekannt','/100 technische Stichprobe;',checks.filter(c=>c.state==='warn'||c.state==='fail').map(c=>c.label+': '+c.evidence).join('; ')||'keine gemessenen Auffälligkeiten');
  return report;
}
