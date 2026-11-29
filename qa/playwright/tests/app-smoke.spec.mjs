import { expect, test } from '@playwright/test';
import { fileURLToPath } from 'node:url';

const origin = 'http://gastropilot.test';
const root = fileURLToPath(new URL('../../../', import.meta.url));
const entrypoints = [
  { path: '/index.html', heading: 'GastroPilot', shell: '#login', protectedView: '#businessHome' },
  { path: '/unternehmenszentrale/index.html', heading: 'KI Unternehmenszentrale · Wissensdatenbank', auth: '#login', protectedView: '#app' },
  { path: '/judith-ai/login.html', heading: 'Judith AI' },
];

test.beforeEach(async ({ page }) => {
  await page.route('**/*', async (route) => {
    const url = new URL(route.request().url());
    if (url.origin !== origin) {
      await route.abort();
      return;
    }
    // Only checked-in app files from the browser's own origin can be served.
    if (!/^\/(?:[\w-]+\/)*[\w.-]+\.(?:html|css|js|mjs)$/.test(url.pathname)) {
      await route.fulfill({ status: 404, body: 'Not found' });
      return;
    }
    try {
      await route.fulfill({ path: root + url.pathname.slice(1) });
    } catch (error) {
      if (error.code !== 'ENOENT') throw error;
      await route.fulfill({ status: 404, body: 'Not found' });
    }
  });
});

for (const { path, heading, shell, auth, protectedView } of entrypoints) {
  test(`@smoke renders signed-out app shell: ${heading}`, async ({ page }) => {
    const response = await page.goto(origin + path);
    expect(response?.status()).toBe(200);
    await expect((shell ? page.locator(shell) : page).getByRole('heading', { name: heading, exact: true, level: 1 })).toBeVisible();
    await expect((shell || auth ? page.locator(shell || auth) : page).locator('input[autocomplete="username"]')).toBeVisible();
    await expect((shell || auth ? page.locator(shell || auth) : page).locator('input[autocomplete="current-password"]')).toBeVisible();
    if (protectedView) await expect(page.locator(protectedView)).toBeHidden();
  });
}

test('@smoke Judith AI rejects a signed-in account without business access', async ({ page }) => {
  let signedOut = false;
  await page.exposeFunction('recordTestSignOut', () => { signedOut = true; });
  await page.route('https://esm.sh/@supabase/supabase-js@2.57.0', (route) => route.fulfill({
    contentType: 'application/javascript',
    headers: { 'Access-Control-Allow-Origin': origin },
    body: `export const createClient = () => ({ auth: {
      signInWithPassword: async () => ({ data: { session: { access_token: 'synthetic-test' } } }),
      signOut: async () => { await window.recordTestSignOut(); }
    } });`,
  }));
  const requests = [];
  await page.route('https://sjnwfwcpgwsavygewwzb.supabase.co/functions/v1/judith-ai-status', (route) => {
    const preflight = route.request().method() === 'OPTIONS';
    if (!preflight) requests.push(route.request().headers().authorization);
    return route.fulfill({
      status: preflight ? 204 : 403,
      contentType: 'application/json',
      headers: {
        'Access-Control-Allow-Origin': origin,
        'Access-Control-Allow-Methods': 'GET, OPTIONS',
        'Access-Control-Allow-Headers': 'Authorization, apikey',
      },
      body: preflight ? '' : '{}',
    });
  });

  await page.goto(origin + '/judith-ai/login.html');
  await page.getByLabel('E-Mail-Adresse').fill('qa@example.invalid');
  await page.getByLabel('Passwort').fill('synthetic-password');
  await page.getByRole('button', { name: /Anmelden/ }).click();
  await expect(page.getByRole('status')).toContainText('noch nicht für Judith AI freigeschaltet');
  await expect(page.getByLabel('Passwort')).toHaveValue('');
  await expect(page.getByRole('button', { name: /Anmelden/ })).toBeEnabled();
  await expect(page).toHaveURL(origin + '/judith-ai/login.html');
  expect(requests).toEqual(['Bearer synthetic-test']);
  expect(signedOut).toBe(true);
});
