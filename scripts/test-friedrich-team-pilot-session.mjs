import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {PGlite} from '@electric-sql/pglite';
test('uses current Friedrich owner only; staff keep their own access and audit',async()=>{
  const db=new PGlite(),owner='00000000-0000-4000-8000-000000000001',other='00000000-0000-4000-8000-000000000002',worker='00000000-0000-4000-8000-000000000003',task='00000000-0000-4000-8000-000000000456',fid='6a5484d1-daf6-4263-897d-24cdf536aa29';
  const sql=(name)=>readFile(new URL('../supabase/migrations/'+name+'.sql',import.meta.url),'utf8');
  try{
    await db.exec(`create role anon;create role authenticated;create role service_role;create schema auth;
    create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
    create table public.business_members (business_id uuid not null,user_id uuid not null,role text not null);
    insert into public.business_members values ('${fid}','${owner}','owner'),
     ('00000000-0000-4000-8000-000000000009','${other}','owner'),('${fid}','${worker}','editor');`);
    for(const f of ['20261210133500_friedrich_team_access','20261210134500_friedrich_team_group_signup','20261210145100_friedrich_team_owner_intake','20261210151400_friedrich_team_pilot_session'])await db.exec(await sql(f));
    await db.exec(`insert into friedrich_team_private.tasks(id,external_key,kind,event_at,details,reservation_name)
    values ('${task}','fixture','reservation_request',now(),'{"guests":4}','Testgast');`);
    const value=async(s,params=[]) => (await db.query(s,params)).rows[0]?.value;
    async function role(role,uid=''){await db.exec('reset role');await db.query("select set_config('request.jwt.claim.sub',$1,false)",[uid]);await db.exec('set role '+role);}
    const read=()=>value('select public.friedrich_team_pilot_feed() as value');
    const change=(version,state)=>value('select public.friedrich_team_pilot_change($1,$2,$3) as value',[task,version,state]);
    for(const [roleName,uid] of [['anon',''],['authenticated',other],['authenticated',worker]]){
      await role(roleName,uid);await assert.rejects(read(),{code:'42501'});await assert.rejects(change(1,'taken'),{code:'42501'});
    }
    await role('authenticated',owner);
    assert.deepEqual((await read())[0].details,{guests:4,name:'Testgast'});
    assert.equal(await change(1,'taken'),2);
    await assert.rejects(change(1,'taken'),{code:'40001'});
    const invite=await value("select public.friedrich_team_invite('Test Team') as value");
    await role('anon');
    const {device_token}=await value('select public.friedrich_team_activate($1) as value',[invite.invite]);
    assert.equal((await value('select public.friedrich_team_feed($1) as value',[device_token]))[0].version,2);
    assert.equal(await value('select public.friedrich_team_change($1,$2,2,$3) as value',[device_token,task,'confirmed']),3);
    await role('authenticated',owner);
    const audit=await value('select public.friedrich_team_activity() as value');
    assert.deepEqual(audit.map(x=>[x.employee_name,x.status]),[['Test Team','confirmed'],['Friedrich-Verwaltung','taken']]);
  }finally{await db.close();}
});
