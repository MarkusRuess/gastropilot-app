import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { allowed, authorize, config, exchange, hashState, newState, REDIRECT, SCOPES, seal, snapshot, unseal, verifyAccount } from "../supabase/functions/social-tiktok/tiktok.mjs";
import { isTikTokState } from "./tiktok-ui.mjs";

const business = "aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa";
const other = "bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb";
const key = new Uint8Array(32).fill(17);
const user = {open_id:"account",username:"JudithunddieTorten",follower_count:201,likes_count:318,video_count:13};
const oauth = {open_id:"account",access_token:"access",refresh_token:"refresh",expires_in:86400,refresh_expires_in:31536000,scope:SCOPES.join(",")};
const reply = (data,status=200) => Response.json(data,{status});

test("only owner/admin of the exact configured Judith tenant may proceed", () => {
  for (const role of ["owner","admin"]) assert.equal(allowed(business,business,role),true);
  for (const role of [undefined,"staff","member","viewer"]) assert.equal(allowed(business,business,role),false);
  assert.equal(allowed(business,other,"owner"),false);
  assert.equal(allowed(undefined,undefined,"owner"),false);
  assert.equal(config(new Map()),null);
  const c = config(new Map([["TIKTOK_JUDITH_BUSINESS_ID",business],["TIKTOK_CLIENT_KEY","client"],
    ["TIKTOK_CLIENT_SECRET","secret"],["TIKTOK_TOKEN_KEY",Buffer.from(key).toString("base64")]]));
  assert.equal(c.client,"client");
});
test("OAuth uses official host, fixed callback, provider-bound random state and no write scopes",async()=>{
  const state=newState();
  assert.ok(isTikTokState(state));
  assert.notEqual(state,newState());
  assert.match(await hashState(state),/^[a-f0-9]{64}$/);
  assert.equal(await hashState(state.slice(3)),null);
  const url = new URL(authorize("app",state));
  assert.equal(url.origin,"https://www.tiktok.com");
  assert.equal(url.searchParams.get("redirect_uri"),REDIRECT);
  assert.deepEqual(url.searchParams.get("scope").split(","),SCOPES);
  assert.ok(SCOPES.every(x=>!x.includes("publish") && !x.includes("upload")));
});
test("tokens can only be decrypted with the matching tenant and account",async()=>{
  const value = await seal({access:"sensitive",refresh:"private"},key,business,"account");
  assert.ok(!value.includes("sensitive"));
  assert.notEqual(value,await seal({access:"sensitive",refresh:"private"},key,business,"account"));
  assert.deepEqual(await unseal(value,key,business,"account"),{access:"sensitive",refresh:"private"});
  await assert.rejects(unseal(value,key,other,"account"));
  await assert.rejects(unseal(value,key,business,"other"));
});
test("code exchange and refresh use POST, a fixed origin and the intended secrets",async()=>{
  for (const input of [{code:"opaque.auth-code"},{refresh:"old"}]) {
    const exchanged = await exchange({client:"client",secret:"key-secret"},input,async(url,init)=>{
      assert.equal(url,"https://open.tiktokapis.com/v2/oauth/token/");
      assert.equal(init.redirect,"error"); assert.equal(init.method,"POST");
      assert.equal(init.body.get("client_secret"),"key-secret");
      if(input.code) assert.equal(init.body.get("redirect_uri"),REDIRECT);
      else assert.equal(init.body.get("refresh_token"),"old");
      return reply(oauth);
    });
    assert.equal(exchanged.refresh,"refresh");
  }
  await assert.rejects(exchange({}, {code:"fake"}, async()=>reply({...oauth,scope:"user.info.basic"})),/tiktok_missing_permissions/);
  await assert.rejects(exchange({}, {refresh:"old"}, async()=>reply({error:"invalid_grant"},400)),/tiktok_reconnect/);
});
test("an account other than @judithunddietorten is refused",async()=>{
  await assert.rejects(verifyAccount("abc","account",async()=>reply({data:{user:{...user,username:"different"}}})),/tiktok_wrong_account/);
  await assert.rejects(verifyAccount("abc","different",async()=>reply({data:{user}})),/tiktok_wrong_account/);
});
test("profile and video counters contain no credentials or guessed counts",async()=>{
  const stats = await snapshot("secret-token","account",async(url, options)=>{
    assert.equal(options.headers.Authorization,"Bearer secret-token");
    assert.ok(!url.includes("secret-token"));
    if(url.includes("/user/info/")) return reply({data:{user},error:{code:"ok"}});
    assert.equal(options.body,'{"max_count":10}');
    return reply({data:{videos:[{id:"123",title:"Torte",view_count:0,comment_count:3},{id:"bad"}]},error:{code:"ok"}});
  });
  assert.equal(stats.followers,201);
  assert.equal(stats.recent[0].views,0);
  assert.equal(stats.recent[0].likes,null);
  assert.equal(stats.recent.length,1);
  assert.equal(stats.recent[0].url,"https://www.tiktok.com/@judithunddietorten/video/123");
  assert.ok(!JSON.stringify(stats).includes("secret-token"));
});
test("storage and callback fail closed before using any authorization code",async()=>{
  const read=(p)=>readFile(new URL(p,import.meta.url),"utf8");
  const [sql,server,sw,app,mirror,html]=await Promise.all([
    read("../supabase/migrations/20261202214500_social_tiktok.sql"),
    read("../supabase/functions/social-tiktok/index.ts"),read("./sw.js"),read("./app.js"),read("./app.mjs"),read("./index.html")]);
  assert.match(sql,/enable row level security/g);
  assert.match(sql,/from public, anon, authenticated/);
  assert.match(server,/delete\(\).eq\("state_hash",hash\)[\s\S]*?eq\("user_id",auth.user.id\).gt\("expires_at",now\(\)\)/);
  assert.ok(server.indexOf("if (!claimed)")<server.indexOf("await exchange(cfg,{code"));
  assert.match(sw,/searchParams.has\("code"\).*return/);
  assert.match(html,/<meta name="referrer" content="no-referrer">/);
  assert.equal(app,mirror);
});
