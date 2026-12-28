import test from 'node:test';
import assert from 'node:assert/strict';
import {brandKey, hooks, hookCheck, captionCheck, competitorRows, weekPlan, profileScore, replyDraft,EDITORIAL_STEPS,editorialReview} from '../social-studio/core.mjs';
test('account separation and safe default',()=>{assert.equal(brandKey('constructor'),'markus');assert.ok(weekPlan('judith')[0].topic.includes('Torte'));assert.ok(weekPlan('friedrich')[0].topic.includes('Brötchen'));assert.equal(weekPlan('markus').length,7)});
test('three independent editable suggestions, empty topic rejected',()=>{assert.equal(hooks('').length,0);assert.equal(new Set(hooks('Mizzi')).size,3);assert.ok(hookCheck('Hallo und willkommen in diesem wunderbaren langen Video mit vielen Worten heute').flags.length>=2);assert.equal(hookCheck('').score,0)});
test('caption preview and warnings',()=>{const c=captionCheck('Hallo! #a #b #c #d #e #f');assert.equal(c.hashtags,6);assert.ok(c.flags.some(x=>x.includes('Hashtags')));assert.equal(captionCheck('x'.repeat(2201)).preview.length,125)});
test('comparison median and invalid input',()=>{const x=competitorRows('A;10000;2000;1000;3000\nB;9000;6000;4000;5000\nC;15;0;0;0\nD;abc;1;2;3');assert.equal(x.rows[0].name,'A');assert.equal(x.rows[0].multiple,5);assert.equal(x.errors.length,2)});
test('profile counts checked points only and replies do not confirm orders',()=>{assert.equal(profileScore([true,true]),20);assert.equal(profileScore(Array(10).fill(true)),100);assert.match(replyDraft('anfrage','Max',''),/Verfügbarkeit prüfen/)});

test('gemeinsamer Acht-Schritte-Standard zählt nur geprüfte Schritte',()=>{assert.equal(EDITORIAL_STEPS.length,8);assert.ok(EDITORIAL_STEPS[3].includes('erste'));assert.ok(EDITORIAL_STEPS[5].includes('zweite'));assert.deepEqual(editorialReview([true,false,'true']),{done:1,total:8,complete:false});assert.deepEqual(editorialReview(Array(9).fill(true)),{done:8,total:8,complete:true});});
