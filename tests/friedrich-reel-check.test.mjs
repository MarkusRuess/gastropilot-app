import {test} from 'node:test';
import assert from 'node:assert/strict';
import {fileNameOK,hasIsoMediaHeader,videoChecks} from '../meta-friedrich/reel-check.mjs';
test('cross-post preview gates basic dimensions and short Reel duration',()=>{
 assert.deepEqual(videoChecks({width:1080,height:1920,duration:25}),[]);
 for(const sample of [{width:1920,height:1080,duration:25},{width:540,height:960,duration:3.9},{width:540,height:960,duration:60.1},{width:540,height:960,duration:Infinity}]){
  assert.ok(videoChecks(sample).length>0);
 }
 assert.equal(fileNameOK('clip.MP4'),true);
 assert.equal(fileNameOK('file.mp4.exe'),false);
 assert.equal(hasIsoMediaHeader(Uint8Array.from([0,0,0,32,102,116,121,112,105,115,111,109])),true);
 assert.equal(hasIsoMediaHeader(Uint8Array.from([0,1,2])),false);
});
