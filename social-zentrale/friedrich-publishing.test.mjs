import test from "node:test";
import assert from "node:assert/strict";
import { webcrypto } from "node:crypto";
import { readFileSync } from "node:fs";
import { FRIEDRICH_BUSINESS_ID, FRIEDRICH_FACEBOOK_ID } from "../supabase/functions/social-zentrale/friedrich-meta.mjs";
import { encryptToken } from "../supabase/functions/social-zentrale/meta.mjs";
import { deliveryKey, exactFriedrichChannel, friedrichEnabled, publishFriedrich, schedulerMatches, validateFriedrichContent } from "../supabase/functions/social-zentrale/friedrich-publishing.mjs";
if (!globalThis.crypto) globalThis.crypto=webcrypto;
const JPG="https://dasfriedrich.at/wp-content/uploads/2026/friedrich.jpg";
const IMAGE={body:"Frische Brötchen",source_image_url:JPG,original_media_url:JPG,media_verified:true};
const TEST_TOKEN="synthetic-friedrich-token";
async function fixture(platform){
  const target=platform==="facebook"?FRIEDRICH_FACEBOOK_ID:"12345678901234567";
  const config={target,platform,key:new Uint8Array(32).fill(13)};
  const channel={id:"test-channel",business_id:FRIEDRICH_BUSINESS_ID,external_account_id:target,platform,display_name:platform==="instagram"?"_dasfriedrich":"Das Friedrich",status:"connected",publish_authorized:true};
  const encrypted_token=await encryptToken(TEST_TOKEN,config.key,[FRIEDRICH_BUSINESS_ID,platform,target].join(":"));
  const credential={business_id:FRIEDRICH_BUSINESS_ID,channel_id:channel.id,page_id:FRIEDRICH_FACEBOOK_ID,encrypted_token};
  return {config,channel,credential};
}

test("Friedrich Facebook uses the exact Page feed or photo endpoint",async()=>{
  const values=await fixture("facebook");
  for (const [post,endpoint,bodyKey] of [[{body:"Heute offen"},"feed","message"],[IMAGE,"photos","url"]]){
    const fetchImpl=async(url,request)=>{
      const parsed=new URL(url);
      assert.equal(parsed.pathname,"/v27.0/"+FRIEDRICH_FACEBOOK_ID+"/"+endpoint);
      assert.equal(parsed.search,"");
      assert.equal(request.headers.Authorization,"Bearer "+TEST_TOKEN);
      assert.equal(request.redirect,"error");
      assert.ok(request.body.get(bodyKey));
      return Response.json({id:"112662720577861_123456789"});
    };
    assert.deepEqual(await publishFriedrich({...values,post,fetchImpl}),{state:"published",provider_post_id:"112662720577861_123456789"});
  }
});
test("Instagram sends exactly one photo preparation, then publishes that ID",async()=>{
  const values=await fixture("instagram");
  const calls=[];
  const fetchImpl=async(url,request)=>{
    assert.match(url,/\/12345678901234567\//);
    calls.push([new URL(url).pathname.split("/").pop(),Object.fromEntries(request.body)]);
    return Response.json({id:calls.length===1?"123456789012":"123456789013"});
  };
  assert.deepEqual(await publishFriedrich({...values,post:IMAGE,fetchImpl}),{state:"published",provider_post_id:"123456789013"});
  assert.deepEqual(calls,[["media",{image_url:JPG,caption:"Frische Brötchen"}],["media_publish",{creation_id:"123456789012"}]]);
});
test("Wrong tenant, Page, handle, missing consent, or wrong encrypted context cannot reach Meta",async()=>{
  const ig=await fixture("instagram");
  const fb=await fixture("facebook");
  const fetchImpl=()=>{throw new Error("unexpected network");};
  for(const patch of [{business_id:"incorrect"},{display_name:"mrschwanberg"},{external_account_id:"123456789"},{publish_authorized:false},{status:"revoked"}]){
    assert.equal(exactFriedrichChannel({...ig.channel,...patch},ig.config,ig.credential),false);
    assert.deepEqual(await publishFriedrich({...ig,channel:{...ig.channel,...patch},post:IMAGE,fetchImpl}),{state:"failed",error_code:"target_mismatch"});
  }
  assert.deepEqual(await publishFriedrich({...ig,credential:{...ig.credential,encrypted_token:fb.credential.encrypted_token},post:IMAGE,fetchImpl}),{state:"failed",error_code:"credential_invalid"});
});
test("Instagram requires a verified same-origin JPEG and valid caption",()=>{
  assert.equal(validateFriedrichContent({body:"Text only"},"instagram"),null);
  for(const media of [JPG.replace("dasfriedrich.at","fremd.at"),JPG+"?redirect=1",JPG.replace(".jpg",".png"),JPG.replace("friedrich.jpg","bad%2fphoto.jpg"),JPG.replace("https:","http:")]){
    assert.equal(validateFriedrichContent({...IMAGE,original_media_url:media,source_image_url:media},"instagram"),null);
  }
  assert.equal(validateFriedrichContent({...IMAGE,media_verified:false},"instagram"),null);
  assert.equal(validateFriedrichContent({...IMAGE,body:"x".repeat(2201)},"instagram"),null);
});
test("Ambiguous provider failure is never retried",async()=>{
  const values=await fixture("instagram");
  let calls=0;
  const fetchImpl=()=>{calls++; if(calls===1)return Response.json({id:"123456789012"});throw new Error("timeout after sending");};
  assert.deepEqual(await publishFriedrich({...values,post:IMAGE,fetchImpl}),{state:"unknown",error_code:"reconcile_in_meta"});
  assert.equal(calls,2);
});
test("Dispatch needs a distinct strong secret and explicit deployment gate",async()=>{
  const secret="example-only-x".repeat(4);
  assert.equal(await schedulerMatches(secret,secret),true);
  assert.equal(await schedulerMatches(secret,secret+"x"),false);
  assert.equal(await schedulerMatches("short","short"),false);
  assert.equal(friedrichEnabled({get:()=>undefined}),false);
  assert.equal(friedrichEnabled({get:k=>k==="FRIEDRICH_META_PUBLISH_ENABLED"?"true":null}),true);
  assert.equal(deliveryKey("post","channel"),"friedrich-v1:post:channel");
});
test("SQL claim is one-way, scoped, private and checks due time",()=>{
  const sql=readFileSync(new URL("../migrations/20261203162000_friedrich_meta_publish.sql",import.meta.url),"utf8");
  assert.match(sql,/set state='in_progress'[\s\S]*d\.state='queued'/);
  assert.match(sql,/p\.scheduled_at<=now\(\)/);
  assert.match(sql,/on conflict \(business_id,post_id,channel_id\) do nothing/);
  assert.match(sql,/from public,anon,authenticated/);
  assert.match(sql,/business_id='6a5484d1-daf6-4263-897d-24cdf536aa29'/);
});
