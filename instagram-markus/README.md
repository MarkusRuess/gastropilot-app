# Markus Instagram: Owner-only read-only activation

This isolated verifier uses Instagram Login for @mrschwanberg only. It never uses the Facebook Page API for Markus's personal profile in professional mode. Nothing is published or changed on Instagram. Existing social edge functions, other tenants and campaigns are untouched.

## Release prerequisites
1. Confirm the existing valid Supabase owner UUID for Markus in an approved admin session; never reuse a public account ID or guess an owner.
2. In Meta's **Instagram API with Instagram Login** use the Instagram-specific app ID and app secret (not the Facebook Login configuration). Add the exact callback `https://sjnwfwcpgwsavygewwzb.supabase.co/functions/v1/markus-instagram-verify`. Instagram account owner must have the appropriate app role/permissions for a dev-mode test. Verify the provider's Instagram account ID and exact @mrschwanberg handle.
3. Put MARKUS_INSTAGRAM_OWNER_UUID, MARKUS_INSTAGRAM_USER_ID, MARKUS_INSTAGRAM_APP_ID, MARKUS_INSTAGRAM_APP_SECRET, MARKUS_INSTAGRAM_TOKEN_KEY (32 secure random bytes, base64), and optional MARKUS_INSTAGRAM_API_VERSION in Edge secrets only; no secrets in GitHub or chat.
4. Review additive SQL and verify private tables/service-only RPCs; deploy this endpoint with gateway JWT disabled only because Meta must reach GET. POST independently checks the exact Supabase owner.
5. Owner clicks consent for instagram_business_basic only, then live-read the verified exact username and expiration. No posting permissions are requested; later publishing needs its own change, consent and verified test. No refresh or scheduled operations in this draft.
