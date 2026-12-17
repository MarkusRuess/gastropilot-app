import { planGrokPreview } from './preview-plan.mjs';

const origin = 'https://api.x.ai';
const validId = id => typeof id === 'string' && /^[A-Za-z0-9_-]{1,200}$/.test(id);
const unknown = Object.freeze({status:'submission_unknown', retry:false});
const prompt = 'Create a gentle camera push-in on the real pastry in the source image. Keep the product faithful. No added text, no faces and no branding changes.';

export function createGrokVideoClient({apiKey, fetchImpl = globalThis.fetch, enabled = false} = {}) {
  const available = enabled === true && typeof apiKey === 'string' && /^[!-~]{8,512}$/.test(apiKey);
  const headers = () => ({Authorization:'Bearer ' + apiKey, 'Content-Type':'application/json'});
  const request = (path, init) => fetchImpl(origin + path, {
    ...init, headers:headers(), redirect:'error', signal:AbortSignal.timeout(15000)
  });

  // Not an HTTP handler. Caller must authenticate as owner and use a durable,
  // atomic budget reservation + one-time job claim in production.
  async function submit({jobId, job, assets, budget, claimOnce} = {}) {
    if (!available) return {status:'disabled'};
    if (!validId(jobId) || typeof claimOnce !== 'function') return {status:'invalid'};
    const plan = planGrokPreview(job, assets, budget);
    if (plan.status !== 'preview_plan_only') return plan;
    try {
      if (await claimOnce({jobId, project:job.project, cents:plan.estimateUsdCents, currency:'USD'}) !== true)
        return {status:'not_claimed'};
    } catch { return {status:'claim_unavailable'}; }
    try {
      const response = await request('/v1/videos/generations', {
        method:'POST',
        body:JSON.stringify({model:plan.model, duration:plan.duration, resolution:plan.resolution,
          aspect_ratio:plan.aspectRatio, image:{url:plan.assetUrl}, prompt})
      });
      if ([400,401,403,402,422,429].includes(response.status))
        return {status:'rejected', providerStatus:response.status, retry:false};
      if (!response.ok) return unknown;
      const result = await response.json();
      return validId(result?.request_id) ? {status:'submitted', requestId:result.request_id} : unknown;
    } catch { return unknown; }
  }

  async function status(requestId) {
    if (!available) return {status:'disabled'};
    if (!validId(requestId)) return {status:'invalid'};
    try {
      const response = await request('/v1/videos/' + requestId, {method:'GET'});
      if (!response.ok) return {status:'status_unavailable', providerStatus:response.status};
      const result = await response.json();
      if (['failed','expired','pending','processing','queued','in_progress'].includes(result?.status))
        return {status:result.status};
      // Provider locations are private and possibly expire; do not log or fetch here.
      if (result?.status === 'done' && typeof result.video?.url === 'string') {
        const video = new URL(result.video.url);
        if (video.protocol === 'https:' && !video.username && !video.password)
          return {status:'done', privateResultUrl:video.href};
      }
      return {status:'status_unavailable'};
    } catch { return {status:'status_unavailable'}; }
  }
  return {submit, status};
}
