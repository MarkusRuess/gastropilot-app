import test from 'node:test';
import assert from 'node:assert/strict';
import { weekForVienna, metricTiles, mountWeeklyChef, fetchWeeklyChef } from '../weekly-chef.mjs';

test('Monday changes at Vienna midnight; calendar week survives daylight saving', () => {
  assert.equal(weekForVienna(0, new Date('2026-03-29T21:59:00Z')).start, '2026-03-23');
  assert.equal(weekForVienna(0, new Date('2026-03-29T22:00:00Z')).start, '2026-03-30');
  assert.equal(weekForVienna(-1, new Date('2027-01-03T23:00:00Z')).start, '2026-12-28');
  assert.throws(() => weekForVienna(1));
});

test('missing values are distinct from verified zero; business tiles are isolated', () => {
  assert.deepEqual(metricTiles('judith', { inquiries: 0, confirmed: null, conversion: null }).map(pair => pair[1]), ['0', '–', '–']);
  assert.ok(metricTiles('friedrich', { averageReceipt: 21.13 })[2][1].includes('21,13'));
  assert.ok(metricTiles('judith', { conversion: .5 })[2][1].includes('50'));
  assert.ok(!metricTiles('friedrich', {}).flat().some(x => /Auftrag|Gewinn|Kosten/.test(x)));
});

test('worker cannot trigger data requests and previous owner response cannot reappear', async () => {
  function elem() {
    return { textContent: '', hidden: false, children: [], append(...children) { this.children.push(...children); },
      replaceChildren() { this.children = []; }, addEventListener() {} };
  }
  const dict = new Map();
  const root = { createElement: elem, getElementById: n => { if (!dict.has(n)) dict.set(n, elem()); return dict.get(n); } };
  let release, calls = 0;
  const control = mountWeeklyChef({ root, load: () => { calls++; return new Promise(r => { release = r; }); } });
  control.select({ role: 'team', businesses: { name: 'Das Friedrich' } });
  assert.equal(calls, 0);
  control.select({ role: 'owner', businesses: { name: 'Das Friedrich' } });
  assert.equal(calls, 1);
  control.select(null);
  release({ status: 'ok', grossRevenue: 15000 });
  await Promise.resolve();
  assert.equal(root.getElementById('weeklyChef').hidden, true);
  assert.deepEqual(root.getElementById('weeklyChefMetrics').children, []);
});

test('data adapter calls only the correct signed RPC and fails closed', async () => {
  const calls = [];
  const db = {rpc: async (name, args) => {
    calls.push([name, args]);
    if (name === 'judith_week_scorecard') return {data:[{inquiries:'3', confirmed:'2'}]};
    return {data:[{closing_count:2, gross_revenue:'1500', receipt_count:null, average_receipt:null, recorded_days:2}]};
  }};
  const week = {start:'2026-12-14'};
  assert.deepEqual(await fetchWeeklyChef(db,'judith',week), {status:'ok',inquiries:3,confirmed:2,conversion:2/3});
  assert.deepEqual(await fetchWeeklyChef(db,'friedrich',week), {status:'ok',closingCount:2,recordedDays:2,grossRevenue:1500,receiptCount:null,averageReceipt:null});
  assert.deepEqual(calls, [
    ['judith_week_scorecard',{p_start:'2026-12-14'}],
    ['friedrich_week_scorecard',{p_start:'2026-12-14',p_end:'2026-12-21'}],
  ]);
  assert.deepEqual(await fetchWeeklyChef({rpc:async()=>({error:{code:'42501'}})},'judith',week), {status:'unavailable'});
});
