# Direct X account verification (draft, disabled)

This server-side module implements the read-only OAuth code/PKCE exchange,
an account identity check, and refresh-token rotation. No publishing calls,
profile edits, scheduled reads or recurring spending are included.

Before enabling it, register an X developer app with a real HTTPS callback and
configure its client ID and secret exclusively server-side. Implement an
owner-authenticated start/callback, atomic owner-bound one-use state storage,
encrypted account-token storage and atomic budget reservation. Store the
verified immutable X account ID and require it on later reconnects. Refresh
under a per-account lock, replace rotated credentials atomically, and stop on
revocation or ambiguous refresh failures. Only return redacted status to the UI;
never expose the serverOnly fields. Respect X user and account deletion rules.
The exact account handle is deployment configuration, not a secret.

First live step: one approved read of the authorized identity. Confirm which
account signed in and verify refresh in a no-publish test. Keep all X writes and
auto-posting off until separate write consent, budget and verification exist.
An open browser session is not an API grant.

Reference: https://docs.x.com/fundamentals/authentication/oauth-2-0/authorization-code
Pricing: https://docs.x.com/x-api/getting-started/pricing

Tests: `node --test tests/x-oauth-reader.test.mjs` (mock fetch only).
