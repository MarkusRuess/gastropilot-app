import { test } from 'node:test';
import assert from 'node:assert/strict';
import { allowedPublicPage, assessVisualMetrics, scoreVisualChecks, premiumReviewRubric } from './visual-review.mjs';
const good={overflow:0,h1Count:1,eligibleImages:4,brokenImages:0,textSamples:15,smallText:0,actionSamples:4,smallTargets:0,occludedActions:0};
test('nur bekannte öffentliche HTTPS-Startseiten, keine Anmeldung oder Fremdseiten',()=>{
  assert.equal(allowedPublicPage('judith','https://judithwalli.at/'),true);
  assert.equal(allowedPublicPage('judith','https://www.judithwalli.at/'),true);
  for(const url of ['https://judithwalli.at/wp-admin/','https://judithwalli.at.konkurrenz.test/','http://judithwalli.at/','https://user:pass@judithwalli.at/','not a url'])assert.equal(allowedPublicPage('judith',url),false);
  assert.equal(allowedPublicPage('gastropilot','https://markusruess.github.io/gastropilot-app/'),false);
});
test('gute Messwerte, mobile Punktzahl 100; keine ästhetische Bewertung',()=>{
  const checks=assessVisualMetrics(good,good,true);
  assert.equal(scoreVisualChecks(checks),100);
  assert.equal(premiumReviewRubric.length,6);
});
test('Überlauf, defektes Bild, kleine Schrift und verdeckte Buttons sind sichtbar',()=>{
  const bad={...good,overflow:80,h1Count:2,brokenImages:1,smallText:9,smallTargets:3,occludedActions:3};
  const checks=assessVisualMetrics(bad,bad,true);
  for(const id of ['overflow','images','readability','targets','occlusion'])assert.equal(checks.find(c=>c.id===id).state,'fail',id);
  assert.equal(checks.find(c=>c.id==='h1').state,'warn');
  assert.ok(scoreVisualChecks(checks)<30);
});
test('fehlende Bilder und Bedienelemente ergeben unbekannt statt erfundener Prüfung',()=>{
  const empty={...good,eligibleImages:0,textSamples:0,actionSamples:0};
  const checks=assessVisualMetrics(empty,null,true);
  for(const id of ['images','readability','targets','occlusion'])assert.equal(checks.find(c=>c.id===id).state,'unknown',id);
  assert.equal(scoreVisualChecks([{state:'unknown',weight:22}]),null);
});
test('Desktop zählt kleine Touchflächen nicht, zweite Stichprobe bleibt berücksichtigt',()=>{
  const checks=assessVisualMetrics(good,{...good,overflow:25},false);
  assert.equal(checks.find(c=>c.id==='targets').state,'unknown');
  assert.equal(checks.find(c=>c.id==='overflow').state,'fail');
});
