import {test} from 'node:test';
import assert from 'node:assert/strict';
import {cut,example} from './mira-cut.mjs';

test('Mira exports six contiguous cues and a matching cut',()=>{
  for(const seconds of [3,4,5]){
    const {project,srt}=cut(example.map(s=>s.slice(0,46)),seconds);
    assert.equal(project.brand,'mira');
    assert.equal(project.shots.length,6);
    assert.ok(srt.endsWith('\n'));
    assert.ok(srt.includes('00:00:'+6*seconds+',000'));
    project.shots.forEach(({start,end},i)=>{
      assert.equal(start,i*seconds);
      assert.equal(end,start+seconds);
    });
  }
});
test('Mira blocks invalid durations, missing and unsafe captions',()=>{
  assert.throws(()=>cut(example,6));
  assert.throws(()=>cut(example.slice(1),4));
  for(const s of ['','<i>','a'.repeat(65),'{x}']){
    assert.throws(()=>cut([s,...example.slice(1)],4));
  }
});
