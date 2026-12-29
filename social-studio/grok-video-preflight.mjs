/**
 * Grok Imagine cost/shape preflight — offline only. No credentials, storage,
 * fetch, transport, or start operation. Browser CSP remains connect-src 'none'.
 * Figures are USD cents, checked against provider model docs 2026-12-29.
 */
import {BRANDS} from './cinema-core.mjs';
export const PRICE_CHECKED='2026-12-29';
export const MODELS=Object.freeze({
 'grok-imagine-video-1.5-lite':Object.freeze({
   label:'Lite', centsPerSecond:Object.freeze({'480p':2,'720p':3,'1080p':14}),
   imageCents:1, source:'https://docs.grok.com/developers/models/grok-imagine-video-1.5-lite',
   note:'1080p aus 720p hochskaliert; keine frei wählbare Referenzstimme.'
 }),
 'grok-imagine-video-1.5':Object.freeze({
   label:'Standard', centsPerSecond:Object.freeze({'480p':8,'720p':14,'1080p':25}),
   imageCents:1, source:'https://docs.grok.com/developers/models/grok-imagine-video-1.5',
   note:'Natives 1080p bei Text/Bild-zu-Video. Mehrfachreferenzen und Preset-Stimmen sind separate, hier nicht unterstützte Modi.'
 })
});
const ranges=[15,30,45,60];
const isInteger=(v,lo,hi)=>Number.isInteger(v)&&v>=lo&&v<=hi;
export function prepareGrokVideoPlan(plan, options={}){
 if(!plan||!Object.hasOwn(BRANDS,plan.brand)||!ranges.includes(plan.duration)||!['9:16','16:9'].includes(plan.frame)||!Array.isArray(plan.shots)||!isInteger(plan.shots.length,1,6))
 throw new Error('Zuerst einen gültigen Regieplan erstellen.');
 let start=0;
 for(const [i,s] of plan.shots.entries()){
  if(!s||s.number!==i+1||s.start!==start||!isInteger(s.length,1,15)||s.end!==s.start+s.length||typeof s.prompt!=='string'||!s.prompt.trim()||s.prompt.length>5000)
   throw new Error('Ungültige Einzeleinstellung: je Clip 1 bis 15 Sekunden.');
  start=s.end;
 }
 if(start!==plan.duration)throw new Error('Die geplanten Einstellungen ergeben nicht die Filmlänge.');
 const {model='grok-imagine-video-1.5-lite',resolution='720p',scope='key',attempts=1,withImage=false,projects=1}=options;
 if(!Object.hasOwn(MODELS,model))throw new Error('Unbekanntes Grok-Modell.');
 const price=MODELS[model];
 if(!Object.hasOwn(price.centsPerSecond,resolution)||!['key','all'].includes(scope)||!isInteger(attempts,1,3)||typeof withImage!=='boolean'||!isInteger(projects,1,62))
   throw new Error('Bitte gültige Planwerte wählen.');
 const selected=scope==='key'?plan.shots.slice(0,1):plan.shots;
 const requests=selected.map(s=>{
   const costCents=s.length*price.centsPerSecond[resolution]+(withImage?price.imageCents:0);
   // API shape only for a complete text-only draft. A planned image must be
   // resolved by a future authorized server; no photo bytes or URLs are exposed.
   return {
    shot:s.number,title:s.title,estimatedCentsPerAttempt:costCents,
    draft:{model,prompt:s.prompt,duration:s.length,resolution,
      ...(withImage?{}:{aspect_ratio:plan.frame}),generate_audio:true},
    imageInput:withImage?'required-not-attached':'none',
   };
 });
 const secondsPerProject=selected.reduce((sum,s)=>sum+s.length,0);
 const costCentsPerProject=requests.reduce((sum,r)=>sum+r.estimatedCentsPerAttempt,0)*attempts;
 return {
   schema:'gastropilot-cinema-grok-draft-v1',status:'BLOCKED',executable:false,
   blockers:['API-Zugang noch nicht geprüft','Serverseitige atomare Kostenreservierung fehlt','Gesonderte Kostenfreigabe fehlt'],
   brand:plan.brand,model,resolution,scope,attempts,withImage,projects,planDuration:plan.duration,
   clipsPerProject:requests.length,secondsPerProject,generatedSecondsPerProject:secondsPerProject*attempts,
   imageInputsPerProject:withImage?requests.length*attempts:0,
   costCentsPerProject,costCentsForProjects:costCentsPerProject*projects,currency:'USD',
   rateCentsPerSecond:price.centsPerSecond[resolution],rateCentsPerInputImage:price.imageCents,
   priceChecked:PRICE_CHECKED,priceSource:price.source,modelNote:price.note,requests
 };
}
