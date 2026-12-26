# Central browser QA
Reusable smoke tests for public entry points and mobile layout. Configure GitHub Actions repository variables QA_URL_*; no passwords or tokens in variables or logs.

Run: `cd qa/playwright && npm install && npx playwright install chromium && npm test`.

Status: This suite tests reachability and basic layout only. It does NOT validate authenticated workflows, photo processing, data isolation, or real iPhone camera. Add isolated staging accounts and synthetic fixtures before implementing those tests. Never store real customer data or auth state in test artifacts. iPhone 13 project is Chromium viewport emulation, not real Safari or camera hardware.

Release gate: make the Central Playwright QA job a required status check in branch protection after successful first run. Until then this workflow is not an enforced production release gate. Avoid auto-deployment or auto-fixes on failed tests.

\`npm run test:app\` tests the checked-in app in desktop Chromium, mobile Chromium and WebKit.
The Judith AI authorization response is simulated, and browser traffic to live backends is blocked.
This check runs on pull requests and gates the Pages deployment.

\`npm run test:public\` monitors public pages serially on the daily schedule or on demand.
HTTP 429 and horizontal overflow are reported as failures. No credentials are used.

## Visual website review (Premium-Auftritt)
The existing daily Public website browser monitor now takes two viewport screenshot samples for the four public brand homepages (Judith, Friedrich, Markus, Genusswelt), in the existing desktop, mobile Chromium and iPhone-emulated WebKit projects. No extra service, no customer accounts, no orders, no new schedule. The visual review never captures the internal GastroPilot or login pages. Only exact allowlisted HTTPS homepages are eligible.

The Actions summary and artifact `website-visual-review` contain a responsive `index.html` report, JSON measurements and PNG screenshots. In the existing monitor, a failed visual capture is reported as unavailable; it does not disguise a smoke failure. Scores are weighted, observable technical sample checks (overflow, H1, loaded images, readable text, mobile tap targets, obscured actions), not a claim about style quality or accessibility compliance; missing measurements remain unknown and coverage is displayed. The human review still evaluates current premium styling and design quality: photography, typography, whitespace/layout, brand and timegeist, purchasing path, mobile use. Use the existing screenshots to propose the highest-impact specific improvement, never change the public websites automatically on the basis of a score. A real device test and actual order outcomes remain separate.

Local validation: `npm run test:visual` (synthetic fixture only). The daily workflow captures on the existing public page loads; no extra AI, API credits or subscriptions. Artifact retention: 3 days.
