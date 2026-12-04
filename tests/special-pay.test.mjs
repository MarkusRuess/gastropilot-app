import test from 'node:test';
import assert from 'node:assert/strict';
import {euroCents,quarterMonths,spreadCents,quarterFields} from '../special-pay-core.mjs';
test('Austrian amounts and blank are exact',()=>{
 assert.equal(euroCents('3.000,01'),300001);assert.equal(euroCents('0'),0);assert.equal(euroCents(''),null);
 for(const x of ['-2','1e2','1,234','12.34','1000000'])assert.throws(()=>euroCents(x));
});
test('quarter split preserves every cent and unknowns stay unknown',()=>{
 assert.deepEqual(spreadCents(300001),[100000,100000,100001]);
 assert.deepEqual(spreadCents(0),[0,0,0]);assert.deepEqual(spreadCents(null),[null,null,null]);
 assert.deepEqual(quarterMonths(2026,4),['2026-10','2026-11','2026-12']);
 assert.throws(()=>quarterMonths(2026,0));
});
test('expense, planned cash, and verified actual are independent',()=>{
 assert.deepEqual(quarterFields(2026,4,{cost:'3000,01',plan:'2100,00',plannedDate:'2026-11-30',actual:'2000,01',actualDate:'2026-12-01'}),{calendar_year:2026,quarter:4,cost_cents:300001,planned_cents:210000,planned_date:'2026-11-30',actual_cents:200001,actual_date:'2026-12-01'});
 assert.equal(quarterFields(2026,4,{}).actual_cents,null);
 for(const inputs of [{actual:'1'},{actualDate:'2026-11-30'},{plannedDate:'2026-11-30'},{actual:'1',actualDate:'2026-09-30'},{actual:'1',actualDate:'2026-11-31'}]) assert.throws(()=>quarterFields(2026,4,inputs));
});
