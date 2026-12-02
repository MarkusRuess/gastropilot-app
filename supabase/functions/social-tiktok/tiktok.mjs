export const SITE = "https://genussweltbaden.at";
export const REDIRECT = SITE + "/social/";
export const USERNAME = "judithunddietorten";
export const SCOPES = ["user.info.basic", "user.info.profile", "user.info.stats", "video.list"];
const API = "https://open.tiktokapis.com";
const enc = new TextEncoder();
const dec = new TextDecoder();
const hex = (bytes) => Array.from(bytes, (n) => n.toString(16).padStart(2, "0")).join("");
const b64 = (bytes) => btoa(Array.from(bytes, (n) => String.fromCharCode(n)).join(""));
const unb64 = (value) => Uint8Array.from(atob(value), (c) => c.charCodeAt(0));
export const uuid = (value) => typeof value === "string" && /^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/i.test(value);
export const allowed = (configured, business, role) => uuid(configured) && business === configured && ["owner","admin"].includes(role);
export const newState = () => "tt." + hex(crypto.getRandomValues(new Uint8Array(32)));
export async function hashState(value) {
  if (typeof value !== "string" || !/^tt\.[a-f0-9]{64}$/.test(value)) return null;
  return hex(new Uint8Array(await crypto.subtle.digest("SHA-256", enc.encode(value))));
}

export function config(env) {
  const business = env.get("TIKTOK_JUDITH_BUSINESS_ID"), client = env.get("TIKTOK_CLIENT_KEY"), secret = env.get("TIKTOK_CLIENT_SECRET");
  try {
    const key = unb64(env.get("TIKTOK_TOKEN_KEY") || "");
    return uuid(business) && client && secret && key.length === 32 ? { business, client, secret, key } : null;
  } catch { return null; }
}

export function authorize(client, state) {
  const url = new URL("https://www.tiktok.com/v2/auth/authorize/");
  url.search = new URLSearchParams({ client_key: client, redirect_uri: REDIRECT, response_type: "code", scope: SCOPES.join(","), state }).toString();
  return url.href;
}

async function cryptKey(key) {
  return crypto.subtle.importKey("raw", key, "AES-GCM", false, ["encrypt","decrypt"]);
}
const aad = (business, account) => enc.encode(JSON.stringify(["tiktok.v1", business, account]));
export async function seal(tokens, key, business, account) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ciphertext = new Uint8Array(await crypto.subtle.encrypt({ name:"AES-GCM", iv, additionalData:aad(business,account) }, await cryptKey(key), enc.encode(JSON.stringify(tokens))));
  return b64(new Uint8Array([...iv,...ciphertext]));
}
export async function unseal(value, key, business, account) {
  const bytes = unb64(value);
  return JSON.parse(dec.decode(await crypto.subtle.decrypt({ name:"AES-GCM", iv:bytes.slice(0,12), additionalData:aad(business,account) }, await cryptKey(key), bytes.slice(12))));
}

async function provider(path, init, fetcher) {
  const result = await fetcher(API + path, { ...init, redirect:"error", signal:AbortSignal.timeout(8000) });
  const resultBody = await result.json().catch(() => ({}));
  if (!result.ok || (resultBody.error && resultBody.error.code !== "ok")) {
    if (resultBody.error === "invalid_grant" || resultBody.error?.code === "access_token_invalid" || resultBody.error?.code === "scope_not_authorized") {
      throw new Error("tiktok_reconnect");
    }
    throw new Error("tiktok_provider_error");
  }
  return resultBody;
}

export async function exchange(cfg, input, fetcher = fetch) {
  const grant = input.code
    ? { grant_type:"authorization_code", code:input.code, redirect_uri:REDIRECT }
    : { grant_type:"refresh_token", refresh_token:input.refresh };
  const form = new URLSearchParams({ client_key:cfg.client, client_secret:cfg.secret, ...grant });
  const result = await provider("/v2/oauth/token/", { method:"POST", headers:{"Content-Type":"application/x-www-form-urlencoded"}, body:form }, fetcher);
  if (!SCOPES.every((scope) => String(result.scope || "").split(/[,\s]+/).includes(scope)) ||
      ![result.open_id, result.access_token, result.refresh_token].every((v) => typeof v === "string" && v.length && v.length < 8192) ||
      ![result.expires_in,result.refresh_expires_in].every((v) => Number.isSafeInteger(v) && v > 0 && v <= 366*86400)) throw new Error("tiktok_missing_permissions");
  return { account:result.open_id, access:result.access_token, refresh:result.refresh_token, accessSeconds:result.expires_in, refreshSeconds:result.refresh_expires_in };
}

async function userInfo(access, fetcher) {
  return (await provider("/v2/user/info/?fields=open_id,username,follower_count,likes_count,video_count", {
    headers:{ Authorization:"Bearer " + access },
  }, fetcher)).data?.user;
}

export function assertAccount(user, account) {
  if (user?.open_id !== account || user?.username?.toLowerCase() !== USERNAME) throw new Error("tiktok_wrong_account");
}

const count = (n) => Number.isSafeInteger(n) && n >= 0 ? n : null;
export async function verifyAccount(access, account, fetcher = fetch) { assertAccount(await userInfo(access, fetcher), account); }
export async function snapshot(access, account, fetcher = fetch) {
  const user = await userInfo(access, fetcher);
  assertAccount(user, account);
  const { data } = await provider("/v2/video/list/?fields=id,create_time,title,view_count,like_count,comment_count,share_count", {
    method:"POST", headers:{ Authorization:"Bearer " + access, "Content-Type":"application/json" }, body:JSON.stringify({max_count:10}),
  }, fetcher);
  if (!data || !Array.isArray(data.videos)) throw new Error("tiktok_provider_error");
  return {
    username:USERNAME, followers:count(user.follower_count), likes:count(user.likes_count), videos:count(user.video_count),
    recent:data.videos.slice(0,10).filter((v) => typeof v.id === "string" && /^\d+$/.test(v.id)).map((v) => ({
      title:typeof v.title === "string" ? v.title.slice(0,200) : "",
      url:`https://www.tiktok.com/@${USERNAME}/video/${v.id}`,
      views:count(v.view_count), likes:count(v.like_count), comments:count(v.comment_count), shares:count(v.share_count),
    })),
  };
}
