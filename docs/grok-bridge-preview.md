# GastroPilot: direct Grok bridge (draft)

The Pilot owns project selection, approvals, budget, state and results. The chat
coordinates; Grok receives a scoped task, never an entire conversation. Make can
later transport a job/status event, but is not required by the direct adapter.

## This draft
A pure planner for one Judith video preview using a pre-approved owned public
asset and a transparent estimate. It does not expose a route, send data, buy
credits, post, or change any existing integration. Run:

    node --test tests/grok-preview-plan.test.mjs

## Gates before activation
1. Add an owner-authenticated server route, a server-owned asset catalog and a
   durable job table. Recheck actual content type and ownership. Restrict
   payloads to the selected project and approved public assets.
2. Securely add a scoped provider key and exact owner-approved spend ceiling.
   Before dispatch, verify pricing and atomically reserve budget and acquire a
   unique job key. Unknown submission outcomes must not auto-resubmit.
3. For direct video, submit to the official API and keep its request ID; poll
   status separately. For Bot routines, a successful webhook response confirms
   acceptance only; require verified result delivery before calling it done.
4. Save the verified result as private draft. Keep publication, ads, email,
   account edits and finance outside the provider route. No automatic top-ups.
5. Test one job end to end before adding opt-in capabilities or switching off
   any existing connection. Keep a small status list per provider: tested,
   missing authorization, needs reauthentication, or disabled.

References: https://docs.grok.com/developers/rest-api-reference/inference/videos
and https://docs.grok.com/grok-bot/routine-triggers .
