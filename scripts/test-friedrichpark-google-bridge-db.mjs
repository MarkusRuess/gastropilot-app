import test from 'node:test';
import assert from 'node:assert/strict';
import {PGlite} from '@electric-sql/pglite';
import {readFile} from 'node:fs/promises';
const uid='00000000-0000-4000-8000-000000000001';
const fixture='a'.repeat(64);
test('admin-only queue and single redemption; role checks and calendar day claim',async()=>{
 const db=new PGlite();
 try{
  await db.exec(`create role anon;create role authenticated;create role service_role;
   create schema vault;create schema net;create schema extensions;create schema friedrich_google_private;
   create table vault.secrets(name text,decrypted_secret text);
   create view vault.decrypted_secrets as select * from vault.secrets;
   create function vault.create_secret(text,text,text) returns uuid language sql as $$insert into vault.secrets values($2,$1) returning gen_random_uuid()$$;
   create function extensions.gen_random_bytes(integer) returns bytea language sql as $$select decode(repeat('aa',$1),'hex')$$;
   create function extensions.digest(text,text) returns bytea language sql as $$select convert_to(md5($1),'UTF8')$$;
   create function net.http_post(url text,body jsonb,headers jsonb,timeout_milliseconds integer) returns bigint language sql as $$ select 1::bigint $$;
   create table friedrich_google_private.connection(owner_id uuid,singleton boolean);insert into friedrich_google_private.connection values('${uid}',true);
   create table public.business_members(user_id uuid,role text,business_id uuid);
   insert into public.business_members values('${uid}','owner','6a5484d1-daf6-4263-897d-24cdf536aa29');`);
  await db.exec(await readFile(new URL('../supabase/migrations/20261212122600_friedrichpark_google_jobs.sql',import.meta.url),'utf8'));
  const r=async(q,p=[])=> (await db.query(q,p)).rows;
  const j=(await r("select friedrich_google_private.dispatch_park('posts') as x"))[0].x;
  await db.exec('set role anon');await assert.rejects(r('select * from public.friedrichpark_take_job($1,$2)',[j,fixture]),{code:'42501'});
  await db.exec('reset role; set role service_role');
  await assert.rejects(r("select friedrich_google_private.dispatch_park('posts')"),{code:'42501'});
  assert.equal((await r('select * from public.friedrichpark_take_job($1,$2)',[j,'b'.repeat(64)])).length,0);
  assert.deepEqual(await r('select * from public.friedrichpark_take_job($1,$2)',[j,fixture]),[{owner_id:uid,action:'posts',payload:{}}]);
  assert.equal((await r('select * from public.friedrichpark_take_job($1,$2)',[j,fixture])).length,0);
  assert.equal((await r("select public.friedrichpark_finish_job($1,'{}') as x",[j]))[0].x,true);
  assert.equal((await r("select public.friedrichpark_finish_job($1,'{}') as x",[j]))[0].x,false);
  assert.equal((await r('select public.friedrichpark_claim_today($1) as x',[uid]))[0].x,true);
  assert.equal((await r('select public.friedrichpark_claim_today($1) as x',[uid]))[0].x,false);
 }finally{await db.close();}
});
