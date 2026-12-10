import test from 'node:test';
import assert from 'node:assert/strict';
test('uses EXAMINE and bounded header/body PEEK; seeds without touching messages',async()=>{
 const enc=new TextEncoder(),dec=new TextDecoder();
 const headers='Subject: Neue Tischreservierung\r\nContent-Type: text/plain\r\n\r\n';
 const body='Name: Beispiel Gast\nPersonen: 6\nDatum: 24.12.2099\nUhrzeit: 18:00\n';
 const fixture=['Subject: Rechnung\r\n\r\n',headers];
 const commands=[];
 let pending=new Uint8Array(0);
 const box={read:async b=>{const n=Math.min(13,b.length,pending.length);if(!n)return null;b.set(pending.slice(0,n));pending=pending.slice(n);return n},
   write:async b=>{
     const cmd=dec.decode(b).trim(); if(!cmd.includes('LOGIN'))commands.push(cmd);
     const tag=cmd.split(' ')[0];
     let untag='';
     if(cmd.includes('EXAMINE'))untag='* OK [UIDNEXT 43]\r\n* OK [UIDVALIDITY 7]\r\n';
     if(cmd.includes('SEARCH'))untag='* SEARCH 41 42\r\n';
     const blob=tag==='H0'?fixture[0]:tag==='H1'?fixture[1]:tag==='T1'?body:null;
     if(blob!==null)untag='* 1 FETCH (BODY[TEXT] {'+enc.encode(blob).length+'}\r\n'+blob+')\r\n';
     pending=enc.encode(untag+tag+' OK '+(cmd.includes('EXAMINE')?'[READ-ONLY] ':'')+'done\r\n');return b.length;
   },close:()=>{}};
 globalThis.Deno={env:{get:()=> 'Aa9!'+'0'.repeat(32)},connectTls:async()=>{pending=enc.encode('* OK test\r\n');return box;}};
 const {collectBox}=await import('../supabase/functions/friedrich-reservation-intake/imap.ts');
 const {planReservationMail,isReservation,canReadBody}=await import('../supabase/functions/friedrich-reservation-intake/parse.mjs');
 const opts={plan:planReservationMail,qualify:isReservation,canRead:canReadBody};
 assert.deepEqual(await collectBox({...opts,validity:null,checkpoint:0}),{validity:7,checkpoint:42,items:[]});
 assert.ok(!commands.some(x=>x.includes('FETCH')));
 const result=await collectBox({...opts,validity:7,checkpoint:40});
 assert.deepEqual(result,{validity:7,checkpoint:42,items:[{uid:42,outcome:'reservation',name:'Beispiel Gast',day:'2099-12-24',time:'18:00',guests:6}]});
 assert.equal(commands.filter(x=>x.includes('PEEK[TEXT]')).length,1);
 assert.ok(commands.includes('T1 UID FETCH 42 (BODY.PEEK[TEXT]<0.8192>)'));
});
