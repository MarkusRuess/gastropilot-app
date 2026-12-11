// Isolated configuration and provider identity checks for the Friedrich tenant.
import { encryptToken } from "./meta.mjs";

export const FRIEDRICH_BUSINESS_ID = "6a5484d1-daf6-4263-897d-24cdf536aa29";
export const FRIEDRICH_FACEBOOK_ID = "112662720577861";
export const FRIEDRICH_INSTAGRAM_HANDLE = "_dasfriedrich";
const APP_ID = "29292130093748775";
const configIds = { facebook: "1937624270539447", instagram: "1633934621314409" };
const redirectUri = "https://genussweltbaden.at/social/";
const graph = "https://graph.facebook.com/v27.0";
export const friedrichPlatform = (value) => value === "facebook" || value === "instagram" ? value : null;

export function friedrichMetaConfig(env, platform) {
  if (!friedrichPlatform(platform)) return null;
  const secret = env.get("FRIEDRICH_META_APP_SECRET");
  const encoded = env.get("FRIEDRICH_META_TOKEN_KEY");
  const target = platform === "facebook" ? FRIEDRICH_FACEBOOK_ID : env.get("FRIEDRICH_META_INSTAGRAM_ID");
  if (!secret || !encoded || !/^\d{6,25}$/.test(target ?? "")) return null;
  const key = Uint8Array.from(atob(encoded), c => c.charCodeAt(0));
  return key.length === 32 ? { appId: APP_ID, secret, target, key, platform } : null;
}

export function friedrichLoginUrl(platform, state) {
  const validated = friedrichPlatform(platform);
  if (!validated || !/^[0-9a-f]{64}$/.test(state)) throw new Error("invalid_friedrich_login");
  const url = new URL("https://www.facebook.com/v27.0/dialog/oauth");
  url.search = new URLSearchParams({
    client_id: APP_ID, redirect_uri: redirectUri, response_type: "code",
    override_default_response_type: "true", config_id: configIds[validated], state,
  }).toString();
  return url.href;
}

export function friedrichSessionMatches(candidates, platform) {
  return friedrichPlatform(platform) !== null && candidates?.friedrichOAuth === platform;
}

export function friedrichCandidateMatches(candidate, config) {
  return !!candidate && !!config && candidate.platform === config.platform &&
    candidate.id === config.target && candidate.pageId === FRIEDRICH_FACEBOOK_ID;
}

async function getAccount(token, config, fetchImpl) {
  if (!config || !/^[0-9]{6,25}$/.test(config.target) ||
      !friedrichPlatform(config.platform) ||
      (config.platform === "facebook" && config.target !== FRIEDRICH_FACEBOOK_ID)) {
    throw new Error("invalid_friedrich_target");
  }
  const url = new URL(graph + "/" + config.target);
  url.searchParams.set("fields", config.platform === "facebook" ? "id,name,access_token" : "id,username");
  const response = await fetchImpl(url.href, {
    headers: { Authorization: "Bearer " + token, Accept: "application/json" },
    redirect: "error", signal: AbortSignal.timeout(12000),
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok || result.error || result.id !== config.target) throw new Error("friedrich_meta_account_unavailable");
  if (config.platform === "instagram" &&
      String(result.username).toLowerCase() !== FRIEDRICH_INSTAGRAM_HANDLE) {
    throw new Error("friedrich_meta_account_mismatch");
  }
  if (config.platform === "facebook" && typeof result.access_token !== "string") {
    throw new Error("friedrich_page_token_missing");
  }
  return result;
}

// Only mark a token write-capable after Meta returns the exact application and scope.
export async function friedrichScopeVerified(token, config, fetchImpl = fetch, now = Date.now()) {
  const scope = config?.platform === "facebook" ? "pages_manage_posts" :
    config?.platform === "instagram" ? "instagram_content_publish" : null;
  if (!scope || !config.secret || typeof token !== "string" || !token) return false;
  const url = new URL(graph + "/debug_token");
  url.searchParams.set("input_token", token);
  try {
    const response = await fetchImpl(url.href, {
      headers: { Authorization: "Bearer " + config.appId + "|" + config.secret, Accept: "application/json" },
      redirect: "error", signal: AbortSignal.timeout(12000),
    });
    if (!response.ok) return false;
    const { data } = await response.json();
    return data?.is_valid === true && String(data.app_id) === config.appId &&
      Array.isArray(data.scopes) && data.scopes.includes(scope) &&
      (data.expires_at === undefined || data.expires_at === 0 ||
        (typeof data.expires_at === "number" && data.expires_at * 1000 > now));
  } catch { return false; }
}

export async function friedrichCandidates(token, config, fetchImpl = fetch, verifyWrite = false) {
  if (typeof token !== "string" || !token) throw new Error("friedrich_meta_token_missing");
  const result = await getAccount(token, config, fetchImpl);
  const credentials = config.platform === "facebook" ? result.access_token : token;
  const aad = [FRIEDRICH_BUSINESS_ID, config.platform, config.target].join(":");
  return [{
    id: config.target, platform: config.platform, pageId: FRIEDRICH_FACEBOOK_ID,
    name: config.platform === "facebook" ? "Das Friedrich" : FRIEDRICH_INSTAGRAM_HANDLE,
    publishScopeVerified: verifyWrite && await friedrichScopeVerified(credentials, config, fetchImpl),
    encrypted: await encryptToken(credentials, config.key, aad),
  }];
}
