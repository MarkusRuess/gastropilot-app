import test from 'node:test';
import assert from 'node:assert/strict';
import {performanceRows,brandKey,BRANDS} from './core.mjs';
const p='2026-12-26T18:00+01:00', m='2026-12-27T18:00+01:00';
const row=(id,views,click,actions,avg='8',dur='15',meas=m,platform='Instagram',goal='Anfrage')=>[id,platform,p,meas,views,click,goal,actions,avg,dur,'Hook'].join(';');
test('unbekannt, echte Null, invalide Zahl und doppelte Messung trennen',()=>{
 const r=performanceRows([row('A','1000','20','5'),row('B','200','10','3'),row('C','300','9','0'),row('D','','',''),row('E','x','1','1'),row('A','1000','20','5')].join('\n'));
 assert.equal(r.rows.length,4);assert.equal(r.errors.length,2);
 assert.equal(r.rows.find(x=>x.id==='D').actionRate,null);assert.equal(r.rows.find(x=>x.id==='C').actions,0);
});
test('nur gleiche Plattform, Ziel, Zeitfenster und mindestens drei Beiträge vergleichen',()=>{
 const r=performanceRows([row('A','1000','20','5'),row('B','200','10','3'),row('C','300','9','0'),row('Other','100','5','40','8','15',m,'Facebook'),row('Tiny','10','1','10')].join('\n'));
 assert.equal(r.comparisons.length,1);assert.equal(r.comparisons[0].top.id,'B');assert.equal(r.comparisons[0].count,3);
 assert.equal(r.rows.find(x=>x.id==='A').actionRate,.5);
});
test('Messalter aus Zeitstempeln ableiten',()=>{
 assert.equal(performanceRows(row('W','100','3','2','25','15','2027-01-02T18:00+01:00')).rows[0].stage,'7 Tage');
 assert.equal(performanceRows(row('X','100','3','2','1','15','2026-12-26T19:00+01:00')).rows[0].stage,'Anderer Zeitpunkt');
 assert.equal(performanceRows(row('X','100','3','2','1','0')).errors.length,1);
});
test('Marken bleiben getrennt',()=>{assert.equal(brandKey('mira'),'mira');assert.equal(brandKey('park'),'park');assert.equal(brandKey('dynastie'),'dynastie');assert.equal(Object.keys(BRANDS).length,6)});
