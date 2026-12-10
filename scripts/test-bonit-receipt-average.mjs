import test from 'node:test';
import assert from 'node:assert/strict';
import {bonitReceiptAverage as calc} from '../bonit-receipt-average.mjs';
const m='2026-12', row=(d,g,c)=>({closing_date:m+'-'+d,gross_amount:g,receipt_count:c});
test('weighted BONit receipt value from matching daily closings; never use separate invoices',()=>{
 assert.deepEqual(calc([
  row('01','1520.20',60),row('02',2000,110),row('03',1900,90),
  row('04',1990,110),row('05',2100,110),row('06',1500,60),
  row('07',1400,65),row('08',1400,50),row('09',1670,45)
 ],m),{value:22.11,count:700,days:9});
});
test('zero or missing receipt counts, duplicate dates and different months are excluded',()=>{
 const rows=[row('01','1500.40',60),row('02',100,'0'),row('03',100,null),
  row('04',null,40),row('05',550,40),row('05',650,40),{closing_date:'2026-11-30',gross_amount:500,receipt_count:4}];
 assert.deepEqual(calc(rows,m),{value:25.01,count:60,days:1});
 assert.equal(calc(rows.slice(1,-1),m),null);
 assert.deepEqual(calc([row('01',0,2)],m),{value:0,count:2,days:1});
});
