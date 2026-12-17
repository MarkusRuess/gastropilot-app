import {createHash, randomBytes, timingSafeEqual} from 'node:crypto';

const scopes = Object.freeze(['tweet.read','users.read','offline.access']);
const tokenEndpoint = 'https://api.x.com/2/oauth2/token';
const meEndpoint = 'https://api.x.com/2/users/me';
const slug = v => typeof v === 'string' && /^[a-zA-Z0-9._~-]{43,128}$/.test(v);
const token = v => typeof v === 'string' && /^[a-zA-Z0-9._~+\/=-]{1,2048}$/.test(v);
const uid = v => typeof v === 'string' && /^\d{1,32}$/.test(v);
const handle = v => typeof v === 'string' && /^[a-zA-Z0-9_]{1,15}$/.test(v);
const same = (a,b) => slug(a) && slug(b) && a.length === b.length && timingSafeEqual(Buffer.from(a),Buffer.from(b));

export function createOAuthReader({
  enabled = false, clientId, clientSecret, callbackUrl, expectedHandle, fetchImpl = globalThis.fetch
} = {}) {
  let callback;
  try { callback = new URL(callbackUrl); } catch { callback = null; }
  const ready = enabled === true && token(clientId) && token(clientSecret) && handle(expectedHandle)
    && callback?.protocol === 'https:' && !callback.username && !callback.password && !callback.search && !callback.hash;

  // Persist state/verifier in the server only, tied to the signed-in owner.
  function begin(now = Date.now()) {
    if (!ready) return {status:'disabled'};
    const state = randomBytes(32).toString('base64url');
    const verifier = randomBytes(32).toString('base64url');
    const authorize = new URL('https://x.com/i/oauth2/authorize');
    authorize.search = new URLSearchParams({
      response_type:'code',client_id:clientId,redirect_uri:callback.href,
      scope:scopes.join(' '),state,code_challenge:createHash('sha256').update(verifier).digest('base64url'),
      code_challenge_method:'S256'
    });
    return {status:'authorize', url:authorize.href, serverOnly:{state,verifier,expiresAt:now+5*60*1000}};
  }

  async function exchange(fields) {
    try {
      const result = await fetchImpl(tokenEndpoint,{
        method:'POST', redirect:'error', signal:AbortSignal.timeout(10000),
        headers:{Authorization:'Basic '+Buffer.from(clientId+':'+clientSecret).toString('base64'),
          'Content-Type':'application/x-www-form-urlencoded'}, body:new URLSearchParams(fields).toString()
      });
      if (!result.ok) {
        const problem = await result.json().catch(()=>({}));
        return {status:problem?.error==='invalid_grant'?'reauthorization_required':'token_unavailable'};
      }
      const pair = await result.json();
      const grants = typeof pair.scope === 'string' ? pair.scope.split(/\s+/).filter(Boolean) : [];
      if (scopes.some(s=>!grants.includes(s)) || grants.some(s=>!scopes.includes(s)) ||
          !token(pair.access_token) || !token(pair.refresh_token) ||
          !Number.isSafeInteger(pair.expires_in) || pair.expires_in < 1 ||
          String(pair.token_type).toLowerCase() !== 'bearer') return {status:'token_unavailable'};
      return {status:'token_ready', serverOnly:{accessToken:pair.access_token,refreshToken:pair.refresh_token,expiresIn:pair.expires_in}};
    } catch { return {status:'token_unavailable'}; }
  }

  async function readAccount(accessToken, reserveRead, expectedId) {
    if (typeof reserveRead !== 'function') return {status:'budget_not_available'};
    try { if (await reserveRead() !== true) return {status:'budget_not_available'}; }
    catch { return {status:'budget_not_available'}; }
    try {
      const res = await fetchImpl(meEndpoint,{method:'GET',redirect:'error',signal:AbortSignal.timeout(10000),
        headers:{Authorization:'Bearer '+accessToken}});
      if (!res.ok) return {status:res.status===401?'reauthorization_required':'account_unavailable',providerStatus:res.status};
      const {data} = await res.json();
      if (!data || !uid(data.id) || !handle(data.username) ||
          data.username.toLowerCase()!==expectedHandle.toLowerCase() ||
          (expectedId !== undefined && data.id!==expectedId)) return {status:'wrong_account'};
      return {status:'account_verified',account:{id:data.id,handle:data.username}};
    } catch { return {status:'account_unavailable'}; }
  }

  // complete and refresh are backend-only; never serialize serverOnly to the browser.
  // consumeState must atomically consume a single-use record scoped to the signed-in owner.
  async function complete({state,code,consumeState,reserveRead,expectedId,now=Date.now()}={}) {
    if (!ready) return {status:'disabled'};
    if (!slug(state) || !token(code) || typeof consumeState!=='function' || (expectedId!==undefined&&!uid(expectedId)))
      return {status:'invalid_callback'};
    let entry;
    try { entry=await consumeState(state); } catch { return {status:'invalid_callback'}; }
    if (!entry || !same(entry.state,state) || !slug(entry.verifier) ||
        !Number.isSafeInteger(entry.expiresAt) || entry.expiresAt<=now) return {status:'invalid_callback'};
    // Acquire the usage approval before exchanging the one-use code.
    if (typeof reserveRead!=='function') return {status:'budget_not_available'};
    try { if (await reserveRead()!==true) return {status:'budget_not_available'}; }
    catch { return {status:'budget_not_available'}; }
    const result=await exchange({grant_type:'authorization_code',code,code_verifier:entry.verifier,redirect_uri:callback.href});
    if (result.status!=='token_ready') return result;
    const verified=await readAccount(result.serverOnly.accessToken,async()=>true,expectedId);
    return verified.status==='account_verified'?{...verified,serverOnly:result.serverOnly}:verified;
  }

  // Caller must hold a per-account lock and atomically replace the rotated token.
  async function refresh(refreshToken) {
    if (!ready) return {status:'disabled'};
    if (!token(refreshToken)) return {status:'reauthorization_required'};
    return exchange({grant_type:'refresh_token',refresh_token:refreshToken});
  }

  return {begin,complete,refresh};
}
