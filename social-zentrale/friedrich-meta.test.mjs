import test from "node:test";
import assert from "node:assert/strict";
import { FRIEDRICH_FACEBOOK_ID, friedrichMetaConfig, friedrichLoginUrl, friedrichCandidateMatches, friedrichCandidates, friedrichSessionMatches, friedrichScopeVerified } from "../supabase/functions/social-zentrale/friedrich-meta.mjs";
const instagramId = "17841400000000001";
const env = new Map([
  ["FRIEDRICH_META_APP_SECRET","synthetic"],["FRIEDRICH_META_TOKEN_KEY","AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA="],["FRIEDRICH_META_INSTAGRAM_ID",instagramId],
]);
const state = "a".repeat(64);
const fb = friedrichMetaConfig(env,"facebook"), ig = friedrichMetaConfig(env,"instagram");
test("chooses distinct official Meta configs without broad scope overrides",()=>{
  const f=new URL(friedrichLoginUrl("facebook",state)), i=new URL(friedrichLoginUrl("instagram",state));
  assert.equal(f.hostname,"www.facebook.com");
  assert.notEqual(f.searchParams.get("config_id"),i.searchParams.get("config_id"));
  assert.equal(i.searchParams.get("state"),state);
  assert.equal(i.searchParams.get("redirect_uri"),"https://genussweltbaden.at/social/");
  assert.equal(i.searchParams.has("scope"),false);
  assert.throws(()=>friedrichLoginUrl("all",state));
});
test("fails closed without independent credentials and verified Instagram id",()=>{
  assert.equal(friedrichMetaConfig(new Map(),"facebook"),null);
  const missing=new Map(env); missing.delete("FRIEDRICH_META_INSTAGRAM_ID");
  assert.equal(friedrichMetaConfig(missing,"instagram"),null);
  assert.equal(friedrichMetaConfig(missing,"facebook").target,FRIEDRICH_FACEBOOK_ID);
});
test("callback belongs to the channel selected before consent",()=>{
  assert.equal(friedrichSessionMatches({friedrichOAuth:"instagram"},"facebook"),false);
  assert.equal(friedrichSessionMatches({friedrichOAuth:"instagram"},"instagram"),true);
  assert.equal(friedrichSessionMatches([],"instagram"),false);
});
test("Friedrich Facebook only queries confirmed page id and never exposes provider token",async()=>{
  const [candidate]=await friedrichCandidates("user-token",fb,async(url,o)=>{
    assert.equal(new URL(url).pathname,"/v27.0/"+FRIEDRICH_FACEBOOK_ID);
    assert.equal(new URL(url).searchParams.has("access_token"),false);
    assert.equal(o.headers.Authorization,"Bearer user-token");
    assert.equal(o.redirect,"error");
    return Response.json({id:FRIEDRICH_FACEBOOK_ID,access_token:"page-token"});
  });
  assert.equal(friedrichCandidateMatches(candidate,fb),true);
  assert.equal(friedrichCandidateMatches(candidate,ig),false);
  assert.ok(!JSON.stringify(candidate).includes("page-token"));
});
test("wrong provider id or handle never yields a credential",async()=>{
  await assert.rejects(friedrichCandidates("t",fb,async()=>Response.json({id:"703380213053994",access_token:"other"})));
  await assert.rejects(friedrichCandidates("t",ig,async()=>Response.json({id:instagramId,username:"judithunddietorten"})));
  await assert.rejects(friedrichCandidates("t",{...fb,target:"703380213053994"},async()=>assert.fail("should not call Meta")));
  const [good]=await friedrichCandidates("t",ig,async()=>Response.json({id:instagramId,username:"_dasfriedrich"}));
  assert.equal(friedrichCandidateMatches(good,ig),true);
});

test("a Friedrich publishing flag requires valid current Meta scope for the exact app",async()=>{
  const stub = (data) => async (url, opts)=>{
    assert.equal(new URL(url).pathname,"/v27.0/debug_token");
    assert.equal(new URL(url).searchParams.get("input_token"),"synthetic-token");
    assert.equal(opts.headers.Authorization,"Bearer "+fb.appId+"|synthetic");
    return Response.json({data});
  };
  const good = {app_id:fb.appId,is_valid:true,scopes:["pages_manage_posts"],expires_at:50};
  assert.equal(await friedrichScopeVerified("synthetic-token",fb,stub(good),10_000),true);
  assert.equal(await friedrichScopeVerified("synthetic-token",fb,stub(good),60_000),false);
  assert.equal(await friedrichScopeVerified("synthetic-token",fb,stub({...good,app_id:"different"}),10_000),false);
  assert.equal(await friedrichScopeVerified("synthetic-token",fb,stub({...good,scopes:["pages_read_engagement"]}),10_000),false);
  assert.equal(await friedrichScopeVerified("synthetic-token",ig,stub(good),10_000),false);
  assert.equal(await friedrichScopeVerified("synthetic-token",ig,stub({...good,scopes:["instagram_content_publish"]}),10_000),true);
});
