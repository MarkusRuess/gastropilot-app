import {test} from 'node:test';
import assert from 'node:assert/strict';
import {BRANDS,createPlan} from './cinema-core.mjs';
import {MODELS,prepareGrokVideoPlan} from './grok-video-preflight.mjs';
const plan=(duration=60,brand='dynastie')=>createPlan({duration,brand,mode:'fiction',brief:'Synthetischer Test ohne echte Fotos oder Personen.'});
test('default only plans one key shot; permanently blocked and USD estimate',()=>{
 const r=prepareGrokVideoPlan(plan());
 assert.equal(r.status,'BLOCKED');
 assert.equal(r.executable,false);
 assert.equal(r.currency,'USD');
 assert.equal(r.clipsPerProject,1);
 assert.equal(r.secondsPerProject,10);
 assert.equal(r.generatedSecondsPerProject,10);
 assert.equal(r.costCentsPerProject,30);
 assert.equal(r.requests.length,1);
 assert.equal(r.requests[0].draft.duration,10);
 assert.equal(r.requests[0].draft.aspect_ratio,'9:16');
 assert.equal(r.requests[0].draft.generate_audio,true);
 assert.equal(r.requests[0].imageInput,'none');
 assert.equal(r.blockers.length,3);
});
test('both current price lists and image fees are exact integer cents',()=>{
 for(const [model,expected] of [
  ['grok-imagine-video-1.5-lite',[120,180,840]],
  ['grok-imagine-video-1.5',[480,840,1500]]
 ])for(const [i,resolution]of ['480p','720p','1080p'].entries()){
  const r=prepareGrokVideoPlan(plan(),{model,resolution,scope:'all',attempts:2,withImage:true,projects:30});
  assert.equal(r.generatedSecondsPerProject,120);
  assert.equal(r.imageInputsPerProject,12);
  assert.equal(r.costCentsPerProject,2*expected[i]+12);
  assert.equal(r.costCentsForProjects,(2*expected[i]+12)*30);
  assert.equal(r.requests.every(q=>q.imageInput==='required-not-attached'&&q.draft.aspect_ratio===undefined),true);
 }
 assert.equal(MODELS['grok-imagine-video-1.5'].imageCents,1);
});
test('all brands and durations preserve separate, contiguous clips within API limits',()=>{
 for(const brand of Object.keys(BRANDS))for(const duration of [15,30,45,60]){
  const p=plan(duration,brand);const r=prepareGrokVideoPlan(p,{scope:'all'});
  assert.equal(r.brand,brand);assert.equal(r.planDuration,duration);
  assert.equal(r.secondsPerProject,duration);
  assert.equal(r.requests.every(q=>q.draft.duration>=1&&q.draft.duration<=15),true);
  assert.equal(r.requests.map(q=>q.draft.duration).reduce((a,b)=>a+b),duration);
  assert.equal(r.costCentsPerProject,3*duration);
 }
});
test('rejects unknown models, invalid resolution, hidden retries and unbounded numbers',()=>{
 for(const options of [
 {model:'__proto__'},{model:'unused'},{resolution:'4k'},{scope:'all-plus'},{attempts:0},{attempts:4},{attempts:1.5},{attempts:'2'},{attempts:Infinity},{projects:0},{projects:63},{projects:NaN},{withImage:'true'}
 ])assert.throws(()=>prepareGrokVideoPlan(plan(),options));
});
test('rejects malformed or out-of-range shots instead of underestimating costs',()=>{
 for(const mutation of [
  p=>p.shots[0].length=16,p=>p.shots[0].length=0,p=>p.shots[0].number=2,p=>p.shots[0].prompt='',p=>p.shots[0].end=1,
  p=>p.shots.pop(),p=>p.shots[0].start=3,p=>p.brand='__proto__',p=>p.frame='weird'
 ]){const p=plan();mutation(p);assert.throws(()=>prepareGrokVideoPlan(p));}
});
test('credentials and override fields cannot enable a request or escape the offline draft',()=>{
 const r=prepareGrokVideoPlan(plan(),{apiKey:'never-read-this',budgetApproved:true,endpoint:'https://example.invalid',status:'READY',executable:true});
 assert.equal(r.executable,false);assert.equal(r.status,'BLOCKED');
 assert.doesNotMatch(JSON.stringify(r),/never-read-this|example\.invalid|budgetApproved/);
});
