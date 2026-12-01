import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { COOKIE_CATALOG } from '../judith-ai/weihnachtskekse.mjs';

const require = createRequire(import.meta.url);
const { PGlite } = require(process.env.JUDITH_PGLITE || '@electric-sql/pglite');

test('cookie migration uses the Judith allowlist, validates positions and persists price snapshots', async () => {
  const db = new PGlite();
  try {
    await db.exec(`create role anon; create role authenticated;
      create schema auth;
      create function auth.uid() returns uuid language sql stable as
      $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
      create table public.judith_ai_access(user_id uuid primary key, active boolean not null);
      insert into public.judith_ai_access values
        ('00000000-0000-0000-0000-000000000001', true),
        ('00000000-0000-0000-0000-000000000002', false),
        ('00000000-0000-0000-0000-000000000003', true);`);
    await db.exec(await readFile(new URL('../migrations/20261201150000_judith_weihnachtskekse.sql', import.meta.url), 'utf8'));
    const orders = 'public.judith_ai_cookie_orders';
    const catalogTable = 'public.judith_ai_cookie_catalog';
    const switchUser = async (id, role = 'authenticated') => {
      await db.exec(`reset role; set role ${role}`);
      await db.query(`select set_config('request.jwt.claim.sub', $1, false)`, [id ? `00000000-0000-0000-0000-00000000000${id}` : '']);
    };
    const orderId = '00000000-0000-0000-0000-000000000010';
    const mailRef = '00000000-0000-0000-0000-000000000012';
    const insert = (quantities, source = 'manual', ref = null, id = orderId) => db.query(
      `insert into ${orders}(id, customer_name, due_date, quantities, source, mail_ref) values ($1,'Testauftrag','2026-12-20',$2::jsonb,$3,$4) returning *`,
      [id, JSON.stringify(quantities), source, ref]);
    await switchUser(null, 'anon');
    await assert.rejects(db.query(`select * from ${orders}`), { code: '42501' });
    await switchUser(2);
    assert.deepEqual((await db.query(`select * from ${catalogTable}`)).rows, []);
    await assert.rejects(insert({ 'sortiment-850': 2 }), { code: '42501' });
    await switchUser(4);
    assert.deepEqual((await db.query(`select * from ${orders}`)).rows, []);
    await assert.rejects(insert({ 'sortiment-850': 2 }), { code: '42501' });
    await switchUser(1);
    const { rows: catalog } = await db.query(`select id,name,grams,cents from ${catalogTable} order by id`);
    assert.deepEqual(catalog, [...COOKIE_CATALOG].sort((a, b) => a.id.localeCompare(b.id)));
    for (const invalid of [{}, { unknown: 1 }, { 'sortiment-850': 1.5 }, { 'sortiment-850': 0 }, { 'sortiment-850': '2' }, { 'sortiment-850': 100001 }, { 'sortiment-850': null }]) {
      await assert.rejects(insert(invalid), { code: '23514' });
    }
    await assert.rejects(insert({ 'sortiment-850': 2 }, 'email'), { code: '23514' });
    const { rows: [saved] } = await insert({ 'sortiment-850': 2, kokoskuppeln: 1 }, 'email', mailRef);
    assert.equal(saved.total_cents, 18900);
    assert.equal(saved.total_grams, 1880);
    assert.equal(saved.created_by, '00000000-0000-0000-0000-000000000001');
    assert.equal(saved.status, 'confirmed');
    assert.deepEqual(saved.items.find(({ id }) => id === 'sortiment-850'), { id: 'sortiment-850', name: 'Sortiment', grams: 850, cents: 8650, quantity: 2 });
    await assert.rejects(insert({ 'sortiment-850': 1 }, 'email', mailRef, '00000000-0000-0000-0000-000000000011'), { code: '23505' });
    await assert.rejects(db.query(`update ${orders} set total_cents=0`), { code: '42501' });
    await assert.rejects(db.query(`update ${catalogTable} set cents=1`), { code: '42501' });
    await assert.rejects(db.query(`delete from ${orders}`), { code: '42501' });
    await switchUser(2);
    assert.deepEqual((await db.query(`select * from ${orders}`)).rows, []);
    assert.equal((await db.query(`update ${orders} set status='cancelled' returning id`)).rows.length, 0);
    await db.exec(`reset role; update ${catalogTable} set cents=9000 where id='sortiment-850'`);
    await switchUser(3);
    const { rows: [ready] } = await db.query(`update ${orders} set status='ready' returning *`);
    assert.equal(ready.status, 'ready');
    assert.equal(ready.total_cents, saved.total_cents);
  } finally {
    await db.close();
  }
});
