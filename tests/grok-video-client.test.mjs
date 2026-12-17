import test from 'node:test';
import assert from 'node:assert/strict';
import {createGrokVideoClient} from '../integrations/grok/video-client.mjs';

const opts = {enabled:true, apiKey:'test-value-not-a-secret'};
const job = {project:'judith', purpose:'video-preview', assetId:'cake', assetApproved:true, dataClass:'public-owned'};
const assets = {cake:{project:'judith', publicOwned:true, url:'https://judithwalli.at/wp-content/uploads/2026/12/cake.jpg'}};
const good = {jobId:'preview-1', job, assets, budget:{currency:'USD', remainingCents:31}, claimOnce:async()=>true};
const json = (body,status=200) => Response.json(body,{status});

test('disabled by default and with missing key; no claim or HTTP', async()=> {
  for (const options of [{apiKey:opts.apiKey},{enabled:true}]) {
    const client = createGrokVideoClient({...options, fetchImpl:()=>assert.fail('no fetch')});
    assert.deepEqual(await client.submit({...good,claimOnce:()=>assert.fail('no claim')}),{status:'disabled'});
    assert.deepEqual(await client.status('id'),{status:'disabled'});
  }
});
test('wrong project, no funds, or unauthorised asset never claims or sends', async()=> {
  const client = createGrokVideoClient({...opts, fetchImpl:()=>assert.fail('no fetch')});
  const args = {...good,claimOnce:()=>assert.fail('no claim')};
  assert.equal((await client.submit({...args,job:{...job,project:'friedrich'}})).status,'not_allowed');
  assert.equal((await client.submit({...args,budget:{currency:'USD',remainingCents:30}})).status,'budget_not_available');
  assert.equal((await client.submit({...args,assets:{cake:{...assets.cake,url:'https://example.com/cake.jpg'}}})).status,'asset_not_allowed');
});
test('requires a one-time claim and posts only fixed preview parameters', async()=> {
  let claimed=false, requests=0;
  const client = createGrokVideoClient({...opts, fetchImpl:(url,init)=>{
    requests++;
    assert.equal(url,'https://api.x.ai/v1/videos/generations');
    assert.equal(init.method,'POST');
    assert.equal(init.redirect,'error');
    const {prompt,...payload}=JSON.parse(init.body);
    assert.ok(prompt);
    assert.deepEqual(payload,{model:'grok-imagine-video-1.5-lite',duration:10,resolution:'720p',aspect_ratio:'9:16',image:{url:assets.cake.url}});
    return json({request_id:'req_example-123'});
  }});
  const claimOnce=async (claim)=>{
    assert.deepEqual(claim,{jobId:'preview-1',project:'judith',cents:31,currency:'USD'});
    if (claimed) return false;
    claimed=true;
    return true;
  };
  const result = await Promise.all([client.submit({...good,claimOnce}),client.submit({...good,claimOnce})]);
  assert.deepEqual(result,[{status:'submitted',requestId:'req_example-123'},{status:'not_claimed'}]);
  assert.equal(requests,1);
});
test('ambiguous writes return unknown and do not retry', async()=> {
  for (const reply of [()=>{throw Error('timed out')},()=>json({secret:'discard'},503),()=>json({request_id:'../unsafe'})]) {
    let calls=0;
    const client=createGrokVideoClient({...opts,fetchImpl:()=>{calls++;return reply();}});
    assert.deepEqual(await client.submit(good),{status:'submission_unknown',retry:false});
    assert.equal(calls,1);
  }
});
test('auth rejection and failed budget storage are bounded and redacted', async()=> {
  let calls=0;
  const client=createGrokVideoClient({...opts,fetchImpl:()=>{calls++;return json({detail:'discard'},401);}});
  assert.deepEqual(await client.submit({...good,claimOnce:()=>{throw Error('internal')}}),{status:'claim_unavailable'});
  assert.equal(calls,0);
  assert.deepEqual(await client.submit(good),{status:'rejected',providerStatus:401,retry:false});
  assert.equal(calls,1);
});
test('reads only validated request IDs; returns status without publishing or fetching media', async()=> {
  let calls=0;
  const client=createGrokVideoClient({...opts,fetchImpl:(url,init)=>{
    assert.equal(url,'https://api.x.ai/v1/videos/req_example-123');
    assert.equal(init.method,'GET');
    calls++;
    return calls === 1 ? json({status:'pending'}) : json({status:'done',video:{url:'https://example.com/preview.mp4'}});
  }});
  assert.deepEqual(await client.status('../generations'),{status:'invalid'});
  assert.deepEqual(await client.status('req_example-123'),{status:'pending'});
  assert.deepEqual(await client.status('req_example-123'),{status:'done',privateResultUrl:'https://example.com/preview.mp4'});
  assert.equal(calls,2);
});
