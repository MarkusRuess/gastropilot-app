import test from "node:test";
import assert from "node:assert/strict";
import { guardedPhotoOrderFetch } from "./judith-ai-photo-order-budget.mjs";

test("blocks the provider call when the reservation is denied", async () => {
  let calls = 0;
  const response = await guardedPhotoOrderFetch(async () => { calls++; }, async () => false, "https://provider", {});
  assert.equal(response.status, 503);
  assert.equal(response.headers.get("X-Photo-AI-Budget"), "blocked");
  assert.equal(calls, 0);
});

test("reserves before each provider attempt", async () => {
  const order = [];
  const response = await guardedPhotoOrderFetch(
    async (...args) => { order.push(["fetch", ...args]); return new Response("ok"); },
    async () => { order.push(["reserve"]); return true; },
    "https://api.openai.com/v1/chat/completions",
    { method: "POST" },
  );
  assert.equal(await response.text(), "ok");
  assert.deepEqual(order, [
    ["reserve"],
    ["fetch", "https://api.openai.com/v1/chat/completions", { method: "POST" }],
  ]);
});

test("fails closed when the reservation service throws", async () => {
  let calls = 0;
  const response = await guardedPhotoOrderFetch(async () => { calls++; }, async () => { throw new Error("offline"); });
  assert.equal(response.status, 503);
  assert.equal(calls, 0);
});
