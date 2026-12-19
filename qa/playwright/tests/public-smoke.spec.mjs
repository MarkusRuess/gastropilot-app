import { expect, test } from '@playwright/test';

const targets = [
  ['judith', 'QA_URL_JUDITH', 'https://judithwalli.at/'],
  ['friedrich', 'QA_URL_FRIEDRICH', 'https://dasfriedrich.at/'],
  ['markus', 'QA_URL_MARKUS', 'https://markusruess.at/'],
  ['genusswelt', 'QA_URL_GENUSSWELT', 'https://genussweltbaden.at/'],
  ['gastropilot', 'QA_URL_GASTROPILOT', 'https://markusruess.github.io/gastropilot-app/'],
  ['judith-ai', 'QA_URL_JUDITH_AI', 'https://markusruess.github.io/gastropilot-app/judith-ai/login.html'],
  ['social', 'QA_URL_SOCIAL'],
];

for (const [name, key, fallback] of targets) {
  const url = process.env[key]?.trim() || fallback;
  test(`@smoke public page renders within the viewport: ${name}`, async ({ page, isMobile }) => {
    test.skip(!url, `URL missing: ${key}`);
    const response = await page.goto(url, { waitUntil: 'domcontentloaded' });
    expect(response?.status(), `${name} HTTP status`).toBeLessThan(400);
    await expect(page.locator('body')).toBeVisible();
    await expect(page.locator('body')).not.toBeEmpty();
    await expect(page.locator('html')).toHaveAttribute('lang', /.+/);
    if (isMobile) {
      await expect.poll(() => page.evaluate(() =>
        document.documentElement.scrollWidth - document.documentElement.clientWidth
      ), { message: `${name} horizontal overflow in pixels` }).toBeLessThanOrEqual(2);
    }
  });
}

 
// Read-only checks: no form submission, cart mutation or checkout.
const publicPages = [
  ['Judith Hochzeit', 'https://judithwalli.at/hochzeitstorten-wien-niederoesterreich/', true],
  ['Judith Geburtstag', 'https://judithwalli.at/geburtstagstorten-wien/', true],
  ['Judith Vegan', 'https://judithwalli.at/vegane-torten-baden/', false],
  ['Friedrich Brötchen', 'https://dasfriedrich.at/broetchen-bestellen/', false],
];
for (const [name, url, formExpected] of publicPages) {
  test(`@smoke read-only landing page: ${name}`, async ({ page, isMobile }) => {
    const response = await page.goto(url, { waitUntil: 'domcontentloaded' });
    expect(response?.status()).toBeLessThan(400);
    await expect(page.locator('h1').first()).toBeVisible();
    if (formExpected) {
      const form = page.locator('form.wpforms-form').first();
      await expect(form).toBeVisible();
      await expect(form.locator('input[type=email]').first()).toBeVisible();
      await expect(form.locator('button[type=submit], input[type=submit]').first()).toBeVisible();
    }
    if (isMobile) {
      await expect.poll(() => page.evaluate(() =>
        document.documentElement.scrollWidth - document.documentElement.clientWidth
      )).toBeLessThanOrEqual(2);
    }
    // Only check images already requested by the browser; lazy images are excluded.
    const broken = await page.locator('img').evaluateAll(images => images
      .filter(img => img.complete && img.currentSrc && img.naturalWidth === 0)
      .map(img => img.currentSrc));
    expect(broken, 'Broken loaded images').toEqual([]);
  });
}
