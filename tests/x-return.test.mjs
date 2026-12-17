import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
const source=readFileSync(new URL('../x-judith/callback/return.js',import.meta.url),'utf8');
const path='/gastropilot-app/x-judith/callback/';
const state='a'.repeat(43), code='sample-code';
function run(q,{origin='https://markusruess.github.io',closed=false}={}){
  const events=[], status={};
  const location={origin,pathname:path,search:q};
  vm.runInNewContext(source,{URLSearchParams,location,
    history:{replaceState:(_s,_t,url)=>events.push(['clean',url])},
    document:{getElementById:()=>status},
    window:{opener:{closed,postMessage:(data,target)=>events.push(['relay',JSON.parse(JSON.stringify(data)),target])}}});
  return {events,status:status.textContent};
}
test('scrubs callback before relaying only to the same origin',()=>{
  const {events}=run('?state='+state+'&code='+code);
  assert.deepEqual(events,[['clean',path],['relay',{type:'gp-judith-x-return-v1',state,code},'https://markusruess.github.io']]);
});
test('wrong origin, duplicate fields and missing opener do not relay',()=>{
  for(const [q,options] of [['?state='+state+'&code='+code,{origin:'https://example.test'}],
    ['?state='+state+'&code='+code+'&code=other',{}],['?state='+state+'&code='+code,{closed:true}],
    ['?state=bad&code='+code,{}]]){
    assert.deepEqual(run(q,options).events,[['clean',path]]);
  }
});
test('declined access does not relay outside content or claim success',()=>{
  const {events,status}=run('?state='+state+'&error=access_denied&error_description=private-value');
  assert.deepEqual(events[1],['relay',{type:'gp-judith-x-return-v1',state,error:true},'https://markusruess.github.io']);
  assert.ok(!status.includes('private-value'));
});
