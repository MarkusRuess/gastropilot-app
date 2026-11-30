const BLOCKED = () => new Response(
  JSON.stringify({ error: { code: "PHOTO_AI_BUDGET_UNAVAILABLE", message: "Foto-KI-Budget nicht verfügbar." } }),
  { status: 503, headers: { "Content-Type": "application/json", "Cache-Control": "no-store", "X-Photo-AI-Budget": "blocked" } },
);

/** Reserve before every provider attempt; fail closed on denial or RPC failure. */
export async function guardedPhotoOrderFetch(fetchImpl, reserveBudget, ...request) {
  let reserved = false;
  try {
    reserved = await reserveBudget() === true;
  } catch {
    reserved = false;
  }
  if (!reserved) return BLOCKED();
  return fetchImpl(...request);
}
