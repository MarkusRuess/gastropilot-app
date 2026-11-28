import test from "node:test";
import assert from "node:assert/strict";
import {randomState,stateHash,metaLoginUrl,encryptToken,pageCandidates,safeCandidate} from "../supabase/functions/social-zentrale/meta.mjs";

test("Meta state is random, hashed and rejected when malformed",async()=>{
  const a=randomState(),b=randomState();
  assert.notEqual(a,b);assert.equal(a.length,64);
  assert.equal(await stateHash("bad"),null);
  assert.notEqual(await stateHash(a),a);
  const url=new URL(metaLoginUrl("123",a));
  assert.equal(url.searchParams.get("redirect_uri"),"https://genussweltbaden.at/social/");
  assert.equal(url.searchParams.get("state"),a);
});

test("Meta page tokens are encrypted with separate page identity",async()=>{
  const key=crypto.getRandomValues(new Uint8Array(32));
  const fakeFetch=async url=>{
    assert.equal(new URL(url).hostname,"graph.facebook.com");
    return {ok:true,json:async()=>({data:[{id:"111",name:"Judith",access_token:"page-secret",instagram_business_account:{id:"222",username:"judith"}}]})};
  };
  const candidates=await pageCandidates("user-token",{key},fakeFetch);
  assert.deepEqual(candidates.map(safeCandidate),[
    {platform:"facebook",id:"111",name:"Judith",pageId:"111"},
    {platform:"instagram",id:"222",name:"judith",pageId:"111"},
  ]);
  assert.ok(!JSON.stringify(candidates.map(safeCandidate)).includes("secret"));
  assert.notEqual(candidates[0].encrypted,"page-secret");
  assert.notEqual(await encryptToken("page-secret",key,"222"),candidates[0].encrypted);
});
