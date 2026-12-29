# Markus Website-Check: public intake into private KundenPilot

This change is separate from the public WordPress page and is not a mail sender,
a crawler, a quotation generator, an advertising consent system, or a payment
system.

## Public endpoint contract

- POST https://sjnwfwcpgwsavygewwzb.supabase.co/functions/v1/markus-website-check-intake
- Content-Type: application/json
- Accepted browser origins: https://markusruess.at and https://www.markusruess.at.
- No access token, API key, business or user ID in the WordPress form.
- JSON example (illustrative, not a real submission):

```json
{"company":"Example GmbH","website":"https://example.org","email":"office@example.org","consent":true,"consent_version":"website-check-contact-v1","honeypot":""}
```

Unchecked consent must prevent submission in the browser and is rejected on the
server. Suggested exact wording: "Ich bitte um den kostenlosen Website-Check
und bin damit einverstanden, dass Markus Ruess meine angegebenen Daten zur
Bearbeitung dieser Anfrage und zur Rückmeldung verwendet. Keine Werbeeinwilligung."
Link the existing https://markusruess.at/datenschutz/ next to the checkbox; the
owner must ensure that the privacy information covers this feature. Do not
precheck the checkbox and do not request any other fields. Hide the honeypot
from assistive technology and avoid exposing any contact data in URLs or logs.

Response codes: **202** `{"status":"accepted"}` means received, not a completed
audit or a binding offer. Identical request pairs receive the same 202 without
duplicates. **400** invalid input; **403** origin; **415** non-JSON; **429** capacity;
**503** unavailable backend. On 429/503 show retry later, never success or
automatically resend. The single company domain and email input pair is
deduplicated as long as that request exists; a later independent re-check needs
a considered retention/reopen policy, not a blind duplicate override.

## Owner inbox and processing

The owner-only KundenPilot includes a Website-Check inbox, backed by
`markus_website_check_requests`. Only the single owner for Markus's fixed business
can read these rows via authenticated RLS; anonymous clients cannot query or
modify this table, and the intake SQL function is executable only by service_role.
The request has its own consent version/time and is not advertising consent
(no changes to the existing leads' permission). New leads are created in the
inbound stage with pending/unverified observation. Existing research transitions
to inbound without changing previous notes, permissions or contract stages.
No browser-provided owner/business IDs or proposed price fields are accepted.

The initial request status is pending_review. A reviewed internal report can be
written as report_draft and marked draft_ready; no automatic sending is possible.
Close the request after handling. The owner inbox has an explicit, confirmed deletion of the entire request record and its contact data and report draft, protected by owner-only RLS. Review pending/closed requests no later than 90 days after receipt; erase when no longer necessary or the contact request is withdrawn, unless specific retention obligations apply. This is a review policy, not automatic deletion. Existing, separate research/contract lead records are not automatically deleted; if they contain personal data, review those explicitly and retain only on a valid basis. No anonymized personal contact data is retained by the intake when its request row is removed. Business contact data is used only for the specific requested check.

The confirmed project's primary database region is eu-west-1 (Ireland). Supabase is a processor; the owner must verify the applicable processing agreement, subprocessors, international support/processing or transfers, and disclose those accurately in the website privacy notice. EU primary storage alone does not establish exclusively EU processing.
The email/consent is submitter-declared, not independently verified. Do not contact
unrelated addresses or infer permission for ads. Any outbound message requires
separate verified authority.

The endpoint stores normalized root URLs only (no page paths, credentials,
queries or fragments), rejects obvious private or malformed hostnames, and never
fetches the target URL. Future website-review code must validate DNS/network
destination independently before fetching; this endpoint provides no fetch
facility. Request size is capped at 4 KiB, origin allowlist, honeypot, bounded
validation, no-reflection responses, serialized transactional limits of 15/hour,
60/day, 3/day per domain/email. Origin is not authentication against direct callers;
caps and validation reduce accepted spam, but this is not a CAPTCHA or verified
email identity. Monitor abuse and keep the enclosing site's normal platform limits.

## Deployment checklist (owner-approved)
1. Merge after Node tests and disposable database tests. No production test
requests or test email addresses. Apply the migration to the existing project.
2. Deploy `markus-website-check-intake` as a public Edge Function with
   `verify_jwt=false` (it does its own bounded intake and only its server invokes
   the service-role RPC). Existing project-provided server environment credentials
   are never exposed. Confirm origin preflight and non-inserting invalid request.
3. Check owner portal authorization and configured single owner. Only after these
successes, embed the approved form at /website-check/. All later reporting and
customer communications remain separately authorized.
