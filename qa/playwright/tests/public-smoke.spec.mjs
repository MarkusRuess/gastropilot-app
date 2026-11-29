import { test, expect } from '@playwright/test';
const sites = [
 ['judith', 'QA_URL_JUDITH'],
 ['friedrich', 'QA_URL_FRIEDRICH'],
 ['markus', 'QA_URL_MARKUS'],
 ['genusswelt', 'QA_URL_GENUSSWELT'],
 ['gastropilot', 'QA_URL_GASTROPILOT'],
 ['judith-ai', 'QA_URL_JUDITH_AI'],
 ['social', 'QA_URL_SOCIAL']
];
for (const [name, key] of sites) {
 const url = process.env[key];
 test.describe(name, () => {
  test.skip(!url, `URL missing: ${key}`);
  test(`@smoke page responds and renders: ${name}`, async ({ page }) => {
   const response = await page.goto(url, { waitUntil: 'domcontentloaded' });
   expect(response?.status()).toBeLessThan(400);
   await expect(page.locator('body')).toBeVisible();
   await expect(page.locator('body')).not.toBeEmpty();
   await expect(page.locator('html')).toHaveAttribute('lang', /.+/);
  });
  test(`@smoke no horizontal mobile overflow: ${name}`, async ({ page, isMobile }) => {
   test.skip(!isMobile);
   await page.goto(url, { waitUntil: 'domcontentloaded' });
   const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 2);
   expect(overflow).toBe(false);
  });
 });
}
test('configuration: at least one target supplied', () => {
 expect(sites.some(([, key]) => Boolean(process.env[key])), 'Configure at least one QA_URL_* variable').toBe(true);
});
