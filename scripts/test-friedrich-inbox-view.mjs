import test from 'node:test';
import assert from 'node:assert/strict';
import {mountFriedrichInbox} from '../friedrich-inbox-view.mjs';

class Element {
  constructor(tag,ownerDocument){this.tagName=tag;this.ownerDocument=ownerDocument;this.children=[];this.handlers={};this.textContent='';}
  append(...children){this.children.push(...children);}
  replaceChildren(...children){this.children=children;}
  get childElementCount(){return this.children.length;}
  setAttribute(){}
  addEventListener(name,fn){this.handlers[name]=fn;}
  query(tag){return this.tagName===tag?this:this.children.map(x=>x.query(tag)).find(Boolean);}
}
function fixture(load) {
  const d={createElement(tag){return new Element(tag,d);}}, host=d.createElement('main');
  const called=[];
  const conn={from(table){called.push(table);return conn;},select(cols){called.push(cols);return conn;},
    eq(col,value){called.push([col,value]);return conn;},order(){return conn;},limit(n){called.push(n);return load();}};
  let allowed=false;
  const inbox=mountFriedrichInbox({db:conn,host,allowed:()=>allowed,businessId:'fixture-business'});
  return {inbox,called,host,setScope(v){allowed=v;inbox.sync();}};
}
test('not visible and no mail read for unauthorized or other business',async()=>{
  const f=fixture(()=>{throw Error('must not fetch')});
  f.host.query('details').open=true;await f.inbox.refresh();
  assert.equal(f.host.query('section').hidden,true);assert.deepEqual(f.called,[]);
});
test('owner sees Friedrich records, safely rendered and restricted to selected fields',async()=>{
  const f=fixture(async()=>({data:[{kind:'order',received_at:'2026-12-10T12:00Z',order_number:'999999'},
    {kind:'reservation',received_at:'2026-12-10T12:00Z',guest_count:3,review_required:true},
    {kind:'<img src=x>',raw_mail:'Never visible'}]}));
  f.setScope(true);f.host.query('details').open=true;await f.inbox.refresh();
  assert.deepEqual(f.called.slice(2),[['business_id','fixture-business'],40]);
  assert.doesNotMatch(f.called[1],/raw|mailbox|email|address/);
  const values=f.host.query('ul').children.map(x=>x.textContent);
  assert.equal(values.length,2);assert.match(values[0],/Bestellung.*999999/);assert.match(values[1],/Reservierungsanfrage.*3 Gäste.*Bitte prüfen/);
});
test('switching away or signing out discards in-flight records',async()=>{
  let complete;
  const f=fixture(()=>new Promise(r=>{complete=r;}));
  f.setScope(true);f.host.query('details').open=true;const pending=f.inbox.refresh();
  f.setScope(false);complete({data:[{kind:'invoice',received_at:'2026-12-10T12:00Z'}]});await pending;
  assert.equal(f.host.query('ul').childElementCount,0);assert.equal(f.host.query('section').hidden,true);
});
test('never suggests live mail reception on an empty or unavailable inbox',async()=>{
  let response={data:[]};
  const f=fixture(async()=>response);f.setScope(true);f.host.query('details').open=true;
  const status=f.host.query('details').children[3];
  await f.inbox.refresh();assert.match(status.textContent,/keinen aktiven Mailabruf/);
  response={error:{message:'confidential server details'}};await f.inbox.refresh();
  assert.match(status.textContent,/noch nicht verfügbar/);assert.doesNotMatch(status.textContent,/confidential/);
});
