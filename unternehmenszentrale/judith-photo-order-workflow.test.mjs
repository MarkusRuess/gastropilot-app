import assert from "node:assert/strict";
import { photoOrderDecision } from "../supabase/functions/judith-ai-photo-order/workflow.mjs";

const inquiry = photoOrderDecision({ name: " Anna ", details: "Sachertorte", date: "" });
assert.deepEqual(inquiry, {
  ok: true, name: "Anna", date: null, details: "Sachertorte", status: "inquiry",
});

const confirmed = photoOrderDecision({
  name: "Anna", details: "Sachertorte", date: "2026-12-12", confirmed: true,
});
assert.equal(confirmed.status, "confirmed");
assert.equal(confirmed.date, "2026-12-12");

for (const input of [
  { name: "Anna", details: "Sachertorte", confirmed: true },
  { name: "", details: "Sachertorte" },
  { name: "Anna", details: "" },
  { name: "Anna", details: "Sachertorte", date: "12.12.2026" },
  { name: "Anna", details: "Sachertorte", date: "2026-02-30" },
]) {
  assert.equal(photoOrderDecision(input).ok, false);
}
console.log("Judith photo inquiry workflow: 7 checks passed");
