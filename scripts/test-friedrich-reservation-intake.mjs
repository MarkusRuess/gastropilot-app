import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {PGlite} from '@electric-sql/pglite';
import {planReservationMail} from '../supabase/functions/friedrich-reservation-intake/parse.mjs';
const h='Subject: Neue Tischreservierung\r\nContent-Type: text/plain; charset=UTF-8\r\n';
const body='Name: Beispiel Gast\nE-Mail: test@example.invalid\nPersonen: 6\nWunschtermin: 24.12.2099\nUhrzeit: 18:00\nNachricht:';
test('exact four fields only; no guessing or sharing messages and contact details',()=>{
 assert.deepEqual(planReservationMail(h,body),{outcome:'reservation',name:'Beispiel Gast',day:'2099-12-24',time:'18:00',guests:6});
 for(const input of [body.replace('Name: Beispiel Gast',''),body.replace('24.12.2099','31.11.2099'),body.replace('18:00','24:00'),body+'\nWir brauchen einen Hochstuhl.',body+'\nPersonen: 8',body.replace('Personen: 6','Personen: 160')])assert.deepEqual(planReservationMail(h,input),{outcome:'review'});
 assert.deepEqual(planReservationMail(h.replace('Neue','AW: Neue'),body),{outcome:'review'});
 assert.deepEqual(planReservationMail(h.replace('text/plain','multipart/mixed'),body),{outcome:'review'});
 assert.deepEqual(planReservationMail(h.replace('Neue Tischreservierung','Rechnung'),body),{outcome:'ignore'});
});
test('dedupe, no backfill, one-time job token, owner-only health and service-only writes',async()=>{
 const db=new PGlite();
 const sql=(name,origin='../supabase/migrations/')=>readFile(new URL(origin+name+'.sql',import.meta.url),'utf8');
 const fid='6a5484d1-daf6-4263-897d-24cdf536aa29',owner='00000000-0000-4000-8000-000000000001';
 try{
 await db.exec(`create role anon; create role authenticated; create role service_role; create schema auth;create schema net;
 create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
 create table public.business_members(business_id uuid,user_id uuid,role text);insert into public.business_members values('${fid}','${owner}','owner');
 create function net.http_post(url text,headers jsonb,body jsonb,timeout_milliseconds integer) returns bigint language sql as $$ select 1::bigint $$;`);
 for(const f of ['20261210133500_friedrich_team_access','20261210134500_friedrich_team_group_signup','20261210145100_friedrich_team_owner_intake'])await db.exec(await sql(f));
 await db.exec(await sql('20261210154700_friedrich_reservation_mail_intake'));
 const val=async(q,args=[]) => (await db.query(q,args)).rows[0].value;
 const role=async name=>{await db.exec('reset role');await db.exec('set role '+name);};
 const token='a'.repeat(64), claim=()=>val('select public.friedrich_reservation_mail_claim($1) as value',[token]);
 const commit=(v,i)=>val('select public.friedrich_reservation_mail_commit($1,1,$2,$3) as value',[token,v,JSON.stringify(i)]);
 async function seed(){
 await db.exec('reset role');
 await db.query("update friedrich_team_private.reservation_mail_state set enabled=true,nonce_hash=friedrich_team_private.token_digest($1),nonce_until=now()+interval '60 seconds',lease_until=null",[token]);
 await role('service_role');
 }
 await role('anon');await assert.rejects(claim(),{code:'42501'});
 await seed();assert.deepEqual(await claim(),{validity:null,checkpoint:0});assert.equal(await claim(),null);
 await assert.rejects(commit(40,[{uid:40,outcome:'review'}]),{code:'22023'});
 assert.equal((await commit(40,[])).seeded,true);
 await seed();assert.deepEqual(await claim(),{validity:1,checkpoint:40});
 const day=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Vienna'}).format(new Date(Date.now()+86400000));
 const evt={outcome:'reservation',day,time:'13:00',guests:4,name:'Testsample'};
 const out=await commit(43,[{uid:41,...evt},{uid:42,...evt},{uid:43,outcome:'review'}]);
 assert.deepEqual(out,{added:1,review:1,seeded:false});
 await db.exec('reset role');assert.equal(await val('select count(*)::int as value from friedrich_team_private.tasks'),1);
 await db.query("select set_config('request.jwt.claim.sub',$1,false)",[owner]);await role('authenticated');
 assert.equal((await val('select public.friedrich_reservation_mail_health() as value')).recent_review,1);
 await assert.rejects(claim(),{code:'42501'});
 }finally{await db.close();}
});
