import {test} from 'node:test';
import assert from 'node:assert/strict';
import {normalizePrep,prepDateLabel,tomorrowVienna} from '../friedrich-ai/prep-overview.mjs';
test('tomorrow follows Vienna local date across midnight and year',()=>{
  assert.equal(tomorrowVienna(new Date('2026-12-30T23:11:00Z')),'2027-01-01');
  assert.equal(tomorrowVienna(new Date('2026-07-14T22:43:00Z')),'2026-07-16');
});
test('only the exact seven current groups are kept; team never receives owner presentation fields',()=>{
  const keys=['rolls','baguettes','toast','bauerntoast','sacher','kaese','prosciutto'];
  const day='2026-12-10',items=keys.map(key=>({key,label:key,unit:'Stück',quantity:0,adjusted:true,auto_quantity:42}));
  const payload={day,items,sample_days:17,through:'2026-12-01'};
  assert.equal(normalizePrep(payload,'2026-12-11'),null);
  assert.equal(normalizePrep({...payload,items:items.slice(1)},day),null);
  assert.deepEqual(normalizePrep(payload,day)[0],{key:'rolls',label:'rolls',unit:'Stück',quantity:0});
  assert.deepEqual(normalizePrep(payload,day,{owner:true})[0],{key:'rolls',label:'rolls',unit:'Stück',quantity:0,adjusted:true,auto:42});
});

test('labels the same Vienna tomorrow in Austrian German',()=>{
  assert.equal(prepDateLabel(tomorrowVienna(new Date('2026-12-11T12:00:00Z'))),'Samstag, 12. Dezember');
  assert.equal(prepDateLabel(tomorrowVienna(new Date('2026-12-11T23:30:00Z'))),'Sonntag, 13. Dezember');
});
