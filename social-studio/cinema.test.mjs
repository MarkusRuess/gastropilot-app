import {test} from 'node:test';
import assert from 'node:assert/strict';
import {BRANDS,createPlan} from './cinema-core.mjs';
test('every brand and duration has contiguous timed shots',()=>{
 for(const brand of Object.keys(BRANDS))for(const duration of [15,30,45,60])for(const mode of ['commercial','fiction']){
 const p=createPlan({brand,duration,mode,brief:'Test'});
 assert.equal(p.brand,brand);assert.equal(p.shots[0].start,0);
 assert.equal(p.shots.at(-1).end,duration);
 p.shots.forEach((s,i)=>{assert.ok(s.length>0);assert.equal(s.end-s.start,s.length);assert.equal(s.number,i+1);if(i)assert.equal(s.start,p.shots[i-1].end)});
 }
});
test('fiction at 15 seconds includes two speaker angles and cliffhanger',()=>{
 const p=createPlan({brand:'dynastie',mode:'fiction',duration:15,brief:'Zwei Personen streiten.',cast:'Nora und Alexander'});
 assert.deepEqual(p.shots.map(s=>s.title),['Konflikt','Gegenspiel','Cliffhanger']);assert.ok(p.master.includes('Nora und Alexander'));assert.ok(p.master.includes('Baden bei Wien'));assert.ok(p.master.includes('maximal ein Auftrag'));
});
test('validates input and carries approved product reference',()=>{
 assert.throws(()=>createPlan({duration:30,brief:' '}));assert.throws(()=>createPlan({duration:99,brief:'Foto'}));
 const p=createPlan({brand:'judith',duration:30,brief:'Torte',reference:'Creme und Himbeeren',cta:'Anfragen',frame:'16:9'});
 assert.equal(p.frame,'16:9');assert.ok(p.shots[0].prompt.includes('Creme und Himbeeren'));assert.equal(p.CTA,'Anfragen');
});
test('brand and frame do not trust unknown values',()=>{
 const p=createPlan({brand:'__proto__',frame:'oops',duration:30,brief:'Ort'});
 assert.equal(p.brand,'markus');assert.equal(p.frame,'9:16');
});
