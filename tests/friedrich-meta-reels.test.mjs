import {test} from 'node:test';
import assert from 'node:assert/strict';
import {reelAction} from '../supabase/functions/friedrich-meta/reels.mjs';
import {handler} from '../supabase/functions/friedrich-meta/index.ts';
import {IG,PAGE} from '../supabase/functions/friedrich-meta/core.mjs';
const binary=Uint8Array.of(0,0,0,20,102,116,121,112,105,115,111,109);
const job='11111111-2222-4333-8444-555555555555', media='12455678901', published='14355678902';
const venue='https://markusruess.github.io';
function fixture(channel,{ambiguous=false,badUri=false,badSession=false,urlVariant=false}={}){
 const ig=channel==='instagram',path=ig?'/ig-api-upload/':'/video-upload/';
 let row=null, writes=[], checkpoints=[],providerStatus='FINISHED';
 const rpc=async(name,args)=>{
   if(name==='friedrich_direct_reel_stage_checkpoint'){
     checkpoints.push(args);
     assert.equal(args.p_id,job);
     if(args.p_media)row.media_id=args.p_media;
     return true;
   }
   assert.equal(name,'friedrich_direct_reel');
   assert.equal(args.p_owner,'owner');
   assert.equal(args.p_channel,channel);
   const p=args.p_action;
   if(p==='claim_stage'){
     assert.equal(args.p_digest.length,43);
     if(row)return {...row,claimed:false};
     return row={phase:'staging',id:job,claimed:true,caption:args.p_caption};
   }
   assert.equal(args.p_id,job);
   if(p==='read')return row;
   if(p==='stage_complete'){
     assert.equal(args.p_media,media);
     return row={...row,phase:'staged',media_id:media};
   }
   if(p==='claim_publish'){
     if(row.phase!=='staged')return null;
     return row={...row,phase:'publishing',claimed:true};
   }
   if(p==='publish_submit')return row={...row,phase:'submitted',external_id:args.p_external};
 };
 const fetcher=async(url,init)=>{
   const u=new URL(url);
   if(init.method==='POST')writes.push(u.pathname);
   if(u.hostname==='rupload.facebook.com'){
     assert.equal(init.headers.Authorization,'OAuth page-test');
     assert.deepEqual(init.body,binary);
     return Response.json({success:true});
   }
   assert.equal(u.host,'graph.facebook.com');
   assert.equal(init.headers.Authorization,'Bearer page-test');
   const start='/v27.0/'+(ig?IG+'/media':PAGE+'/video_reels');
   const mediaNode='/v27.0/'+media;
   if(u.pathname===start&&(ig||init.body.get('upload_phase')==='start')){
     if(!ig)assert.equal(init.body.get('video_state'),null);
     if(ig)assert.equal(init.body.get('upload_type'),'resumable');
     if(badSession)return Response.json({error:{message:'do not retain this',code:200,error_subcode:388}}, {status:400});
     const v=(badUri?'https://not-meta.invalid':'https://rupload.facebook.com')+path+(urlVariant?(ig?'':'v26.0/'):'v27.0/')+media+(urlVariant?'/':'');
     return Response.json(ig?{id:media,uri:v}:{video_id:media,upload_url:v});
   }
   if(u.pathname===mediaNode){
     const isPublic= row.phase==='submitted';
     return Response.json(ig?{id:media,status_code:providerStatus}:{id:media,permalink_url:'https://www.facebook.com/reel/'+media,status:{uploading_phase:{status:'complete'},publishing_phase:{status:isPublic?'complete':'not_started'}}});
   }
   if(ig&&u.pathname==='/v27.0/'+published)return Response.json({id:published,permalink:'https://www.instagram.com/reel/Test/'});
   assert.equal(u.pathname,ig?'/v27.0/'+IG+'/media_publish':start);
   if(ig)assert.equal(init.body.get('creation_id'),media);
   else{assert.equal(init.body.get('upload_phase'),'finish');assert.equal(init.body.get('video_state'),'PUBLISHED');}
   if(ambiguous)throw Error('timeout after sending');
   return Response.json(ig?{id:published}:{success:true});
 };
 return {writes,checkpoints,status(value){providerStatus=value;},run: (action,confirm='')=>reelAction({
   req:new Request('https://unit-test.invalid/?channel='+channel+'&job='+job,{method:'POST',
    headers:{'content-type':'application/octet-stream','x-reel-confirm':confirm,'x-reel-caption':'Hallo'},
    body:action==='reel-stage'?binary:undefined}),action,uid:'owner',version:'v27.0',pageToken:'page-test',rpc,fetcher
 })};
}
for(const channel of ['facebook','instagram'])test(channel+': private stage is not publication; exact confirmation, durable dedup, verified link',async()=>{
 const f=fixture(channel);
 assert.equal((await f.run('reel-stage')).status,'staged');
 assert.equal(f.writes.length,2);
 assert.equal((await f.run('reel-stage')).status,'staged');
 assert.equal(f.writes.length,2);
 assert.equal((await f.run('reel-status')).status,'ready');
 assert.equal((await f.run('reel-publish')).status,'invalid');
 assert.equal(f.writes.length,2);
 assert.equal((await f.run('reel-publish',channel)).status,'submitted');
 assert.equal((await f.run('reel-publish',channel)).status,'published');
 assert.equal(f.writes.length,3);
});
test('refuses alternate host and never replays an ambiguous public write',async()=>{
 const wrong=fixture('instagram',{badUri:true});
 assert.equal((await wrong.run('reel-stage')).status,'held');
 assert.equal(wrong.writes.length,1);
 const f=fixture('facebook',{ambiguous:true});
 await f.run('reel-stage');
 assert.equal((await f.run('reel-publish','facebook')).status,'held');
 assert.equal((await f.run('reel-publish','facebook')).status,'held');
 assert.equal(f.writes.length,3);
});
test('runtime defaults to private-only and verifies owner before any Meta or SQL call',async()=>{
 const settings={url:'https://unit-test.invalid',service:'service',anon:'anon',clientSecret:'fixture-secret-string',key:'A'.repeat(43),configId:'12345678901234',version:'v27.0'};
 const mock=async url=>{
   const u=new URL(url);
   if(u.pathname==='/auth/v1/user')return Response.json({id:'owner'});
   if(u.pathname==='/rest/v1/business_members')return Response.json([{role:'owner'}]);
   assert.fail('Unexpected outbound call');
 };
 const h=handler(settings,mock);
 const req=action=>new Request(settings.url+'/?action='+action,{method:'POST',headers:{Origin:venue,Authorization:'Bearer '+'A'.repeat(40)}});
 assert.deepEqual(await (await h(req('reel-capability'))).json(),{status:'capability',stage:true,publish:false});
 assert.equal((await h(req('reel-publish'))).status,403);
 const off=handler({...settings,reelsMode:'off',reelsPublishEnabled:true},mock);
 assert.deepEqual(await (await off(req('reel-capability'))).json(),{status:'capability',stage:false,publish:false});
 assert.equal((await off(req('reel-stage'))).status,403);
 assert.equal((await h(new Request(settings.url+'/?action=reel-stage',{method:'POST',headers:{Origin:venue}}))).status,403);
});

test('diagnostic retains only safe enums and bounded numeric provider metadata',async()=>{
 const denied=fixture('facebook',{badSession:true});
 const stopped=await denied.run('reel-stage');
 assert.equal(stopped.status,'held');
 assert.deepEqual(stopped.diagnostic,{checkpoint:'session_start',p_http:400,p_code:200,p_subcode:388});
 assert.equal(denied.checkpoints.at(-1).p_code,200);
 assert.equal(JSON.stringify(denied.checkpoints).includes('do not retain'),false);
 const wrong=fixture('instagram',{badUri:true});
 const next=await wrong.run('reel-stage');
 assert.equal(next.diagnostic.checkpoint,'upload_url');
 assert.equal(wrong.checkpoints.at(-1).p_media,media);
 assert.equal(wrong.writes.length,1);
});
test('allows version and trailing slash changes only on the exact Meta rupload resource',async()=>{
 for(const channel of ['facebook','instagram']){
   const f=fixture(channel,{urlVariant:true});
   assert.equal((await f.run('reel-stage')).status,'staged');
   assert.deepEqual(f.checkpoints.map(x=>x.p_checkpoint),['session_start','session_response','binary_upload','stage_complete']);
   assert.equal(f.checkpoints[1].p_media,media);
 }
});
