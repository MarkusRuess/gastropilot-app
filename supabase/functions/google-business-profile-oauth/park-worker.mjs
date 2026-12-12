import {PARK,PARK_DRAFT,parkRead,parkIdentity} from './park.mjs';
import {fingerprint} from './posts.mjs';
const descriptionUrl='https://mybusinessbusinessinformation.googleapis.com/v1/'+PARK;
const safeSummary=(s,max)=>typeof s==='string'&&s===s.trim()&&s.normalize('NFC')===s&&[...s].length>0&&[...s].length<=max&&!/[\x00-\x09\x0b-\x1f\x7f]/.test(s);
const photos=new Set([
  "https://friedrichpark.at/wp-content/uploads/self_storage_3.jpg",
  "https://friedrichpark.at/wp-content/uploads/self_storage_4.jpg",
  "https://friedrichpark.at/wp-content/uploads/friedrichpark_indoor_9.jpg",
  "https://friedrichpark.at/wp-content/uploads/friedrichpark_freiflaeche32.jpg",
  "https://friedrichpark.at/wp-content/uploads/Friedrichpark-2-1-scaled.jpg"
]);
const allowedPostId=s=>typeof s==='string'&&/^\d{1,32}$/.test(s);
const outputPost=(raw,parent)=>{
 if(typeof raw?.name!=='string'||!raw.name.startsWith(parent+'/')||!allowedPostId(raw.name.slice(parent.length+1)))return null;
 return {id:raw.name.slice(parent.length+1),summary:typeof raw.summary==='string'?raw.summary.slice(0,1600):'',
  state:['LIVE','PROCESSING','REJECTED'].includes(raw.state)?raw.state:'UNKNOWN',
  created:typeof raw.createTime==='string'?raw.createTime.slice(0,35):''};
};
const code=(r,fallback)=>!r.ok?(r.status===401?'reauthorize':r.status===403?'park_write_denied':r.status===429?'limit':fallback):fallback;
async function executeClaimed({claim,finish,hash,write,confirm}){
 if(!await claim(hash))return {status:'park_duplicate_post'};
 let state='uncertain';
 try{
  const r=await write();
  if(!r.ok){
    if(r.status>=400&&r.status<500&&r.status!==429)state='denied';
    return {status:state==='denied'?code(r,'park_write_denied'):'park_write_uncertain'};
  }
  const done=confirm(r.data);if(!done)return {status:'park_write_uncertain'};
  state='accepted';return done;
 }catch{return {status:'park_write_uncertain'};}
 finally{try{await finish(hash,state);}catch{/* never retry uncertain writes */}}
}
export async function runParkJob(job,{get,write,claim,claimDay,finish,allowWrite,now=new Date()}){
 const action=job.action,input=job.payload??{};
 if(!['posts','profile','publish','edit_preview','edit','profile_preview','profile_edit'].includes(action))return {status:'invalid'};
 if(['edit','publish','profile_edit'].includes(action)&&!allowWrite)return {status:'write_disabled'};
 if(['profile','profile_preview','profile_edit'].includes(action)){
   const r=await get(descriptionUrl+'?readMask=name,title,storefrontAddress,websiteUri,profile');
   if(!r.ok)return {status:code(r,'park_denied')};
   if(!parkIdentity(r.data))return {status:'park_mismatch'};
   const current=typeof r.data.profile?.description==='string'?r.data.profile.description:'';
   if(action==='profile'){
      return {status:'park_profile_ok',title:r.data.title,description:current.slice(0,1000),website:typeof r.data.websiteUri==='string'?r.data.websiteUri.slice(0,350):''};
   }
   if(!safeSummary(input.summary,750))return {status:'invalid_post'};
   if(current===input.summary)return {status:'post_unchanged'};
   const revision=await fingerprint(['park-profile-description',PARK,current]);
   const confirmation=await fingerprint([revision,input.summary]);
   if(action==='profile_preview')return {status:'park_edit_preview',current,proposed:input.summary,confirmation};
   if(input.confirmation!==confirmation)return {status:'stale_post'};
   return executeClaimed({claim,finish,hash:revision,
     write:()=>write(descriptionUrl+'?updateMask=profile.description','PATCH',{name:PARK,profile:{description:input.summary}}),
     confirm:p=>p?.name===PARK&&p.profile?.description===input.summary?{status:'park_profile_accepted'}:null});
 }
 const x=await parkRead(get,now,action==='publish');
 if(x.status!=='park_posts_ok')return x;
 if(action==='posts')return {status:x.status,today:x.today,posts:x.posts.map(p=>outputPost(p,x.parent)).filter(Boolean)};
 if(action==='publish'){
   if(!safeSummary(input.summary,1500))return {status:'invalid_post'};
   if(x.today||x.posts.some(p=>p.summary===input.summary))return {status:'park_duplicate_post'};
   if(input.photoUrl!=null&&!photos.has(input.photoUrl))return {status:'invalid_post'};
   const draft={...PARK_DRAFT,summary:input.summary};
   if(input.greeting===true)delete draft.callToAction;
   if(input.photoUrl)draft.media=[{sourceUrl:input.photoUrl}];
   if(!await claimDay())return {status:'park_duplicate_post'};
   const hash=await fingerprint(input.summary===PARK_DRAFT.summary&&!input.photoUrl&&input.greeting!==true
     ?['friedrichpark-single-approved-draft',PARK,PARK_DRAFT]
     :['park-publish',PARK,draft]);
   return executeClaimed({claim,finish,hash,write:()=>write(x.postUrl,'POST',draft),
     confirm:p=>{const out=outputPost(p,x.parent);return out&&out.summary===draft.summary?{status:'park_post_accepted',post:out}:null;}});
 }
 if(!allowedPostId(input.id)||!safeSummary(input.summary,1500))return {status:'invalid_post'};
 const endpoint=x.postUrl+'/'+input.id;
 const read=await get(endpoint);
 if(!read.ok)return {status:code(read,'post_not_editable')};
 const post=outputPost(read.data,x.parent);
 if(!post||post.id!==input.id||post.state!=='LIVE')return {status:'post_not_editable'};
 if(post.summary===input.summary)return {status:'post_unchanged'};
 const revision=await fingerprint(['park-post-summary',PARK,post.id,post.summary,read.data.updateTime??'']);
 const confirmation=await fingerprint([revision,input.summary]);
 if(action==='edit_preview')return {status:'park_edit_preview',current:post.summary,proposed:input.summary,confirmation};
 if(input.confirmation!==confirmation)return {status:'stale_post'};
 return executeClaimed({claim,finish,hash:revision,
   write:()=>write(endpoint+'?updateMask=summary','PATCH',{summary:input.summary}),
   confirm:p=>{const out=outputPost(p,x.parent);return out&&out.id===input.id&&out.summary===input.summary?{status:'park_edit_accepted',post:out}:null;}});
}
