import test from "node:test";
import assert from "node:assert/strict";
import { buildSummaryMetrics, formatMetricValue, latestSnapshotByProvider } from "./analytics.mjs";

const snapshots = [
  { provider: "instagram", fetched_at: "2026-11-28T15:00:00Z", data: { followers_current: 4209, views_30d: 44664 } },
  { provider: "google_analytics4", fetched_at: "2026-11-28T15:00:00Z", data: { generate_lead_30d: 59, purchase_revenue_30d: 219.46 } },
];

test("summary uses available metrics and preserves their source periods", () => {
  assert.deepEqual(buildSummaryMetrics(snapshots).map(x => x.value), [4209, 44664, 59, 219.46]);
});

test("missing source metrics stay unavailable instead of becoming false zeroes", () => {
  assert.equal(buildSummaryMetrics([])[0].value, null);
  assert.equal(formatMetricValue(null), "—");
});

test("latest provider snapshot wins and unknown providers are ignored", () => {
  const rows = latestSnapshotByProvider([
    ...snapshots,
    { provider: "instagram", fetched_at: "2026-11-29T15:00:00Z", data: { followers_current: 4210 } },
    { provider: "unknown", fetched_at: "2026-11-30T15:00:00Z", data: { value: 1 } },
  ]);
  assert.equal(rows.instagram.data.followers_current, 4210);
  assert.equal(rows.unknown, undefined);
});

test("formats EUR, percentages, ratings, and counts in Austrian notation", () => {
  assert.equal(formatMetricValue(219.46, "EUR"), "219,46 €");
  assert.equal(formatMetricValue(0.0541, "percent"), "5,41 %");
  assert.equal(formatMetricValue(4.6, "rating"), "4,6 / 5");
  assert.equal(formatMetricValue(14282), "14.282");
});
