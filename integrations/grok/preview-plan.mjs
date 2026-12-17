// Pure planning function. No secrets, HTTP calls, deployment, or spending.
const VIDEO_PRICE_CENTS = 31; // 10 s × $0.03/s + one image × $0.01; verify before live.
const fields = new Set(["project", "purpose", "assetId", "assetApproved", "dataClass"]);
export function planGrokPreview(job, assets, budget) {
  if (!job || Object.keys(job).some(key => !fields.has(key))) return {status:"invalid"};
  // Initial pilot: only public material for one editorial use case.
  // Expanding projects and capabilities requires a separate reviewed policy.
  if (job.project !== "judith" || job.purpose !== "video-preview"
      || job.dataClass !== "public-owned" || job.assetApproved !== true)
    return {status:"not_allowed"};
  if (!Object.hasOwn(assets ?? {}, job.assetId)) return {status:"asset_not_found"};
  const asset = assets[job.assetId];
  if (!asset || asset.project !== job.project || asset.publicOwned !== true)
    return {status:"asset_not_allowed"};
  let url;
  try { url = new URL(asset.url); } catch { return {status:"asset_not_allowed"}; }
  if (url.origin !== "https://judithwalli.at" || url.username || url.password ||
      url.search || url.hash ||
      !/^\/wp-content\/uploads\/\d{4}\/\d{2}\/[\p{L}\p{N}_.%()-]+\.(?:jpe?g|png)$/iu.test(url.pathname))
    return {status:"asset_not_allowed"};
  if (!budget || budget.currency !== "USD" || !Number.isSafeInteger(budget.remainingCents)
      || budget.remainingCents < VIDEO_PRICE_CENTS) return {status:"budget_not_available"};
  return {
    status:"preview_plan_only",
    estimateUsdCents:VIDEO_PRICE_CENTS,
    model:"grok-imagine-video-1.5-lite",
    duration:10, resolution:"720p", aspectRatio:"9:16",
    assetUrl:url.href,
    publish:false
  };
}
