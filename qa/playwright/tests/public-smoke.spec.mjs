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
 const defaults = { QA_URL_JUDITH: 'https://judithwalli.at/', QA_URL_FRIEDRICH: 'https://dasfriedrich.at/', QA_URL_MARKUS: 'https://markusruess.at/', QA_URL_GENUSSWELT: 'https://genussweltbaden.at/' };
 const url = process.env[key] || defaults[key];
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
   const layout = await page.evaluate(() => ({
    viewport: document.documentElement.clientWidth,
    width: document.documentElement.scrollWidth,
    offenders: Array.from(document.querySelectorAll('body *')).map(el => {
     const r = el.getBoundingClientRect();
     return {tag: el.tagName, id: el.id, className: String(el.className).slice(0,120), right: Math.round(r.right), left: Math.round(r.left)};
    }).filter(r => r.right > document.documentElement.clientWidth + 2 || r.left < -2).slice(0,20)
   }));
   expect(layout.width, JSON.stringify(layout)).toBeLessThanOrEqual(layout.viewport + 2);
  });
 });
}
test('configuration: at least one target supplied', () => {
 expect(sites.filter(([, key]) => process.env[key] || ['QA_URL_JUDITH','QA_URL_FRIEDRICH','QA_URL_MARKUS','QA_URL_GENUSSWELT'].includes(key)).length).toBeGreaterThanOrEqual(4);
});
