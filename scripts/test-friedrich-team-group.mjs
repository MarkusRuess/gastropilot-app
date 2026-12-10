import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {PGlite} from '@electric-sql/pglite';
const sql=(name)=>readFile(new URL('../supabase/migrations/'+name+'.sql',import.meta.url),'utf8');

test('one group login, named devices, limited signups, auditable edits and no staff admin rights',async()=>{
  const db=new PGlite(), owner='00000000-0000-4000-8000-000000000001';
  try{
    await db.exec(`create role anon; create role authenticated; create role service_role;
      create schema auth;
      create function auth.uid() returns uuid language sql stable as $$
        select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
      create table public.business_members (business_id uuid not null,user_id uuid not null,role text not null);
      insert into public.business_members values ('6a5484d1-daf6-4263-897d-24cdf536aa29','${owner}','owner');`);
    await db.exec(await sql('20261210133500_friedrich_team_access'));
    await db.exec(await sql('20261210134500_friedrich_team_group_signup'));
    const one=async(s,params=[]) => (await db.query(s,params)).rows[0]?.value;
    async function role(role,uid=''){await db.exec('reset role');await db.query("select set_config('request.jwt.claim.sub',$1,false)",[uid]);await db.exec('set role '+role);}
    await role('anon');
    await assert.rejects(one('select public.friedrich_team_group_open(2) as value'),{code:'42501'});
    await role('authenticated',owner);
    const group=await one('select public.friedrich_team_group_open(2) as value');
    assert.equal(group.username,'friedrich-team');assert.match(group.password,/^[a-f0-9]{24}$/);
    await role('anon');
    const join=(name,pass=group.password)=>one('select public.friedrich_team_group_join($1,$2,$3) as value',[group.username,pass,name]);
    await assert.rejects(join('Test Fehler','b'.repeat(24)),{code:'42501'});
    await assert.rejects(join(''),{code:'42501'});
    const a=await join('Test Anna'),b=await join('Test Ben');
    assert.notEqual(a.device_token,b.device_token);
    await assert.rejects(join('Test C'),{code:'42501'});
    await assert.rejects(one('select public.friedrich_team_activity() as value'),{code:'42501'});
    await role('service_role');
    const task=await one("insert into friedrich_team_private.tasks(external_key,kind,event_at,details) values ('reservation:test','reservation_request',now(),'{\"guests\":4}') returning id as value");
    await role('anon');
    const change=(x,v,s)=>one('select public.friedrich_team_change($1,$2,$3,$4) as value',[x,task,v,s]);
    assert.equal(await change(a.device_token,1,'taken'),2);
    assert.equal(await change(b.device_token,2,'confirmed'),3);
    await role('authenticated',owner);
    const activity=await one('select public.friedrich_team_activity() as value');
    assert.deepEqual(activity.map(a=>[a.employee_name,a.status]).sort(),[['Test Anna','taken'],['Test Ben','confirmed']]);
    const devices=await one('select public.friedrich_team_devices() as value');
    assert.deepEqual(devices.map(x=>x.label).sort(),['Test Anna','Test Ben']);
    assert.equal(await one('select public.friedrich_team_group_close() as value'),true);
    await role('anon');
    assert.equal((await one('select public.friedrich_team_feed($1) as value',[a.device_token])).length,1);
    await assert.rejects(join('Test D'),{code:'42501'});
  }finally{await db.close();}
});
