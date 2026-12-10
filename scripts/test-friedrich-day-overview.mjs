
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {dayOverview} from '../friedrich-ai/day-overview.mjs';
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
 assert.equal(dayOverview([],{day:'2026-12-31',percent:108},new Date('2026-12-31T12:00:00Z')).line,'Monatsziel erreicht. Starkes Team!');
 assert.equal(dayOverview([],null,new Date('2028-02-29T12:00:00Z')).daysLeft,0);
});
