// Run only against in-memory PGlite. No URL, token or live account is required.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
const {PGlite}=await import(process.env.JUDITH_PGLITE_MODULE ? pathToFileURL(process.env.JUDITH_PGLITE_MODULE).href : '@electric-sql/pglite');
const db=new PGlite();
const sql=await readFile(new URL('../migrations/20261203135237_judith_bank_ledger.sql',import.meta.url),'utf8');
const owner='10000000-0000-0000-0000-000000000001';
const staff='10000000-0000-0000-0000-000000000002';
const other='10000000-0000-0000-0000-000000000003';
const ledger='public.gp_judith_bank_ledger';
try{
await db.exec(`
create role anon;
create role authenticated;
create role service_role bypassrls;
create schema auth;
create function auth.uid() returns uuid language sql stable as $$
 select nullif(current_setting('app.user_id', true),'')::uuid
$$;
create function auth.jwt() returns jsonb language sql stable as $$
 select jsonb_build_object('is_anonymous',coalesce(current_setting('app.anon',true),'off')='on')
$$;
grant usage on schema auth to authenticated;
create table public.business_members (business_id uuid not null, user_id uuid not null, role text not null);
grant select on public.business_members to authenticated;
insert into public.business_members values
 ('87889eaf-f865-4e3a-8f9a-cd01db483e0e','${owner}','owner'),
 ('87889eaf-f865-4e3a-8f9a-cd01db483e0e','${staff}','staff'),
 ('6a5484d1-daf6-4263-897d-24cdf536aa29','${other}','owner');
alter default privileges grant all on tables to anon,authenticated,service_role;
`);
await db.exec(sql);
const login=async(role,id='',anon='off')=>{
 await db.exec(`reset role; set app.user_id='${id}'; set app.anon='${anon}'; set role ${role};`);
};
const row=(hash='a',amount=-1200)=>`insert into ${ledger} (account_code,booking_date,value_date,amount_cents,counterparty,fingerprint)
 values ('raika','2026-12-31','2027-01-02',${amount},'Muster',repeat('${hash}',64))`;
const count=async()=>Number((await db.query('select count(*) as n from '+ledger)).rows[0].n);
await login('authenticated',owner);
await db.exec(row());
await db.exec(row()+' on conflict do nothing');
await db.exec(row('b',900));
await assert.rejects(db.exec(row('d')),/duplicate key/i);
assert.equal(await count(),2);
await assert.rejects(db.exec('update '+ledger+' set amount_cents=3'),/permission denied/i);
await assert.rejects(db.exec('delete from '+ledger),/permission denied/i);
await assert.rejects(db.exec(row('c',0)),/check constraint/i);
await login('authenticated',staff);
assert.equal(await count(),0);
await assert.rejects(db.exec(row('c')),/row-level security/i);
await login('authenticated',other);
assert.equal(await count(),0);
await assert.rejects(db.exec(row('c')),/row-level security/i);
await login('authenticated',owner,'on');
assert.equal(await count(),0);
await assert.rejects(db.exec(row('c')),/row-level security/i);
for(const role of ['anon','service_role']){
 await login(role);
 await assert.rejects(count(),/permission denied/i);
 await assert.rejects(db.exec(row('c')),/permission denied/i);
}
console.log('PGlite: owner-only, append-only, retry protection, negative/positive amounts, no unauthorized access');
}finally{await db.close();}
