import { FRIEDRICH_BUSINESS_ID, FRIEDRICH_FACEBOOK_ID, FRIEDRICH_INSTAGRAM_HANDLE } from "./friedrich-meta.mjs";
const encoder = new TextEncoder();
const graph = "https://graph.facebook.com/v27.0";
export const deliveryKey = (post, channel) => "friedrich-v1:" + post + ":" + channel;

export function friedrichEnabled(env) { return env.get("FRIEDRICH_META_PUBLISH_ENABLED") === "true"; }
export function friedrichPublishPlatformEnabled(env,platform) {
  return friedrichEnabled(env) && (platform==="facebook"||platform==="instagram") &&
    (env.get("FRIEDRICH_META_VERIFIED_PUBLISH_PLATFORMS") ?? "").split(",").map(x=>x.trim()).includes(platform);
}

export async function schedulerMatches(provided, expected) {
  if (!expected || expected.length < 40 || !provided || provided.length > 512 || expected.length > 512) return false;
  const [a,b] = await Promise.all([provided,expected].map(x => crypto.subtle.digest("SHA-256",encoder.encode(x))));
  return new Uint8Array(a).reduce((diff,byte,i) => diff | (byte ^ new Uint8Array(b)[i]), 0) === 0;
}

export function exactFriedrichChannel(channel, config, credential = undefined) {
  return !!config && channel?.business_id === FRIEDRICH_BUSINESS_ID && channel.platform === config.platform &&
    channel.external_account_id === config.target && channel.status === "connected" && channel.publish_authorized === true &&
    (channel.platform === "facebook" ? config.target === FRIEDRICH_FACEBOOK_ID :
      channel.platform === "instagram" && channel.display_name === FRIEDRICH_INSTAGRAM_HANDLE) &&
    (credential === undefined || credential?.page_id === FRIEDRICH_FACEBOOK_ID &&
      credential.business_id === channel.business_id && credential.channel_id === channel.id);
}

export function validateFriedrichContent(post, platform) {
  const caption = typeof post?.body === "string" ? post.body.trim() : "";
  if (!caption || caption.length > (platform === "instagram" ? 2200 : 5000)) return null;
  if (!post.original_media_url) return platform === "facebook" && !post.source_image_url ? {caption, photo:null} : null;
  if (!post.media_verified || post.source_image_url !== post.original_media_url) return null;
  let photo;
  try { photo = new URL(post.original_media_url); } catch { return null; }
  if (photo.protocol !== "https:" || !["dasfriedrich.at","www.dasfriedrich.at"].includes(photo.hostname) ||
    photo.username || photo.password || photo.port || photo.search || photo.hash ||
    !/^\/wp-content\/uploads\/[\w./%-]+\.jpe?g$/i.test(photo.pathname) || /%2f|%5c|%2e/i.test(photo.pathname)) return null;
  return {caption,photo:photo.href};
}

export async function decryptFriedrichToken(encrypted, config) {
  const bytes = Uint8Array.from(atob(encrypted), c => c.charCodeAt(0));
  if (bytes.length < 29 || bytes.length > 8192) throw new Error("credential_invalid");
  const key = await crypto.subtle.importKey("raw", config.key, "AES-GCM", false, ["decrypt"]);
  const aad = [FRIEDRICH_BUSINESS_ID,config.platform,config.target].join(":");
  const plaintext = await crypto.subtle.decrypt({name:"AES-GCM",iv:bytes.slice(0,12),additionalData:encoder.encode(aad)},key,bytes.slice(12));
  const bearer = new TextDecoder().decode(plaintext);
  if (!/^[\w.\-|]+$/.test(bearer)) throw new Error("credential_invalid");
  return bearer;
}

async function submit(path, token, body, fetchImpl) {
  const response = await fetchImpl(graph + "/" + path, {
    method:"POST", headers:{Authorization:"Bearer " + token,Accept:"application/json"},
    body:new URLSearchParams(body),redirect:"error",signal:AbortSignal.timeout(12000),
  });
  const result = await response.json().catch(() => null);
  if (!response.ok || !result || result.error) throw new Error("provider_result_uncertain");
  return result;
}

export async function publishFriedrich({channel,config,credential,post,fetchImpl=fetch}) {
  if (!exactFriedrichChannel(channel,config,credential)) return {state:"failed", error_code:"target_mismatch"};
  const content = validateFriedrichContent(post,channel.platform);
  if (!content) return {state:"failed", error_code:"invalid_content"};
  let token;
  try { token = await decryptFriedrichToken(credential.encrypted_token,config); }
  catch { return {state:"failed", error_code:"credential_invalid"}; }
  try {
    let result;
    if (channel.platform === "facebook") {
      result = content.photo
        ? await submit(config.target + "/photos", token, {url:content.photo,caption:content.caption,published:"true"}, fetchImpl)
        : await submit(config.target + "/feed", token, {message:content.caption}, fetchImpl);
    } else {
      const container = await submit(config.target + "/media", token, {image_url:content.photo,caption:content.caption}, fetchImpl);
      if (typeof container.id !== "string" || !/^\d{6,25}$/.test(container.id)) throw new Error("provider_result_uncertain");
      result = await submit(config.target + "/media_publish", token, {creation_id:container.id}, fetchImpl);
    }
    const id = result.post_id ?? result.id;
    if (typeof id !== "string" || !/^\d{6,25}(?:_\d{6,25})?$/.test(id)) throw new Error("provider_result_uncertain");
    return {state:"published",provider_post_id:id};
  } catch {
    // Any dispatch that got this far may have reached Meta. Never replay it automatically.
    return {state:"unknown",error_code:"reconcile_in_meta"};
  }
}
