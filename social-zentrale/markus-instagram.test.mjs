import test from "node:test";
import assert from "node:assert/strict";
import { config, loginUrl, SCOPES, freshState, oauthHash, connectCredential, seal, unseal, refreshCredential, eligibleImage, preparePhoto, releasePhoto, scheduleDate, schedulerAllowed } from "../supabase/functions/social-markus-instagram/markus-instagram.mjs";

const day=864e5, user="12345678901234567", other="23456789012345678";
const cfg={business:"11111111-2222-4333-a444-555555555555",account:user,client:other,
  secret:"synthetic-secret",version:"v27.0",key:new Uint8Array(32).fill(3),enableWrite:true};
const token="synthetic-long-lived-token", photo="https://markusruess.at/wp-content/uploads/2026/12/test.jpg";
const response=(body)=>new Response(JSON.stringify(body),{headers:{"Content-Type":"application/json"}});
const good={token,expiresAt:Date.now()+60*day,issuedAt:Date.now(),publishScope:true};

test("private configuration fails closed; only Instagram scopes requested",async()=>{
  assert.equal(config(new Map()),null);
  const state=freshState(),u=new URL(loginUrl(cfg,state));
  assert.equal(u.origin,"https://www.instagram.com");
  assert.equal(u.searchParams.get("scope"),SCOPES.join(","));
  assert.equal(u.searchParams.get("state"),state);
  assert.equal(u.searchParams.has("client_secret"),false);
  assert.notEqual(await oauthHash(state),state);
  assert.equal(await oauthHash("garbage"),null);
});
test("official token exchanges are fixed endpoints, validate exact private ID and handle",async()=>{
  const now=Date.now();
  const fx=(wrong=false)=>async(url,init)=>{
    const u=new URL(url);
    if(u.hostname==="api.instagram.com"){
      assert.equal(init.method,"POST");assert.equal(u.search,"");
      assert.equal(init.body.get("grant_type"),"authorization_code");
      return response({data:[{access_token:token+"-short",permissions:SCOPES}]});
    }
    if(u.pathname==="/access_token"){assert.equal(u.searchParams.get("grant_type"),"ig_exchange_token");return response({access_token:token,expires_in:60*86400});}
    assert.deepEqual(u.searchParams.get("fields"),"id,user_id,username");
    assert.equal(u.searchParams.has("access_token"),false);
    assert.equal(init.headers.Authorization,"Bearer "+token);
    return response({user_id:wrong?other:user,username:"mrschwanberg"});
  };
  const out=await connectCredential(cfg,"1234567890_test",fx(),now);
  assert.deepEqual(out,{token,issuedAt:now,expiresAt:now+60*day,publishScope:true});
  await assert.rejects(connectCredential(cfg,"1234567890_test",fx(true),now),/wrong_account/);
});
test("encrypted credential is tied to tenant and account",async()=>{
  const blob=await seal(cfg,good);
  assert(!blob.includes(token));
  assert.deepEqual(await unseal(cfg,blob),good);
  await assert.rejects(unseal({...cfg,account:other},blob));
  await assert.rejects(unseal({...cfg,business:"aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee"},blob));
});
test("live token refreshes near expiry, but expired credentials require consent",async()=>{
  const now=Date.now();
  await assert.rejects(refreshCredential(cfg,{...good,expiresAt:now-1},async()=>assert.fail("no request"),now),/reconnect/);
  assert.equal(await refreshCredential(cfg,good,async()=>assert.fail("no request"),now),good);
  let calls=0;
  const refreshed=await refreshCredential(cfg,{...good,issuedAt:now-55*day,expiresAt:now+5*day},async(url,init)=>{
    calls++; const u=new URL(url);
    if(u.pathname==="/refresh_access_token"){assert.equal(u.searchParams.get("grant_type"),"ig_refresh_token");return response({access_token:token+"-refreshed",expires_in:60*86400});}
    assert.equal(init.headers.Authorization,"Bearer "+token+"-refreshed");
    return response({user_id:user,username:"mrschwanberg"});
  },now);
  assert.equal(calls,2);assert.equal(refreshed.expiresAt,now+60*day);
});
test("only owner-domain WordPress JPEG files may be sent to Instagram",()=>{
  assert(eligibleImage(photo));
  for(const u of ["http://markusruess.at/wp-content/uploads/2026/12/photo.jpg","https://markusruess.at.evil.invalid/wp-content/uploads/2026/12/photo.jpg",photo+"?token=x",photo.replace("12/","12/%2f"),photo.replace(".jpg",".pdf"),photo.replace("https://","https://secret@")])assert(!eligibleImage(u));
});
test("photo publication requires exact owner and a finished container",async()=>{
  const visited=[];let checks=0;
  const fx=async(url,init)=>{
    const u=new URL(url);visited.push(u.pathname);
    assert.equal(u.origin,"https://graph.instagram.com");assert.equal(init.headers.Authorization,"Bearer "+token);
    if(u.pathname.endsWith("/me"))return response({user_id:user,username:"mrschwanberg"});
    if(u.pathname.endsWith("/media")){assert.equal(init.body.get("image_url"),photo);return response({id:"333333333333"});}
    if(u.pathname.endsWith("/333333333333"))return response({status_code:++checks===1?"IN_PROGRESS":"FINISHED"});
    assert.equal(init.body.get("creation_id"),"333333333333");return response({id:"444444444444"});
  };
  const id=await preparePhoto(cfg,good,{imageUrl:photo,caption:"Test only"},fx);
  assert.equal(await releasePhoto(cfg,good,id,fx,()=>Promise.resolve()),"444444444444");
  assert.deepEqual(visited,["/v27.0/me","/v27.0/"+user+"/media","/v27.0/333333333333","/v27.0/333333333333","/v27.0/"+user+"/media_publish"]);
  await assert.rejects(preparePhoto({...cfg,enableWrite:false},good,{imageUrl:photo,caption:"Test only"},async()=>assert.fail("no request")),/disabled/);
  await assert.rejects(releasePhoto(cfg,good,id,async()=>response({status_code:"ERROR"})),/not_ready/);
});

test("scheduler is default-off and accepts only its exact dedicated secret",async()=>{
  const secret="x".repeat(43), env=new Map([["MARKUS_INSTAGRAM_SCHEDULER_SECRET",secret]]);
  assert.equal(await schedulerAllowed(env,secret),false);
  env.set("MARKUS_INSTAGRAM_SCHEDULER_ENABLED","true");
  for(const provided of [null,"",secret+"x","y"+secret.slice(1)])assert.equal(await schedulerAllowed(env,provided),false);
  assert.equal(await schedulerAllowed(env,secret),true);
});
test("photo schedules must be future and cannot exceed 90 days",()=>{
  const now=Date.parse("2026-12-03T18:00:00Z");
  for(const value of [null,"nonsense","2026-12-03T18:00:00Z","2027-03-04T00:00:00Z"])assert.equal(scheduleDate(value,now),null);
  assert.equal(scheduleDate("2026-12-04T07:30:00+01:00",now),"2026-12-04T06:30:00.000Z");
});
