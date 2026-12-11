import {test} from 'node:test';
import assert from 'node:assert/strict';
import {findLargestWindow,pageSpeed,parsePsi,report,sites} from './website-speed.mjs';
test('uses the maximum CLS session window, not the sum of an entire load',()=>{
 assert.ok(Math.abs(findLargestWindow([{at:0,value:.04},{at:500,value:.08},{at:1800,value:.03}])-.12)<1e-8);
 assert.equal(findLargestWindow([]),0);
});
test('Google result requires an actual mobile lab result',()=>{
 const doc={lighthouseResult:{configSettings:{formFactor:'mobile'},categories:{performance:{score:.81}},audits:{'largest-contentful-paint':{numericValue:2134}}}};
 assert.equal(parsePsi(doc).score,81);
 assert.equal(parsePsi({...doc,lighthouseResult:{...doc.lighthouseResult,runtimeError:{code:'ERROR'}}}),null);
 assert.equal(parsePsi(null),null);
});
test('Google requests are allowlisted; quota failure never claims a score',async()=>{
 await assert.rejects(pageSpeed('https://example.net/',{key:'test'}));
 await assert.doesNotReject(pageSpeed(sites[0][1],{}));
 const result=await pageSpeed(sites[0][1],{key:'test',fetcher:async(u,opts)=>{
  assert.equal(u.hostname,'www.googleapis.com');assert.equal(u.searchParams.get('strategy'),'MOBILE');assert.equal(opts.redirect,'error');
  return new Response(null,{status:429});
 }});
 assert.match(result.fallback,/429/);
 assert.doesNotMatch(report([{label:'Fixture',url:sites[0][1],m:{source:'Chromium-Labortest',score:null}}]),/\| 0 \|/);
});
