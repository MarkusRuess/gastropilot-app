import assert from 'node:assert/strict';
import { createHmac, webcrypto } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { stripTypeScriptTypes } from 'node:module';
import test from 'node:test';
import { runInNewContext } from 'node:vm';

const webhook = readFileSync(new URL('../supabase/functions/judith-resend-inbound/index.ts',import.meta.url),'utf8').replace(/^import[^\n]+\n/,'');
const inbox = readFileSync(new URL('../judith-ai/postfach.html',import.meta.url),'utf8');
const classify = runInNewContext(inbox.slice(inbox.indexOf('  const classifyMail='),inbox.indexOf("  const filterBar=document.getElementById('jd-mail-menu');"))+';classifyMail;');
const source = stripTypeScriptTypes(webhook);
const key = Buffer.from('test-only-webhook-signing-key');
const requestBody = JSON.stringify({type:'email.received', data:{email_id:'test-message'}});
function request() {
  const id = 'fixture-event';
  const timestamp = String(Math.floor(Date.parse('2026-11-29T14:01:00Z')/1000));
  const signature = createHmac('sha256',key).update(id+'.'+timestamp+'.'+requestBody).digest('base64');
  return new Request('https://local.invalid/inbound',{method:'POST',body:requestBody,headers:{
    'svix-id':id,'svix-timestamp':timestamp,'svix-signature':'v1,'+signature,
  }});
}
function fixture(message, enabled=false, options={}) {
  const messages=new Map(), ledger=new Map(), sends=[];
  const env={
    RESEND_API_KEY:'test-key', RESEND_WEBHOOK_SECRET:'whsec_'+key.toString('base64'),
    SUPABASE_URL:'https://local.invalid', SUPABASE_SERVICE_ROLE_KEY:'test-service',
    JUDITH_MAIL_FROM:'Test <test@example.invalid>', JUDITH_AUTOMATIC_MAIL_ENABLED:enabled?undefined:'false',
  };
  let handle;
  runInNewContext(source,{
    TextEncoder, Date:class extends Date{static now(){return Date.parse('2026-11-29T14:01:00Z');}}, URL, Request, Response, atob, btoa, crypto:webcrypto, console, setTimeout,
    Deno:{env:{get:key=>env[key]},serve: handler=>{handle=handler;}},
    createClient: ()=>({from(table){
      if(table==='judith_ai_mail_messages')return {
        select() {
          const query={eq:()=>query,ilike:()=>query,neq:()=>query,order:()=>query,limit:async()=>({data:options.previous||[]})};
          return query;
        },
        upsert(row){
          const stored={...row,id:'stored-document'};
          messages.set(row.provider_message_id,stored);
          return {select:()=>({single:async()=>({data:stored})})};
        },
      };
      if(table==='judith_ai_mail_acknowledgements')return {
        select(){return {eq:(_field,id)=>({maybeSingle:async()=>({data:ledger.get(id)})})};},
        async insert(row) {
          if(ledger.has(row.message_id))return {error:{code:'23505'}};
          ledger.set(row.message_id,row);
          return {};
        },
        update(values){return {async eq(_field,id){Object.assign(ledger.get(id),values);return {};}};},
      };
      assert.equal(table,'judith_ai_customers');
      return {select:()=>({ilike:()=>({limit:async()=>({data:[]})})})};
    }}),
    async fetch(url, init) {
      if(url==='https://api.resend.com/emails/receiving/test-message')return Response.json({from:'kunde@example.invalid',to:['test@example.invalid'],created_at:'2026-11-29T14:00:00Z',...message});
      if(url==='https://api.resend.com/emails/receiving/test-message/attachments')return Response.json({data:[]});
      assert.equal(url,'https://api.resend.com/emails');
      assert.equal(init.method,'POST');
      sends.push({body:JSON.parse(init.body),key:init.headers['Idempotency-Key']});
      if(options.transportError)throw Error('Simulierter Verbindungsfehler');
      if(options.providerStatus)return Response.json({}, {status:options.providerStatus});
      return Response.json({id:'test-'+sends.length});
    },
  });
  return {handle, messages, ledger, sends};
}
const cake={subject:'Sacher',text:'Ich hätte gerne eine für 12 Personen und möchte sie abholen.'};
test('The explicit pause stores messages without sending', async()=>{
  const f=fixture(cake);
  const result=await f.handle(request());
  assert.equal(result.status,200);
  assert.equal((await result.json()).automatic_mail_paused,true);
  assert.equal(f.messages.size,1);
  assert.equal(f.ledger.size,0);
  assert.equal(f.sends.length,0);
});
test('A short cake order is visible in sales and acknowledged exactly once on concurrent delivery', async()=>{
  const f=fixture(cake,true);
  assert.equal(classify({subject:cake.subject, body_text:cake.text, sender_email:'kunde@example.invalid'}),'cake');
  for(const result of await Promise.all([f.handle(request()),f.handle(request())]))assert.equal(result.status,200);
  assert.equal(f.messages.size,1);
  assert.equal(f.ledger.size,1);
  const customerSends=f.sends.filter(s=>s.body.to.includes('kunde@example.invalid'));
  assert.equal(customerSends.length,1);
  assert.equal(customerSends[0].key,'judith-ack-stored-document');
  assert.equal(f.ledger.values().next().value.status,'sent');
  assert.equal(f.sends.length,2);
  assert.equal(customerSends[0].body.bcc,undefined);
  const internal=f.sends.filter(s=>s.body.to.includes('office@judithwalli.at'));
  assert.equal(internal.length,1);
  assert.equal(internal[0].key,'judith-ack-office-stored-document');
  assert.equal(internal[0].body.reply_to,'kunde@example.invalid');
  assert.ok(internal[0].body.text.includes(cake.text));
  assert.ok(internal[0].body.text.includes(cake.subject));
  assert.match(customerSends[0].body.text,/Abholdatum: _+/);
  assert.doesNotMatch(customerSends[0].body.text,/Personenanzahl: _+/);
});
for(const [label,message] of [
  ['cancellation',{subject:'Absage zur Hochzeitstorte',text:'Wir möchten stornieren.'}],
  ['cancellation in the body',{subject:'Tortenanfrage',text:'Bitte den Auftrag stornieren.'}],
  ['invoice',{subject:'Rechnung zur Hochzeitstorte',text:'Rechnung im Anhang.'}],
  ['newsletter',{subject:'Sacher-Angebot',text:'Abholung möglich.',headers:{'List-Unsubscribe':'<mailto:list@example.invalid>'}}],
  ['automatic reply',{subject:'Tortenanfrage',text:'Ich bin abwesend.',headers:{'Auto-Submitted':'auto-replied'}}],
  ['ordinary reply',{subject:'Re: Tortenanfrage',text:'Danke!'}],
  ['quoted customer request',{subject:'Re: Sacher',text:'Danke.\n> Ich möchte für 12 Personen bestellen.'}],
]) {
  test(label+' is recorded without an automatic acknowledgement',async()=>{
    const f=fixture(message,true);
    assert.equal((await f.handle(request())).status,200);
    assert.equal(f.messages.size,1);
    assert.equal(f.sends.length,0);
  });
}

