
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {dayOverview,teamSalesOverview} from '../friedrich-ai/day-overview.mjs';
test('uses Vienna day/month, omits stale percentage and rotates encouragement',()=>{
 const rows=[
  {kind:'order',event_at:'2026-12-10T23:15:00Z',status:'open'},
  {kind:'order',event_at:'2026-12-10T20:00:00Z',status:'open'},
  {kind:'reservation_request',event_at:'2026-12-11T21:00:00Z',status:'confirmed'},
  {kind:'reservation_request',event_at:'2026-12-11T17:00:00Z',status:'declined'},
  {kind:'order',event_at:'2026-12-11T20:00:00Z',status:'collected'}
 ];
 const data=dayOverview(rows,{day:'2026-12-11',percent:28.1},new Date('2026-12-10T23:20:00Z'));
 assert.equal(data.percent,28.1);assert.equal(data.daysLeft,20);assert.equal(data.orders,1);assert.equal(data.reservations,1);
 const earlier=dayOverview(rows,{day:'2026-12-09',percent:28.1},new Date('2026-12-10T22:40:00Z'));
 assert.equal(earlier.percent,null);assert.notEqual(earlier.line,data.line);
 assert.equal(dayOverview([],{day:'2026-12-31',percent:108},new Date('2026-12-31T12:00:00Z')).goalReached,true);
 assert.equal(dayOverview([],null,new Date('2028-02-29T12:00:00Z')).daysLeft,0);
});

test('31 different quotes rotate on the Vienna day even when the goal is reached',()=>{
 const first=Date.parse('2026-12-01T12:00:00Z');
 const texts=Array.from({length:31},(_,i)=>{
   const date=new Date(first+i*86400000);
   return dayOverview([],{day:'2026-12-'+String(i+1).padStart(2,'0'),percent:108},date).line;
 });
 assert.equal(new Set(texts).size,31);
});
test('BONit summary refuses coercion, invalid dates and non-product fields',()=>{
 assert.equal(teamSalesOverview(null),null);
 assert.equal(teamSalesOverview([]),null);
 const sample=teamSalesOverview({sales_through:'2026-12-09',receipt_average_per_day:78,average_receipt:22.11,articles:[' Melange ','Melange',{name:'Private'},'Bauerntoast'], gross:6000});
 assert.deepEqual(sample,{through:new Date('2026-12-09T12:00:00Z'),receipts:78,average:22.11,articles:['Melange','Bauerntoast']});
 assert.deepEqual(teamSalesOverview({sales_through:'2026-02-31',receipt_average_per_day:3,average_receipt:2}),{through:null,receipts:null,average:null,articles:[]});
 assert.deepEqual(teamSalesOverview({sales_through:'2026-12-09',receipt_average_per_day:'78',average_receipt:-1,articles:Array.from({length:35},(_,i)=>'Artikel '+i)}).articles.length,30);
});
