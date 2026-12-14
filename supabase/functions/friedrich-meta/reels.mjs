import {PAGE,IG} from './core.mjs';
export const MAX=32*1024*1024;
const seq=x=>typeof x==='string'&&/^[0-9]{5,25}$/.test(x);
const uuid=x=>typeof x==='string'&&/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/.test(x);
const response=(status,extra={})=>({status,...extra});
const info=row=>row?.id?{job:row.id}:{}; // Never send provider IDs, tokens, or caption.
const active=['facebook','instagram'];
async function body(req){
 const stated=Number(req.headers.get('content-length'));
 if(!req.body||stated>MAX||req.headers.get('content-type')!=='application/octet-stream')throw Error('file');
 const reader=req.body.getReader(),chunks=[];let n=0;
 try{for(;;){const {done,value}=await reader.read();if(done)break;n+=value.length;if(n>MAX){void reader.cancel().catch(()=>{});throw Error('file');}chunks.push(value);}}
 finally{reader.releaseLock();}
 if(n<12)throw Error('file');
 const raw=new Uint8Array(n);let off=0;
 for(const chunk of chunks){raw.set(chunk,off);off+=chunk.length;}
 if(raw[4]!==102||raw[5]!==116||raw[6]!==121||raw[7]!==112)throw Error('file');
 return raw;
}
function uploadPath(channel,id,supplied){
 const key=channel==='instagram'?'ig-api-upload':'video-upload';
 if(typeof supplied!=='string'||supplied.length>180)throw Error('upload_uri');
 // Pick only the Meta upload host and this exact numeric object. A Graph response
 // may return its own upload API version, not the current Graph request version.
 const match=new RegExp('^https://rupload[.]facebook[.]com/'+key+'/(?:v[0-9]{1,2}[.][0-9]/)?'+id+'/?$');
 if(!match.test(supplied))throw Error('upload_uri');
 return supplied;
}
const numeric=(n,min,max)=>Number.isInteger(n)&&n>=min&&n<=max?n:null;
const metrics=(res,data)=>({
 p_http:numeric(res.status,100,599),
 p_code:numeric(data?.error?.code,0,9999999),
 p_subcode:numeric(data?.error?.error_subcode,0,9999999)
});
async function digest(raw){
 const bytes=new Uint8Array(await crypto.subtle.digest('SHA-256',raw));
 return btoa(String.fromCharCode(...bytes)).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'');
}
function doneLink(channel,value){
 try {const u=new URL(value);const hosts=channel==='facebook'?['www.facebook.com','facebook.com']:['www.instagram.com','instagram.com'];
 return u.protocol==='https:'&&hosts.includes(u.hostname)&&!u.port&&!u.username&&!u.password?u.href:null;
 }catch{return null;}
}
export async function reelAction({req,action,uid,version,pageToken,rpc,fetcher}){
 const uri=new URL(req.url),channel=uri.searchParams.get('channel'),id=uri.searchParams.get('job');
 if(!active.includes(channel))return response('invalid');
 const db=(step,args={})=>rpc('friedrich_direct_reel',{p_owner:uid,p_action:step,p_channel:channel,...args});
 let observed={};
 const http=async(url,init={},ms=12000)=>{
   observed={};
   const res=await fetcher(url,{...init,signal:AbortSignal.timeout(ms),redirect:'error'});
   const data=await res.json().catch(()=>null);
   observed=metrics(res,data);
   if(!res.ok||!data||data.error)throw Error('provider');
   return data;
 };
 const graph=(path,params,method='GET')=>{
   const args=new URLSearchParams(params),base='https://graph.facebook.com/'+version+'/'+path;
   return http(base+(method==='GET'?'?'+args:''),{method,headers:{Authorization:'Bearer '+pageToken},...(method==='POST'?{body:args}:{})});
 };
 const ig=channel==='instagram';
 if(action==='reel-stage'){
   let raw,caption;
   try{raw=await body(req);caption=decodeURIComponent(req.headers.get('x-reel-caption')??'').trim();
    if([...caption].length>2200||caption.includes('\0'))throw Error('caption');
   }catch{return response('file');}
   const claim=await db('claim_stage',{p_digest:await digest(raw),p_caption:caption});
   if(!claim?.claimed){
     if(claim?.phase==='staged')return response(claim.expired?'expired':'staged',info(claim));
     if(claim?.phase==='submitted')return response('submitted',info(claim));
     return response('held',info(claim));
   }
   let phase='session_start',media=null;
   const checkpoint=async()=>{
     const ok=await rpc('friedrich_direct_reel_stage_checkpoint',{
       p_owner:uid,p_channel:channel,p_id:claim.id,p_checkpoint:phase,...observed,
       ...(media?{p_media:media}:{})
     });
     if(ok!==true)throw Error('database');
   };
   try{
     await checkpoint();
     const start=ig?await graph(IG+'/media',{media_type:'REELS',upload_type:'resumable',caption,share_to_feed:'true'},'POST'):
       await graph(PAGE+'/video_reels',{upload_phase:'start'},'POST');
     phase='session_response';
     const candidate=ig?start.id:start.video_id;
     if(!seq(candidate))throw Error('media_id');
     media=candidate;
     await checkpoint();
     phase='upload_url';
     const url=uploadPath(channel,media,ig?start.uri:start.upload_url);
     phase='binary_upload';observed={};
     await checkpoint();
     const uploaded=await http(url,{method:'POST',headers:{Authorization:'OAuth '+pageToken,offset:'0',file_size:String(raw.length),'Content-Type':'application/octet-stream'},body:raw},40000);
     phase='upload_response';
     if(uploaded.success!==true)throw Error('upload');
     phase='stage_complete';
     await checkpoint();
     const saved=await db('stage_complete',{p_id:claim.id,p_media:media});
     return response(saved?.phase==='staged'?'staged':'held',info(claim));
   }catch{
     try{await checkpoint();}catch{}
     return response('held',{...info(claim),diagnostic:{checkpoint:phase,...observed}});
   }
 }
 if(!uuid(id))return response('invalid');
 const row=await db('read',{p_id:id});
 if(!row)return response('invalid');
 if(row.phase==='submitted'){
   try{
     const media=ig?row.external_id:row.media_id;
     if(!seq(media))return response('submitted',info(row));
     const data=await graph(media,{fields:ig?'id,permalink':'id,status,permalink_url'});
     const link= doneLink(channel,ig?data.permalink:data.permalink_url);
     const yes=data.id===media&&link&&(ig||data.status?.publishing_phase?.status==='complete');
     if(yes)return response('published',{...info(row),link});
   }catch{}
   return response('submitted',info(row));
 }
 if(row.phase!=='staged')return response('held',info(row));
 if(row.expired)return response('expired',info(row));
 if(!seq(row.media_id))return response('held',info(row));
 const readiness=await graph(row.media_id,{fields:ig?'id,status_code':'id,status'});
 const publishing=readiness.status?.publishing_phase?.status;
 const uploadStatus=readiness.status?.uploading_phase?.status;
 if(ig&&['ERROR','EXPIRED','PUBLISHED'].includes(readiness.status_code))return response(readiness.status_code==='EXPIRED'?'expired':'held',info(row));
 if(!ig&&([publishing,uploadStatus,readiness.status?.video_status].includes('error')||(publishing&&publishing!=='not_started')))return response('held',info(row));
 const ready=readiness.id===row.media_id&&(ig?readiness.status_code==='FINISHED':
    uploadStatus==='complete'&&publishing==='not_started');
 if(!ready)return response('processing',info(row));
 if(action==='reel-status')return response('ready',info(row));
 if(req.headers.get('x-reel-confirm')!==channel)return response('invalid');
 const lease=await db('claim_publish',{p_id:id});
 if(!lease?.claimed||lease.media_id!==row.media_id)return response('held',info(row));
 try{
   const result=ig?await graph(IG+'/media_publish',{creation_id:row.media_id},'POST'):
    await graph(PAGE+'/video_reels',{upload_phase:'finish',video_state:'PUBLISHED',video_id:row.media_id,description:row.caption},'POST');
   if(ig?!seq(result.id):result.success!==true)throw Error('publish');
   const saved=await db('publish_submit',{p_id:id,p_external:ig?result.id:null});
   return response(saved?.phase==='submitted'?'submitted':'held',info(row));
 }catch{return response('held',info(row));}
}
