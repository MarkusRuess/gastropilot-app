# Central browser QA
Reusable smoke tests for public entry points and mobile layout. Configure GitHub Actions repository variables QA_URL_*; no passwords or tokens in variables or logs.

Run: `cd qa/playwright && npm install && npx playwright install chromium && npm test`.

Status: This suite tests reachability and basic layout only. It does NOT validate authenticated workflows, photo processing, data isolation, or real iPhone camera. Add isolated staging accounts and synthetic fixtures before implementing those tests. Never store real customer data or auth state in test artifacts. iPhone 13 project is Chromium viewport emulation, not real Safari or camera hardware.

Release gate: make the Central Playwright QA job a required status check in branch protection after successful first run. Until then this workflow is not an enforced production release gate. Avoid auto-deployment or auto-fixes on failed tests.
