import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {PGlite} from '@electric-sql/pglite';
const SQL=new URL('../supabase/migrations/20261210133500_friedrich_team_access.sql',import.meta.url);
const OWNER='00000000-0000-4000-8000-000000000001';
const OTHER='00000000-0000-4000-8000-000000000002';
const FIR='6a5484d1-daf6-4263-897d-24cdf536aa29';
test('database enforces owner invitations, one-time activation, staff workflow and revocation',async()=>{
  const db=new PGlite();
  try{
    await db.exec(`create role anon; create role authenticated; create role service_role;
      create schema auth;
      create function auth.uid() returns uuid language sql stable as $$
        select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
      create table public.business_members (business_id uuid not null,user_id uuid not null,role text not null);
      insert into public.business_members values ('${FIR}','${OWNER}','owner'),('${FIR}','${OTHER}','viewer');`);
    await db.exec(await readFile(SQL,'utf8'));
    const one=async(s,params=[]) => (await db.query(s,params)).rows[0]?.value;
    async function role(role,uid=''){await db.exec('reset role');await db.query("select set_config('request.jwt.claim.sub',$1,false)",[uid]);await db.exec('set role '+role);}
    await role('anon');
    await assert.rejects(one("select public.friedrich_team_invite('Test') as value"),{code:'42501'});
    await assert.rejects(db.query('select * from friedrich_team_private.tasks'),{code:'42501'});
    await assert.rejects(one('select public.friedrich_team_feed($1) as value',['a'.repeat(64)]),{code:'42501'});
    await role('authenticated',OTHER);
    await assert.rejects(one("select public.friedrich_team_invite('Test') as value"),{code:'42501'});
    await role('authenticated',OWNER);
    const a=await one("select public.friedrich_team_invite('Testgerät A') as value");
    const b=await one("select public.friedrich_team_invite('Testgerät B') as value");
    assert.notEqual(a.invite,b.invite);
    assert.deepEqual((await one('select public.friedrich_team_devices() as value')).map(x=>x.label).sort(),
      ['Testgerät A','Testgerät B']);
    await role('anon');
    const activate=x=>one('select public.friedrich_team_activate($1) as value',[x]);
    const aa=await activate(a.invite), bb=await activate(b.invite);
    await assert.rejects(activate(a.invite),{code:'42501'});
    const feed=x=>one('select public.friedrich_team_feed($1) as value',[x]);
    assert.deepEqual(await feed(aa.device_token),[]);
    await role('service_role');
    const order=await one("insert into friedrich_team_private.tasks(external_key,kind,event_at,details) values ('woo:99999','order',now(),$1::jsonb) returning id as value",[JSON.stringify({orderNumber:'99999',positions:[{product:'Brötchen',quantity:7}]})]);
    const res=await one("insert into friedrich_team_private.tasks(external_key,kind,event_at,details) values ('reservation:test','reservation_request',now(),'{\"guests\":4}') returning id as value");
    await assert.rejects(db.query("insert into friedrich_team_private.tasks(external_key,kind,event_at,details) values ('invoice:1','invoice',now(),'{}')"),{code:'23514'});
    await role('anon');
    const change=(x,i,v,status)=>one('select public.friedrich_team_change($1,$2,$3,$4) as value',[x,i,v,status]);
    assert.equal((await feed(aa.device_token)).find(t=>t.id===order).details.positions[0].quantity,7);
    await assert.rejects(change(aa.device_token,order,1,'collected'),{code:'40001'});
    assert.equal(await change(aa.device_token,order,1,'taken'),2);
    await assert.rejects(change(bb.device_token,order,1,'taken'),{code:'40001'});
    assert.equal(await change(bb.device_token,order,2,'ready'),3);
    assert.equal(await change(aa.device_token,order,3,'collected'),4);
    assert.equal(await change(bb.device_token,res,1,'taken'),2);
    assert.equal(await change(bb.device_token,res,2,'confirmed'),3);
    await role('authenticated',OWNER);
    assert.equal(await one('select public.friedrich_team_revoke($1) as value',[a.id]),true);
    await role('anon');
    await assert.rejects(feed(aa.device_token),{code:'42501'});
    assert.equal((await feed(bb.device_token)).length,2);
  }finally{await db.close();}
});
