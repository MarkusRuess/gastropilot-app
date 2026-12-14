const MAX=8*1024*1024;
const PATH=/^\/wp-content\/uploads\/\d{4}\/\d{2}\/[A-Za-z0-9._-]+\.jpe?g$/i;
export function approvedPhoto(value){
 if(typeof value!=='string'||value.length>350)throw Error('image');
 const u=new URL(value);
 if(u.origin!=='https://judithwalli.at'||!PATH.test(u.pathname)||u.search||u.hash||u.username||u.password)throw Error('image');
 return u.href;
}
export async function fetchPhoto(input,fetcher=fetch){
 const url=approvedPhoto(input);
 const res=await fetcher(url,{redirect:'error',signal:AbortSignal.timeout(6000),headers:{Accept:'image/jpeg'}});
 if(!res.ok||res.headers.get('content-type')?.split(';')[0].trim().toLowerCase()!=='image/jpeg'||!res.body)throw Error('image');
 if(Number(res.headers.get('content-length'))>MAX){await res.body.cancel();throw Error('image');}
 const reader=res.body.getReader(), chunks=[];
 let n=0;
 try{
  for(;;){
   const {value,done}=await reader.read();
   if(done)break;
   n+=value.length;
   if(n>MAX){void reader.cancel().catch(()=>{});throw Error('image');}
   chunks.push(value);
  }
 }finally{reader.releaseLock();}
 const bytes=new Uint8Array(n);let off=0;
 for(const chunk of chunks){bytes.set(chunk,off);off+=chunk.length;}
 if(n<8||bytes[0]!==255||bytes[1]!==216||bytes[2]!==255||bytes[n-2]!==255||bytes[n-1]!==217)throw Error('image');
 const sha256=[...new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))].map(x=>x.toString(16).padStart(2,'0')).join('');
 return {bytes,sha256};
}
