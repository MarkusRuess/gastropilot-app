import test from "node:test";
import assert from "node:assert/strict";
import {planGrokPreview} from "../integrations/grok/preview-plan.mjs";
const job = {project:"judith",purpose:"video-preview",assetId:"cake",assetApproved:true,dataClass:"public-owned"};
const assets = {cake:{project:"judith",publicOwned:true,url:"https://judithwalli.at/wp-content/uploads/2026/12/example.jpg"}};
const budget = {currency:"USD",remainingCents:31};
const run = (j=job,a=assets,b=budget) => planGrokPreview(j,a,b);
test("eligible job produces costed, nonpublishing preview plan",()=> {
  const p=run(); assert.equal(p.status,"preview_plan_only"); assert.equal(p.estimateUsdCents,31);
  assert.equal(p.duration,10); assert.equal(p.aspectRatio,"9:16"); assert.equal(p.publish,false);
});
test("rejects unapproved assets and private data",()=>{
  assert.equal(run({...job,assetApproved:false}).status,"not_allowed");
  assert.equal(run({...job,dataClass:"customer-order"}).status,"not_allowed");
});
test("rejects cross-project requests and references",()=>{
  assert.equal(run({...job,project:"friedrich"}).status,"not_allowed");
  assert.equal(run(job,{cake:{...assets.cake,project:"friedrich"}}).status,"asset_not_allowed");
});
test("rejects off-site, private-query, and disguised nonimage URLs",()=>{
  for (const url of ["https://example.com/a.jpg","https://judithwalli.at/wp-content/uploads/2026/12/example.jpg?private=1","https://judithwalli.at/wp-content/uploads/2026/12/example.pdf"])
    assert.equal(run(job,{cake:{...assets.cake,url}}).status,"asset_not_allowed");
});
test("rejects publishing or raw data fields",()=>{
  assert.equal(run({...job,publish:true}).status,"invalid");
  assert.equal(run({...job,mailbox:"private"}).status,"invalid");
});
test("missing, insufficient and wrong-currency budgets fail closed",()=>{
  for (const b of [null,{currency:"USD",remainingCents:30},{currency:"EUR",remainingCents:50}])
    assert.equal(run(job,assets,b).status,"budget_not_available");
});