const customerReply={subject:'AW: Wir haben die Anfrage erhalten',text:'Bitte in Rosa.\n> Nachricht aus dem alten Verlauf'};
test('An acknowledgement reply goes to the secretary once and uses matching customer context', async()=>{
  const f=fixture(customerReply,true,{previous:[
    {sender_email:'anderekunde@example.invalid',subject:'Sacher',body_text:'Telefon: 0123 999999'},
    {sender_email:'Beispiel <kunde@example.invalid>',subject:'Sacher',body_text:'Telefon: 0123 456789'},
  ]});
  const first=await f.handle(request()), repeat=await f.handle(request());
  assert.equal((await first.json()).secretary_notification,true);
  assert.equal((await repeat.json()).secretary_notification,true);
  assert.equal(f.sends.length,1);
  assert.deepEqual(f.sends[0].body.to,['office@judithwalli.at']);
  assert.match(f.sends[0].body.text,/0123 456789/);
  assert.doesNotMatch(f.sends[0].body.text,/999999|aus dem alten Verlauf/);
});
for(const [label,options,status] of [
  ['provider refusal',{providerStatus:422},'failed'],
  ['uncertain transport',{transportError:true},'reserved'],
]){
  test(label+' is reported honestly and never repeats the secretary send',async()=>{
    const f=fixture(customerReply,true,options);
    for(let i=0;i<2;i++){
      const response=await f.handle(request());
      assert.equal(response.status,200);
      assert.equal((await response.json()).secretary_notification,false);
    }
    assert.equal(f.sends.length,1);
    assert.equal(f.ledger.values().next().value.status,status);
  });
}
test('A reply that consists only of quoted text does not trigger a send',async()=>{
  const f=fixture({...customerReply,text:'> Ursprüngliche Anfrage'},true);
  assert.equal((await f.handle(request())).status,200);
  assert.equal(f.messages.size,1);
  assert.equal(f.sends.length,0);
});

test('Pre-activation and undated mail are stored without sending',async()=>{
  for(const created_at of ['2026-11-28T12:00:00Z',undefined]){
    const f=fixture({...cake,created_at},true);
    const result=await f.handle(request());
    assert.equal((await result.json()).automatic_mail_skipped,true);
    assert.equal(f.sends.length,0);
  }
});

test('Spam and mailing lists are separated without hiding ambiguous orders',()=>{
  const classifyOne=(subject,body_text,sender_email='kunde@example.invalid')=>classify({subject,body_text,sender_email});
  assert.equal(classifyOne('Sicherheitswarnung','Bitte anmelden'),'spam');
  assert.equal(classifyOne('Aktuelle Informationen','Newsletter abbestellen'),'news');
  assert.equal(classifyOne('Bestellung','20 Dosen Kakaostangerl\nNewsletter abbestellen'),'unclear');
  assert.equal(classifyOne('Bestellung','20 Dosen Kakaostangerl'),'cake');
  assert.equal(classifyOne('Rechnung','Rechnung im Anhang'),'invoices');
});
