// Real Judith page and cookie UI with synthetic network fixtures only.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { summarizeCookieOrder } from '../judith-ai/weihnachtskekse.mjs';
const { chromium } = createRequire(import.meta.url)(process.env.JUDITH_PLAYWRIGHT || 'playwright');

for (const width of [390, 1280]) test(`Judith cookie workflow at ${width}px`, async () => {
  const browser = await chromium.launch({ executablePath: process.env.JUDITH_CHROMIUM || undefined });
  try {
    const page = await browser.newPage({ viewport: { width, height: 900 } });
    page.setDefaultTimeout(7000);
    await page.clock.setFixedTime(new Date('2026-12-01T12:00:00Z'));
    const writes = [], photos = [], errors = [], orders = [];
    const mailId = '12345678-0000-4000-8000-000000000001';
    page.on('pageerror', e => errors.push(e.message));
    page.on('dialog', d => d.accept());
    await page.route('**/*', async route => {
      const req = route.request(), url = new URL(req.url()), method = req.method();
      const headers = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': '*', 'Access-Control-Allow-Methods': 'GET, POST, PATCH, OPTIONS' };
      const reply = (json, status = 200) => route.fulfill({ json, status, headers });
      if (url.hostname === 'esm.sh') return route.fulfill({ headers, contentType: 'text/javascript', body: `export const createClient=()=>({auth:{getSession:async()=>({data:{session:{access_token:'fixture',user:{email:'fixture@example.invalid'}}}}),signOut:async()=>{}}});` });
      if (url.hostname.endsWith('.supabase.co')) {
        if (method === 'OPTIONS') return route.fulfill({ status: 204, headers });
        if (url.pathname.endsWith('/judith_ai_cookie_orders')) {
          assert.equal(req.headers().authorization, 'Bearer fixture');
          if (method === 'POST') {
            const order = req.postDataJSON();
            writes.push(order);
            if (order.mail_ref && orders.some(x => x.mail_ref === order.mail_ref)) return reply({ code: '23505' }, 409);
            const totals = summarizeCookieOrder(Object.entries(order.quantities).map(([id, quantity]) => ({ id, quantity })));
            const saved = { ...order, status: 'confirmed', items: totals.items, total_cents: totals.totalCents, total_grams: totals.totalGrams };
            orders.push(saved);
            return reply([saved], 201);
          }
          if (method === 'PATCH') {
            const id = url.searchParams.get('id').slice(3);
            const order = orders.find(x => x.id === id && 'eq.' + x.status === url.searchParams.get('status'));
            if (!order) return reply([]);
            Object.assign(order, req.postDataJSON());
            return reply([order]);
          }
          const dates = url.searchParams.getAll('due_date');
          return reply(orders.filter(o => !dates.length || dates[0].slice(4) <= o.due_date && o.due_date <= dates[1].slice(4)));
        }
        if (url.pathname.endsWith('/judith-ai-photo-order')) {
          photos.push(req.postDataJSON());
          return reply({ ok: true, fields: { name: 'Foto Test', date: '2026-12-21', cookieText: '3 x Vanillekipferl\n2 Sortiment' } });
        }
        if (url.pathname.endsWith('/judith-ai-inbox')) return reply({ ok: true, count: 1, customers: [], inquiries: [], attachments: [], messages: [{ id: mailId, recipient_email: 'office@example.invalid', sender_email: 'test@example.invalid', subject: 'Bestellung Weihnachtskekse', received_at: '2026-12-01T11:00:00Z', body_text: 'Bitte 2 x Sortiment 850 g.\n\n> 7 x Vanillekipferl' }] });
        return reply({ ok: true, settings: {}, mail_setup: {}, items: [], online: 0, total: 0 });
      }
      if (url.hostname === 'fixture.local' && url.pathname.startsWith('/judith-ai/') && !url.pathname.includes('..')) {
        try {
          const body = await readFile(new URL('..' + url.pathname, import.meta.url));
          const contentType = url.pathname.endsWith('.html') ? 'text/html' : url.pathname.endsWith('.css') ? 'text/css' : 'text/javascript';
          return route.fulfill({ body, contentType });
        } catch { return route.fulfill({ status: 404 }); }
      }
      return route.abort();
    });
    await page.goto('https://fixture.local/judith-ai/postfach.html');
    await page.locator('#app').waitFor({ state: 'visible' });
    const panel = page.locator('#judith-cookies');
    const menuLink = page.locator('.jd-extra a[href="#judith-cookies"]');
    await menuLink.waitFor({ state: 'attached' });
    assert.equal(await panel.isVisible(), false);
    await page.locator('.jd-extra > summary').click();
    await menuLink.click();
    await panel.waitFor({ state: 'visible' }).catch(async error => {
      throw new Error(`Panel not visible; page errors: ${JSON.stringify(errors)}; state: ${JSON.stringify(await panel.evaluate(e => ({ hidden: e.hidden, className: e.className, display: getComputedStyle(e).display })))}`, { cause: error });
    });
    await panel.getByLabel('Kundenname').fill('Manueller Test');
    await panel.getByLabel('Abhol-/Lieferdatum').fill('2026-12-20');
    await panel.locator('[name="sortiment-300"]').fill('1');
    await panel.getByRole('button', { name: 'Bestellung bestätigen' }).click();
    await panel.locator('#jck-orders').getByText('Manueller Test').waitFor();
    assert.match(await panel.locator('#jck-production').innerText(), /Sortiment.*300 g/s);
    assert.equal(writes[0].source, 'manual');
    await panel.getByRole('button', { name: 'Als fertig markieren' }).click();
    await panel.locator('#jck-production').getByText('Keine offenen Produktionsmengen').waitFor();

    await panel.locator('input[type="file"]').setInputFiles({ name: 'fixture.png', mimeType: 'image/png', buffer: Buffer.from('fake image') });
    await panel.getByText('Fotovorschlag übernommen', { exact: false }).waitFor();
    assert.equal(writes.length, 1);
    assert.equal(photos.length, 1);
    assert.equal(photos[0].action, 'extract_cookie');
    assert.equal(await panel.locator('[name="vanillekipferl"]').inputValue(), '3');
    assert.equal(await panel.locator('[name="sortiment-850"]').inputValue(), '');
    await panel.getByRole('button', { name: 'Bestellung bestätigen' }).click();
    await panel.locator('#jck-orders').getByText('Foto Test').waitFor();
    assert.equal(writes[1].source, 'photo');

    await page.locator('.jd-cards a[href="#office-inbox"]').click();
    const mailButton = page.getByRole('button', { name: 'Keksvorschlag prüfen' });
    if (!await mailButton.isVisible()) await page.getByRole('button', { name: /E-Mail öffnen/ }).first().click();
    await mailButton.click();
    assert.equal(writes.length, 2);
    assert.equal(await panel.locator('[name="sortiment-850"]').inputValue(), '2');
    assert.equal(await panel.locator('[name="vanillekipferl"]').inputValue(), '');
    await panel.getByLabel('Kundenname').fill('Mail Test');
    await panel.getByLabel('Abhol-/Lieferdatum').fill('2026-12-21');
    await panel.getByRole('button', { name: 'Bestellung bestätigen' }).click();
    await panel.locator('#jck-orders').getByText('Mail Test').waitFor();
    assert.equal(writes[2].mail_ref, mailId);
    assert.equal(writes[2].source, 'email');
    assert.equal(await panel.locator('#jck-production li').count(), 2);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
    assert.deepEqual(errors, []);
  } finally { await browser.close(); }
});
