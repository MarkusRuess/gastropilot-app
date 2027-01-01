import {test} from 'node:test';
import assert from 'node:assert/strict';
import {friedrichPlanSteps,monthlyRevenueTarget} from '../business-overview.js';
test('bestehende Planstufen bleiben exakt unverändert und erreichen 70k',()=>{
 const rows=friedrichPlanSteps(40000);
 assert.deepEqual(rows.slice(0,5).map(x=>x.slice(0,2)),[[35000,-1446],[40000,1736],[45000,4918],[50000,8100],[55000,11282]]);
 assert.deepEqual(rows.slice(5).map(x=>x.slice(0,2)),[[60000,14464],[65000,17646],[70000,20828]]);
});
test('67.616,30 erreicht 65k und zeigt 70k',()=>{
 const gross=67616.30, rows=friedrichPlanSteps(gross);
 assert.equal(rows.filter(x=>x[0]<=gross).at(-1)[0],65000);
 assert.equal(rows.at(-1)[0],70000);
});
test('höhere Beträge erreichen richtige Stufe inklusive nächster Stufe',()=>{
 for(const gross of [70000,77500,90001,94324,156000,1000000]){
  const rows=friedrichPlanSteps(gross);
  assert.equal(rows.filter(x=>x[0]<=gross).at(-1)[0],Math.floor(gross/5000)*5000);
  assert.equal(rows.at(-1)[0],(Math.floor(gross/5000)+1)*5000);
  assert.ok(rows.length<=14);
 }
});
test('ungültige Werte und Monatsziele bleiben sicher',()=>{
 for(const gross of [null,undefined,NaN,Infinity,-100,0])assert.equal(friedrichPlanSteps(gross).at(-1)[0],70000);
 assert.equal(monthlyRevenueTarget('2026-12',false),65000);
 assert.equal(monthlyRevenueTarget('2027-01',false),55000);
 assert.equal(monthlyRevenueTarget('2026-12',true),60000);
});
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
test('kombinierte Startseite rendert Dezember-Stufen und trennt Judith und Ist-Buchhaltung',async()=>{
 const source=readFileSync(new URL('../index.html',import.meta.url),'utf8');
 const body=source.slice(source.indexOf('async function updateCombinedManagementHome(){'),source.indexOf('async function loadLedgerComparison(){'));
 const makeCard=(name,gross)=>({querySelector:selector=>selector==='h2'?{textContent:name}:{dataset:{exactGross:String(gross)}}});
 const map={
  combinedManagementHome:{},businessHome:{classList:{contains:()=>false}},homeMonth:{value:'2026-12'},
  homeCards:{querySelectorAll:()=>[makeCard('Das Friedrich',67616.30),makeCard('Judith',54000)]},
  combinedManagementRevenue:{},combinedManagementCosts:{},combinedManagementResult:{},homeFriedrichBrief:{},homeJudithBrief:{},
 };
 const globals={E:id=>map[id],EUR:n=>new Intl.NumberFormat('de-AT',{style:'currency',currency:'EUR'}).format(n),friedrichPlanSteps,monthlyRevenueTarget,loadHomeFriedrichLedger:()=>{},loadHomeJudithLedger:()=>{},db:{from:()=>({select:()=>({in:()=>({eq:async()=>({data:[]})})})})},console};
 await runInNewContext(body+'\nupdateCombinedManagementHome()',globals);
 const html=map.homeFriedrichBrief.innerHTML;
 assert.match(html,/gp-f-plan-active[^>]* aria-current="true"><td>65[.\s]000 €<\/td><td>\+17[.\s]646 €/);
 assert.match(html,/<td>70[.\s]000 €<\/td>/);
 assert.match(html,/kein Ist-Gewinn/);
 assert.match(html,/67\.616,30/);
 assert.match(html,/104[^%]*%/);
 assert.doesNotMatch(map.homeJudithBrief.innerHTML,/gp-f-plan/);
 assert.match(map.homeJudithBrief.innerHTML,/gp-j-plan/);
 assert.equal(map.combinedManagementResult.textContent,'–');
});
