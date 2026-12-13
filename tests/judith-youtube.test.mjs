import {test} from 'node:test';
import assert from 'node:assert/strict';
import {handler} from '../supabase/functions/judith-youtube/index.ts';
import {SCOPES,hasScopes,seal,unseal,consentUrl,mp4,uploadMetadata} from '../supabase/functions/judith-youtube/core.mjs';
const channel='UC'+'x'.repeat(22), other='UC'+'y'.repeat(22), owner='a-owner', secret='very-private-client-secret', videoId='12345AbC_xY';
const config={url:'https://test.example',service:'service-only',anon:'public',clientId:'tester.apps.googleusercontent.com',clientSecret:secret,channel};
const origin='https://markusruess.github.io', auth='Bearer '+'a'.repeat(40);
const bytes=new Uint8Array(24);
new DataView(bytes.buffer).setUint32(0,24);
bytes.set([102,116,121,112],4);
const form=()=>{
 const body=new FormData();
 body.set('file',new File([bytes],'sample.mp4',{type:'video/mp4'}));
 body.set('title','Private example');
 body.set('description','description');
 body.set('madeForKids','no');
 return body;
};
function request(action,body=undefined){
 const str=JSON.stringify({action});
 return new Request('https://test.example'+(body?'?action=upload':''),{method:'POST',
  headers:{origin,authorization:auth,'content-length':body?'900':String(str.length),...(body?{}:{'content-type':'application/json'})},body:body||str});
}
async function fixture({match=true,role='owner',claim='claimed',receipt=true,configured=true}={}){
 const encrypted=await seal(secret,'a-refresh-token',owner+'\0'+channel);
 const calls=[];
 const handlerFn=handler({...config,channel:configured?channel:''},async (u,init)=>{
   let url=new URL(u);calls.push(url);
   if(url.pathname==='/auth/v1/user')return Response.json({id:owner});
   if(url.pathname.endsWith('/business_members'))return Response.json([{role}]);
   if(url.pathname.endsWith('/judith_youtube_state_start'))return Response.json(true);
   if(url.pathname.endsWith('/judith_youtube_state_take'))return Response.json([{owner_id:owner,verifier:'verifier'}]);
   if(url.pathname.endsWith('/judith_youtube_connection')){
    const args=JSON.parse(init.body);
    return Response.json(args.p_action==='read'?encrypted:'saved');
   }
   if(url.pathname==='/token')return Response.json({access_token:'access',refresh_token:'a-refresh-token',scope:SCOPES.join(' ')});
   if(url.pathname==='/youtube/v3/channels')return Response.json({items:[{id:match?channel:other}]});
   if(url.pathname.endsWith('/judith_youtube_upload_claim'))return Response.json(JSON.parse(init.body).p_receipt?'saved':claim);
   if(url.pathname==='/upload/youtube/v3/videos'){
     const upload=await init.body.text();
     assert.match(upload,/"privacyStatus":"private"/);
     assert.match(upload,/"selfDeclaredMadeForKids":false/);
     assert.equal(new Headers(init.headers).get('authorization'),'Bearer access');
     return Response.json({id:videoId,snippet:{channelId:receipt?channel:other},status:{privacyStatus:'private'}});
   }
   throw new Error('Unmocked '+url);
 });
 return {h:handlerFn,calls};
}
test('exact scopes, PKCE, and no inherited grants',()=>{
 const u=new URL(consentUrl({clientId:'test',redirect:'https://example.test',state:'test',challenge:'pkce'}));
 assert.equal(u.searchParams.get('access_type'),'offline');
 assert.equal(u.searchParams.get('code_challenge_method'),'S256');
 assert.equal(u.searchParams.get('include_granted_scopes'),'false');
 assert.equal(hasScopes([...SCOPES].reverse().join(' ')),true);
 assert.equal(hasScopes(SCOPES[1]),false);
 assert.equal(hasScopes([...SCOPES,'https://www.googleapis.com/auth/adwords'].join(' ')),false);
});
test('encrypted token must match channel and owner context',async()=>{
 const s=await seal(secret,'secret-token',owner+'\0'+channel);
 assert.equal(await unseal(secret,s,owner+'\0'+channel),'secret-token');
 await assert.rejects(unseal(secret,s,owner+'\0'+other));
});
test('metadata cannot request public and rejects invalid title/file',()=>{
 assert.equal(uploadMetadata('title','text',false).status.privacyStatus,'private');
 assert.equal(uploadMetadata('<title>','text',false),null);
 assert.equal(mp4(bytes),true);assert.equal(mp4(new Uint8Array(24)),false);
});
test('non-owner cannot start or upload',async()=>{
 const {h,calls}=await fixture({role:'employee'});
 assert.equal((await h(request('start'))).status,403);
 assert.equal((await h(request('upload',form()))).status,403);
 assert.equal(calls.some(u=>u.host==='www.googleapis.com'),false);
});
test('no account set means fail closed, not a random target',async()=>{
 const {h}=await fixture({configured:false});
 assert.deepEqual(await (await h(request('start'))).json(),{status:'credentials'});
});
test('wrong channel blocks before any upload',async()=>{
 const {h,calls}=await fixture({match:false});
 assert.equal((await (await h(request('upload',form()))).json()).status,'wrong_channel');
 assert.equal(calls.some(u=>u.pathname.startsWith('/upload')),false);
});
test('accepts and records only verified private receipt',async()=>{
 const {h}=await fixture();
 assert.deepEqual(await (await h(request('upload',form()))).json(),{status:'uploaded_private',videoId});
});
test('existing and in-flight duplicates do not re-upload',async()=>{
 for(const claim of [videoId,'unknown']){
   const {h,calls}=await fixture({claim});
   assert.equal((await (await h(request('upload',form()))).json()).status,claim===videoId?'duplicate':'unknown');
   assert.equal(calls.some(u=>u.pathname.startsWith('/upload')),false);
 }
});
test('unverified receipt is not reported as success',async()=>{
 const {h}=await fixture({receipt:false});
 assert.equal((await (await h(request('upload',form()))).json()).status,'unknown');
});
test('invalid and valid OAuth callback states',async()=>{
 const {h}=await fixture();
 assert.match((await h(new Request('https://test.example?state=bad'))).headers.get('location'),/status=invalid$/);
 assert.match((await h(new Request('https://test.example?state='+'x'.repeat(43)+'&code=sample'))).headers.get('location'),/status=connected$/);
});
test('bounds bytes even when no content-length is provided',async()=>{
 const {h,calls}=await fixture();
 const r=new Request('https://test.example',{method:'POST',headers:{origin,authorization:auth},body:'a'.repeat(4097)});
 assert.equal((await h(r)).status,413);
 assert.equal(calls.some(u=>u.host==='www.googleapis.com'),false);
});
test('a browser multipart MIME boundary is preserved exactly',async()=>{
 const {h}=await fixture();
 const boundary='----WebKitFormBoundaryVdN2Ra10KZht';
 const f=(name,value)=>'--'+boundary+'\r\nContent-Disposition: form-data; name="'+name+'"\r\n\r\n'+value+'\r\n';
 const file='--'+boundary+'\r\nContent-Disposition: form-data; name="file"; filename="sample.mp4"\r\nContent-Type: video/mp4\r\n\r\n';
 const body=new Blob([f('title','Private example'),f('description','description'),f('madeForKids','no'),file,bytes,'\r\n--'+boundary+'--\r\n']);
 const r=new Request('https://test.example?action=upload',{method:'POST',
  headers:{origin,authorization:auth,'Content-Type':'multipart/form-data; boundary='+boundary},body});
 assert.deepEqual(await (await h(r)).json(),{status:'uploaded_private',videoId});
});
