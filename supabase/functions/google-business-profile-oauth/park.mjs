// Owner-only check for the precise Friedrichpark Google Business Profile.
export const PARK='locations/265936116531881661';
const reg=/^accounts\/\d{1,32}$/;
const dayInVienna=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Vienna',year:'numeric',month:'2-digit',day:'2-digit'});
const expected=(loc)=>{
  if(loc?.name!==PARK||typeof loc.title!=='string'||!['friedrichpark','friedrichparkoberwaltersdorf'].includes(loc.title.toLowerCase().replace(/\s/g,'')))return false;
  const a=loc.storefrontAddress;
  return a?.postalCode==='2522'&&a?.locality?.toLowerCase()==='oberwaltersdorf'&&
    (a.addressLines??[]).some(l=>typeof l==='string'&&/^werkstra(?:ß|ss)e\s+3(?:\s*[-–]\s*5)?$/i.test(l));
};
export async function parkStatus(get,now=new Date()){
  // Read only the fixed location, then find its account locally by exact resource ID.
  const info=await get('https://mybusinessbusinessinformation.googleapis.com/v1/'+PARK+'?readMask=name,title,storefrontAddress');
  if(!info.ok)return {status:info.status===404?'park_missing':'park_denied'};
  if(!expected(info.data))return {status:'park_mismatch'};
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
          const p=await get('https://mybusiness.googleapis.com/v4/'+parent+'?pageSize=10');
          if(p.ok){
            const posts=(Array.isArray(p.data?.localPosts)?p.data.localPosts:[]).slice(0,10)
              .filter(x=>typeof x.name==='string'&&x.name.startsWith(parent+'/')&&/^\d{1,32}$/.test(x.name.slice(parent.length+1)));
            const today=dayInVienna.format(now);
            return {status:'park_posts_ok',count:posts.length,today:posts.some(x=>
              typeof x.createTime==='string'&&!Number.isNaN(Date.parse(x.createTime))&&dayInVienna.format(new Date(x.createTime))===today)};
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
