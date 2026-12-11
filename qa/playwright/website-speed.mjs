import {chromium,devices} from 'playwright';
import {appendFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';

export const sites=[
 ['Judith und die Torten','https://judithwalli.at/'],
 ['Judith · Hochzeitstorten','https://judithwalli.at/hochzeitstorten-wien-niederoesterreich/'],
 ['Das Friedrich','https://dasfriedrich.at/'],
 ['Friedrich · Brötchen bestellen','https://dasfriedrich.at/broetchen-bestellen/'],
 ['Friedrich Park','https://friedrichpark.at/'],
 ['Markus Ruess','https://markusruess.at/'],
 ['Genusswelt Baden','https://genussweltbaden.at/'],
];
const valid=new Set(sites.map(([,url])=>url));
export const canMeasure=url=>valid.has(url);
const metric=n=>typeof n==='number'&&Number.isFinite(n)&&n>=0?n:null;
export function parsePsi(doc){
 const lh=doc?.lighthouseResult;
 const score=metric(lh?.categories?.performance?.score);
 if(score===null||score>1||lh?.runtimeError||lh?.configSettings?.formFactor!=='mobile')return null;
 const n=id=>metric(lh.audits?.[id]?.numericValue);
 return {source:'Google PageSpeed · Lighthouse',score:Math.round(100*score),lcp:n('largest-contentful-paint'),
   cls:n('cumulative-layout-shift'),fcp:n('first-contentful-paint'),bytes:n('total-byte-weight')};
}
export function findLargestWindow(shifts){
 let start=-Infinity,last=-Infinity,sum=0,best=0;
 for(const {at,value} of shifts){
   if(at-last>1000||at-start>5000){start=at;sum=0;}
   sum+=value;last=at;best=Math.max(best,sum);
 }
 return best;
}
export async function pageSpeed(url,{key,fetcher=fetch}={}){
 if(!valid.has(url))throw Error('URL outside the verified company portfolio');
 if(!key)return {fallback:'kein Google-API-Schlüssel hinterlegt'};
 const u=new URL('https://www.googleapis.com/pagespeedonline/v5/runPagespeed');
 u.search=new URLSearchParams({url,strategy:'MOBILE',category:'PERFORMANCE',key}).toString();
 try{
   const r=await fetcher(u,{signal:AbortSignal.timeout(24000),redirect:'error'});
   if(!r.ok)return {fallback:'Google-API HTTP '+r.status};
   return parsePsi(await r.json())??{fallback:'kein verwertbarer Google-Test'};
 }catch{return {fallback:'Google-Test nicht erreichbar'};}
}
async function browserLab(browser,url){
 const {defaultBrowserType,...mobile}=devices['Pixel 7'];
 const ctx=await browser.newContext({...mobile,serviceWorkers:'block'});
 try{
  const page=await ctx.newPage(), dev=await ctx.newCDPSession(page);
  await dev.send('Network.enable');
  await dev.send('Network.emulateNetworkConditions',{offline:false,latency:150,downloadThroughput:200000,uploadThroughput:93750,connectionType:'cellular4g'});
  await dev.send('Emulation.setCPUThrottlingRate',{rate:4});
  await page.addInitScript(()=>{
    const m={lcp:null,shifts:[]};
    Object.defineProperty(window,'__labMetrics',{value:m});
    try{new PerformanceObserver(list=>{for(const r of list.getEntries())m.lcp=r.startTime;}).observe({type:'largest-contentful-paint',buffered:true});}catch{}
    try{new PerformanceObserver(list=>{for(const r of list.getEntries())if(!r.hadRecentInput)m.shifts.push({at:r.startTime,value:r.value});}).observe({type:'layout-shift',buffered:true});}catch{}
  });
  const res=await page.goto(url,{waitUntil:'domcontentloaded',timeout:17000});
  if(!res?.ok())return {source:'Chromium-Labortest',error:'HTTP '+(res?.status()??'unbekannt')};
  if(new URL(page.url()).hostname.replace(/^www\./,'')!==new URL(url).hostname)return {source:'Chromium-Labortest',error:'Weiterleitung auf andere Domain'};
  await page.waitForTimeout(6000); // Fixed mobile observation window, not a complete user visit.
  const m=await page.evaluate(()=>{
    const nav=performance.getEntriesByType('navigation')[0];
    const paint=performance.getEntriesByName('first-contentful-paint')[0];
    return {fcp:paint?.startTime??null,lcp:window.__labMetrics.lcp,shifts:window.__labMetrics.shifts,
      bytes:[nav,...performance.getEntriesByType('resource')].filter(Boolean).reduce((n,r)=>n+(r.transferSize||0),0)};
  });
  return {source:'Chromium-Labortest',score:null,fcp:metric(m.fcp),lcp:metric(m.lcp),cls:findLargestWindow(m.shifts),bytes:metric(m.bytes)};
 }catch(e){return {source:'Chromium-Labortest',error:e?.name==='TimeoutError'?'Seitenstart über 17 s':(e?.message?.match(/net::([A-Z_]+)/)?.[1]??'Browser-Test nicht abgeschlossen')};}
 finally{await ctx.close();}
}
export function report(results){
 const seconds=x=>x==null?'–':(x/1000).toFixed(2)+' s';
 const num=x=>x==null?'–':x.toFixed(3);
 const lines=['## Mobiler Geschwindigkeitscheck','',
 '| Seite | Messung | Score | FCP | LCP | CLS |','|---|---|---:|---:|---:|---:|',
 ...results.map(({label,url,m})=>`| [${label}](${url}) | ${m.source}${m.error?' · '+m.error:''} | ${m.score??'–'} | ${seconds(m.fcp)} | ${seconds(m.lcp)} | ${num(m.cls)} |`),
 '', 'Laborwerte unter simulierten Mobilbedingungen; keine echten Besucherdaten. Ohne Google-Schlüssel bzw. bei Google-Ausfall kein PageSpeed-Score im Ersatztest. Der Ersatztest beobachtet nach dem Seitenstart 6 Sekunden. Keine Inhalte, Anzeigen oder Einstellungen werden geändert.'];
 return lines.join('\n');
}
async function main(){
 const chosen=process.argv.slice(2);
 if(chosen.some(x=>!valid.has(x)))throw Error('Nur bekannte Unternehmensseiten sind erlaubt.');
 const targets=chosen.length?sites.filter(([,url])=>chosen.includes(url)):sites;
 const key=process.env.GOOGLE_PAGESPEED_API_KEY?.trim();
 let browser=null;
 try{
  const results=[];
  for(const [label,url] of targets){
   let m=await pageSpeed(url,{key});
   if(m.fallback){
    browser??=await chromium.launch({executablePath:process.env.WEBSITE_SPEED_CHROMIUM||undefined});
    m=await browserLab(browser,url);
   }
   results.push({label,url,m});
  }
  const md=report(results);
  console.log(md);
  if(process.env.GITHUB_STEP_SUMMARY)await appendFile(process.env.GITHUB_STEP_SUMMARY,md+'\n');
  if(results.every(v=>v.m.error))process.exitCode=1;
 }finally{await browser?.close();}
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url)await main();
