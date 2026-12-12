// Owner-only check for the precise Friedrichpark Google Business Profile.
export const PARK='locations/265936116531881661';
const reg=/^accounts\/\d{1,32}$/;
const dayInVienna=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Vienna',year:'numeric',month:'2-digit',day:'2-digit'});
export const parkIdentity=(loc)=>{
  if(loc?.name!==PARK||typeof loc.title!=='string'||!['friedrichpark','friedrichparkoberwaltersdorf'].includes(loc.title.toLowerCase().replace(/\s/g,'')))return false;
  const a=loc.storefrontAddress;
  return a?.postalCode==='2522'&&a?.locality?.toLowerCase()==='oberwaltersdorf'&&
    (a.addressLines??[]).some(l=>typeof l==='string'&&/^werkstra(?:ß|ss)e\s+3(?:\s*[-–]\s*5)?$/i.test(l));
};
export async function parkRead(get,now=new Date(),strict=false){
  // Read only the fixed location, then find its account locally by exact resource ID.
  const info=await get('https://mybusinessbusinessinformation.googleapis.com/v1/'+PARK+'?readMask=name,title,storefrontAddress');
  if(!info.ok)return {status:info.status===404?'park_missing':'park_denied'};
  if(!parkIdentity(info.data))return {status:'park_mismatch'};
  let token;let calls=0;
  for(let ap=0;ap<3;ap++){
    const u=new URL('https://mybusinessaccountmanagement.googleapis.com/v1/accounts');
    u.searchParams.set('pageSize','20');if(token)u.searchParams.set('pageToken',token);
    const a=await get(u);
    if(!a.ok)return {status:'park_denied'};
    for(const entry of a.data?.accounts??[]){
      if(!reg.test(entry?.name??''))continue;
      let page;
      for(let lp=0;lp<3&&calls<20;lp++){
        const l=new URL('https://mybusinessbusinessinformation.googleapis.com/v1/'+entry.name+'/locations');
        l.searchParams.set('readMask','name');l.searchParams.set('pageSize','100');
        if(page)l.searchParams.set('pageToken',page);
        calls++;
        const found=await get(l);
        if(!found.ok)break;
        if((found.data?.locations??[]).some(x=>x?.name===PARK)){
          const parent=entry.name+'/'+PARK+'/localPosts';
          const postUrl='https://mybusiness.googleapis.com/v4/'+parent;
          const p=await get(postUrl+'?pageSize='+(strict?'100':'10'));
          if(p.ok){
            const posts=(Array.isArray(p.data?.localPosts)?p.data.localPosts:[]).slice(0,strict?100:10)
              .filter(x=>validName(x?.name,parent));
            const today=dayInVienna.format(now);
            if(strict&&(p.data?.nextPageToken||posts.length!==(p.data?.localPosts?.length??0)||posts.some(p=>!validTime(postDayTime(p)))))return {status:'park_duplicate_check_unavailable'};
            return {status:'park_posts_ok',count:posts.length,postUrl,parent,posts,same:posts.some(p=>p.summary===PARK_DRAFT.summary),today:posts.some(x=>
              validTime(postDayTime(x))&&dayInVienna.format(new Date(postDayTime(x)))===today)};
          }
          break;
        }
        page=found.data?.nextPageToken;if(!page)break;
      }
    }
    token=a.data?.nextPageToken;if(!token||calls>=20)break;
  }
  return {status:'park_posts_denied'};
}

const validName=(n,parent)=>typeof n==='string'&&n.startsWith(parent+'/')&&/^\d{1,32}$/.test(n.slice(parent.length+1));
const validTime=v=>typeof v==='string'&&Number.isFinite(Date.parse(v));
const postDayTime=p=>p.scheduledTime||p.createTime;
export const PARK_DRAFT=Object.freeze({
  languageCode:'de',
  summary:"Umzug geplant und kurzfristig zu wenig Platz? Im Friedrichpark in Oberwaltersdorf kannst du Möbel, Kartons und Werkzeug zwischenlagern. Es gibt Lagercontainer mit 20 oder 40 Fuß. Frag direkt nach der passenden Größe oder vereinbare eine Besichtigung.",
  topicType:'STANDARD',
  callToAction:Object.freeze({actionType:'LEARN_MORE',url:'https://friedrichpark.at/#kontakt'})
});
export async function parkStatus(get,now=new Date()){
  const x=await parkRead(get,now);
  return x.status==='park_posts_ok'?{status:x.status,count:x.count,today:x.today}:x;
}
export async function submitParkDraft({get,write,claim,finish,confirmation,expectedConfirmation,now=new Date()}){
  if(typeof confirmation!=='string'||confirmation!==expectedConfirmation)return {status:'invalid_post'};
  const x=await parkRead(get,now,true);
  if(x.status!=='park_posts_ok')return x;
  if(x.today||x.same)return {status:'park_duplicate_post'};
  if(!await claim())return {status:'park_duplicate_post'};
  let state='uncertain';
  try{
    const p=await write(x.postUrl,PARK_DRAFT);
    if(!p.ok){
      // A failure is never retried automatically: timeouts and rate limits may hide a successful write.
      if(p.status>=400&&p.status<500&&p.status!==429)state='denied';
      return {status:state==='denied'?'park_write_denied':'park_write_uncertain'};
    }
    if(!validName(p.data?.name,x.parent)||p.data.summary!==PARK_DRAFT.summary)return {status:'park_write_uncertain'};
    state='accepted';
    return {status:'park_post_accepted',state:['LIVE','PROCESSING','REJECTED'].includes(p.data.state)?p.data.state:'UNKNOWN'};
  }catch{return {status:'park_write_uncertain'};}
  finally{try{await finish(state);}catch{/* keep original claim; no blind retry */}}
}
