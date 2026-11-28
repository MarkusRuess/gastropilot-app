const ALLOWED_PROVIDERS = new Set(["instagram","google_analytics4","google_search_console","google_business_profile","meta_monetization"]);

export function latestSnapshotByProvider(snapshots = []) {
  const latest = {};
  for (const row of Array.isArray(snapshots) ? snapshots : []) {
    if (!ALLOWED_PROVIDERS.has(row?.provider) || !row?.data || typeof row.data !== "object" || Array.isArray(row.data)) continue;
    const current = latest[row.provider];
    const rowTime = Date.parse(row.fetched_at || row.period_end || "");
    const currentTime = Date.parse(current?.fetched_at || current?.period_end || "");
    if (!current || (Number.isFinite(rowTime) && (!Number.isFinite(currentTime) || rowTime >= currentTime))) latest[row.provider] = row;
  }
  return latest;
}

function numeric(data, key) {
  const value = data?.[key];
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

export function buildSummaryMetrics(snapshots = []) {
  const latest = latestSnapshotByProvider(snapshots);
  const instagram = latest.instagram?.data;
  const ga4 = latest.google_analytics4?.data;
  return [
    { key: "instagram-followers", label: "Instagram-Follower", value: numeric(instagram, "followers_current"), unit: "count", note: "Profilstand" },
    { key: "instagram-views", label: "Instagram-Aufrufe", value: numeric(instagram, "views_30d"), unit: "count", note: "letzte 30 Tage" },
    { key: "ga4-leads", label: "Website-Anfragen (GA4)", value: numeric(ga4, "generate_lead_30d"), unit: "count", note: "erfasste Lead-Events" },
    { key: "ga4-revenue", label: "Website-Umsatz (GA4)", value: numeric(ga4, "purchase_revenue_30d"), unit: "EUR", note: "Trackingwert, keine Buchhaltung" },
  ];
}

export function formatMetricValue(value, unit = "count", locale = "de-AT") {
  if (typeof value !== "number" || !Number.isFinite(value)) return "—";
  if (unit === "EUR") return new Intl.NumberFormat(locale, { style: "currency", currency: "EUR", maximumFractionDigits: 2 }).format(value);
  if (unit === "percent") return new Intl.NumberFormat(locale, { style: "percent", maximumFractionDigits: 2 }).format(value);
  if (unit === "position" || unit === "rating") return new Intl.NumberFormat(locale, { maximumFractionDigits: 1 }).format(value) + (unit === "rating" ? " / 5" : "");
  return new Intl.NumberFormat(locale, { maximumFractionDigits: 0 }).format(value);
}
