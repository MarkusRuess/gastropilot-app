import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {manualTeamCard} from '../friedrich-team-intake-owner.mjs';
import {PGlite} from '@electric-sql/pglite';
const sql=(name)=>readFile(new URL('../supabase/migrations/'+name+'.sql',import.meta.url),'utf8');

test('only Friedrich owner can add exact orders and reservations, no duplicates or leaking documents',async()=>{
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

    await db.exec(await sql('20261210145100_friedrich_team_owner_intake'));
    const day=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Vienna'}).format(new Date());
    const input={kind:'order',day,time:'15:45',ref:'123456789',items:'4 × Lachs-Baguette\n2 × Mozzarella-Baguette'};
    assert.throws(()=>manualTeamCard({...input,items:'viele Brötchen'}));
    const add=(...args)=>one('select public.friedrich_team_owner_add($1,$2,$3,$4,$5) as value',args);
    const order=Object.values(manualTeamCard(input));
    const reservation=name=>Object.values(manualTeamCard({kind:'reservation_request',day,time:'15:45',guests:'6',name}));
    await role('anon');
    await assert.rejects(add(...order),{code:'42501'});
    await role('authenticated','00000000-0000-4000-8000-000000000002');
    await assert.rejects(add(...order),{code:'42501'});
    await role('authenticated',owner);
    await assert.rejects(add(...order.slice(0,4),{...order[4],email:'not-for-team'}),{code:'22023'});
    assert.equal(await add(...order),'added');
    assert.equal(await add(...order),'duplicate');
    assert.equal(await add(...reservation('Beispiel Anna')),'added');
    assert.equal(await add(...reservation('Beispiel Eva')),'added');
    assert.equal(await add(...reservation('BEISPIEL ANNA')),'duplicate');
    const group=await one('select public.friedrich_team_group_open(2) as value');
    await role('anon');
    const device=await one('select public.friedrich_team_group_join($1,$2,$3) as value',[group.username,group.password,'Test Gerät']);
    const feed=await one('select public.friedrich_team_feed($1) as value',[device.device_token]);
    assert.deepEqual(feed.find(x=>x.kind==='order').details,{orderNumber:'123456789',positions:[{product:'Lachs-Baguette',quantity:4},{product:'Mozzarella-Baguette',quantity:2}]});
    assert.equal(feed.filter(x=>x.kind==='reservation_request').length,2);
  }finally{await db.close();}
});
