# Social publishing rollout

The owner workspaces and publishing destinations are separate. Treat Meta Business Suite, the application API, and Meta's profile-to-profile sharing as distinct routes. An authorization or success event for one does not verify another.

## Release gates

1. Start from the currently deployed release or current main branch. Preserve the existing website-feed ingestion, maintenance routes, dashboard authentication, and user permissions. Before switching versions, record the current deploy IDs and confirm the rollback route.
2. Apply only the reviewed, additive social publishing migrations. Test that anonymous and authenticated client roles cannot read credential or job records and cannot execute service-only RPCs. Use an isolated test record and roll it back.
3. Set credential, encryption and scheduler values in the deployment secret store. Never paste secrets into tickets, commits, chat, static web assets, browser URLs, or shell history. Keep publishing and any job runner off during setup.
4. Install the same-origin HTTPS callback before saving it in Meta. The connector must check its one-time state and the exact account identity. Approve only the intended destinations; never select all current and future assets. Verify identity and required scopes read-only before enabling publication.
5. Publish one intentionally approved real post on each supported destination and verify its external ID and public permalink. A returned or locally saved ID which cannot be reconciled is not publication proof. For a timeout after submitting, check Meta before any further attempt.
6. Enable scheduled runs only after a controlled second test verifies that stale or expired credentials, changed permissions, ambiguous responses, wrong accounts and already-published items stop safely, without falling back to another destination or creating duplicates. A queue contains approved posts, not instructions to generate content indefinitely.
7. Verify token expiry reporting and the documented renewal procedure. Daily scheduling is only active once the scheduler is enabled and a test has survived the full scheduled run.

## Destinations

- Friedrich Facebook is a Page; its exact Page identity and publishing permission must be independently verified. Friedrich Instagram is a different destination, with separate authorization and status.
- Markus Instagram uses Instagram Login for the exact professional account. Markus's personal Facebook profile is **not** an API publishing destination. Meta Accounts Center is the only proposed automatic crosspost route for that profile. Do not promise that third-party/API-published Instagram content will trigger it. Verify the Facebook result independently for the actual posting method.
- Other accounts are never a fallback for either workspace. Do not modify website publishing, the existing event-page pairing or unrelated permissions to solve a missing integration.

Both queue routines are restricted to server execution. They do not create or enable a scheduled job. The dispatch routes select only explicitly queued, due entries, and unattended runners do not backfill posts that are more than two hours late. Until the owner has authorized the exact provider account and the release has been verified, leave write and scheduling flags unset.
