import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { stripTypeScriptTypes } from 'node:module';
import { parseCookieOrderText } from '../judith-ai/weihnachtskekse.mjs';

const base = new URL('../supabase/functions/judith-ai-photo-order/', import.meta.url);
const source = (await readFile(new URL('index.ts', base), 'utf8'))
  .replace(/^import .*;\n/gm, line => line.includes('jsr:') ? '' : line.includes('npm:')
    ? 'const createClient=globalThis.cookieTestClient;\n'
    : line.replace(/'\.\/([^']+)'|"\.\/([^"]+)"/, (_, a, b) => JSON.stringify(new URL(a || b, base))));

test('cookie photos return review-only suggestions under the existing budget reservation', async t => {
  let handler, hasAccess = true, permits = true, quota = false, offline = false;
  const calls = [];
  const sessionDb = { auth: { getUser: async token => ({ data: { user: token === 'fixture' ? { id: 'fixture' } : null } }) } };
  const serviceDb = {
    from(table) {
      assert.equal(table, 'judith_ai_access');
      return { select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: { active: hasAccess } }) }) }) };
    },
    async rpc(name) { calls.push(name); return { data: permits }; },
  };
  const cookieFixture = { name: 'Testauftrag', date: '2026-12-20', cookieText: '2 x Sortiment 850 g', ignored: 'untrusted' };
  const cakeFixture = { name: 'Testtorte', date: '2026-12-22', quantity: '2', portions: '20' };
  let providerFields = cookieFixture;
  t.mock.method(globalThis, 'fetch', async (_url, request) => {
    const body = JSON.parse(request.body);
    calls.push(body);
    if (offline) throw new Error('fixture network unavailable');
    if (quota) return new Response('{}', { status: 429 });
    return Response.json({ choices: [{ message: { content: JSON.stringify(providerFields) } }] });
  });
  globalThis.cookieTestClient = (_url, key) => key === 'SUPABASE_ANON_KEY' ? sessionDb : serviceDb;
  globalThis.Deno = { env: { get: key => key }, serve: cb => { handler = cb; } };
  try {
    await import('data:text/javascript,' + encodeURIComponent(stripTypeScriptTypes(source)));
    const request = (action, token = 'fixture') => handler(new Request('https://fixture.invalid', {
      method: 'POST', headers: { authorization: 'Bearer ' + token },
      body: JSON.stringify({ action, mime: 'image/png', image: 'AA==' }),
    }));
    assert.equal((await request('extract_cookie', 'invalid')).status, 401);
    hasAccess = false;
    assert.equal((await request('extract_cookie')).status, 403);
    hasAccess = true;
    assert.deepEqual(calls, []);
    permits = false;
    assert.equal((await request('extract_cookie')).status, 503);
    assert.deepEqual(calls.splice(0), ['reserve_judith_ai_photo_order_budget']);
    permits = true;
    const res = await request('extract_cookie');
    assert.equal(res.status, 200);
    const { fields } = await res.json();
    assert.deepEqual(fields, { name: 'Testauftrag', date: '2026-12-20', cookieText: '2 x Sortiment 850 g' });
    assert.deepEqual(parseCookieOrderText(fields.cookieText), [{ id: 'sortiment-850', quantity: 2 }]);
    const [reservation, body] = calls.splice(0);
    assert.equal(reservation, 'reserve_judith_ai_photo_order_budget');
    assert.equal(body.model, 'gpt-4o-mini');
    assert.equal(body.max_tokens, 300);
    assert.match(body.messages[0].content, /Weihnachtskeks/);
    providerFields = cakeFixture;
    const cake = await request('extract');
    assert.equal(cake.status, 200);
    assert.deepEqual(await cake.json(), { ok: true, fields: cakeFixture });
    const [cakeReservation, cakeBody] = calls.splice(0);
    assert.equal(cakeReservation, 'reserve_judith_ai_photo_order_budget');
    assert.match(cakeBody.messages[0].content, /quantity[^.]+portions/);
    providerFields = cookieFixture;
    quota = true;
    assert.equal((await request('extract_cookie')).status, 503);
    assert.equal(calls.length, 2);
    calls.length = 0;
    offline = true;
    const unavailable = await request('extract_cookie');
    assert.equal(unavailable.status, 503);
    assert.match((await unavailable.json()).error, /manuell/);
    assert.equal(calls.length, 2);
  } finally {
    delete globalThis.Deno;
    delete globalThis.cookieTestClient;
  }
});
