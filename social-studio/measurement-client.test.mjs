import test from 'node:test';
import assert from 'node:assert/strict';
import {observationLines,latestMeasurement} from './measurement-client.mjs';
import {performanceRows} from './core.mjs';
const a={brand:'judith',post_id:'1',platform:'TikTok',published_at:'2026-12-25T12:32:00+01:00',measured_at:'2026-12-26T09:54:44.000000+01:00',views:746,clicks:null,goal:'Besuchsanfrage',actions:null,avg_seconds:null,duration_seconds:8,hook:'Heiligabend in Baden',source_label:'TikTok Studio'};
test('brand isolation and absent metrics',()=>{const r=performanceRows(observationLines([a,{...a,brand:'mira',post_id:'private-2'}],'judith'));assert.equal(r.errors.length,0);assert.equal(r.rows.length,1);assert.equal(r.rows[0].views,746);assert.equal(r.rows[0].actions,null);assert.equal(r.rows[0].stage,'24 Stunden')});
test('confirmed zero retained; numeric measure and exact age',()=>{const r=performanceRows(observationLines([{...a,clicks:0,actions:0,avg_seconds:2.5}],'judith'));assert.equal(r.rows[0].clicks,0);assert.equal(r.rows[0].watchRate,31.25);assert.equal(latestMeasurement([a]),Date.parse(a.measured_at))});
test('empty dataset stays empty',()=>assert.equal(observationLines([a],'mira'),''));
