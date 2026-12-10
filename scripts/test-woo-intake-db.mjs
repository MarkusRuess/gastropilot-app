import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {PGlite} from '@electric-sql/pglite';
test('Woo queue is service-only, idempotent and holds updates or withdrawals safely',async()=>{
 const db=new PGlite(),id='00000000-0000-4000-8000-000000000001',fid='6a5484d1-daf6-4263-897d-24cdf536aa29';
 try{
 await db.exec(`create role anon;create role authenticated;create role service_role;create schema auth;
 create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
 create table public.business_members (business_id uuid not null,user_id uuid not null,role text not null);
 insert into public.business_members values ('${fid}','${id}','owner');`);
 for(const f of ['20261210133500_friedrich_team_access','20261210134500_friedrich_team_group_signup','20261210145100_friedrich_team_owner_intake','20261210151400_friedrich_team_pilot_session'])
   await db.exec(await readFile(new URL('../supabase/migrations/'+f+'.sql',import.meta.url),'utf8'));
 await db.exec(await readFile(new URL('../supabase/migrations/20261210154600_friedrich_team_woo_intake.sql',import.meta.url),'utf8'));
 const query=async (q,p=[]) => (await db.query(q,p)).rows[0].x;
 const put=e=>query('select public.friedrich_team_ingest_woo($1) as x',[e]);
 const stamp=(sec)=>new Date(Date.now()+sec*1000).toISOString().replace(/\.\d+Z$/,'Z');
 const day=new Date(Date.now()+2*86400000).toISOString().slice(0,10);
 const e={order_id:1234,number:'1234',modified:stamp(0),kind:'order',day,start:'13:00',end:'13:15',positions:[{product:'Lachs-Baguette',quantity:4}]};
 await db.exec('set role anon');await assert.rejects(put(e),{code:'42501'});
 await db.exec('reset role;set role service_role');
 assert.equal(await put(e),'order');assert.equal(await put(e),'duplicate');
 assert.equal(await put({...e,modified:stamp(-10)}),'stale');
 assert.equal(await put({...e,modified:stamp(1),positions:[{product:'Lachs-Baguette',quantity:7}]}),'order');
 assert.equal(await put({order_id:1234,number:'1234',kind:'withdraw',modified:stamp(2)}),'withdraw');
 assert.equal(await put({...e,modified:stamp(2)}),'stale');
 assert.equal(await put({...e,kind:'review',order_id:1235,number:'1235',reason:'Abholung nicht eindeutig'}),'review');
 await db.exec('reset role');
 await query("select set_config('request.jwt.claim.sub',$1,false) as x",[id]);
 await db.exec('set role authenticated');
 const feed=await query('select public.friedrich_team_pilot_feed() as x');
 assert.equal(feed.length,1);assert.equal(feed[0].details.positions[0].quantity,7);
 assert.equal(feed[0].woo_pickup_until,'13:15:00');assert.equal(feed[0].woo_attention,'withdrawn');
 await assert.rejects(query("select public.friedrich_team_pilot_change($1,$2,'taken') as x",[feed[0].id,feed[0].version]),{code:'40001'});
 assert.equal((await query('select public.friedrich_team_woo_review() as x'))[0].order_number,'1235');
 }finally{await db.close();}
});
