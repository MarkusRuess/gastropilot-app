const businessId='6a5484d1-daf6-4263-897d-24cdf536aa29';
const frameOrigin='https://markusruess.github.io';
const source='pilot-eingang@dasfriedrich.at';
const json=(body,status,origin)=>Response.json(body,{status,headers:{
  'cache-control':'no-store','vary':'Origin',
  ...(origin===frameOrigin?{'access-control-allow-origin':origin,
    'access-control-allow-headers':'authorization, apikey, content-type, x-client-info',
    'access-control-allow-methods':'POST, OPTIONS'}:{})
}});
const validUid=x=>/^[1-9][0-9]{0,9}$/.test(String(x)) && Number(x)<=4294967295;

function uniqueHeader(raw,name){
  const unfolded=raw.replace(/\r?\n[\t ]+/g,' ');
  const lines=unfolded.split(/\r?\n/).filter(s=>s.slice(0,name.length+1).toLowerCase()===name+':');
  return lines.length===1 ? lines[0].slice(name.length+1).trim() : '';
}

function decodeHeader(header){
  return header.replace(/(\?=)\s+(?==\?)/g,'$1').replace(/=\?([^?\s]+)\?([bq])\?([^?]*)\?=/gi,(full,charset,kind,word)=>{
    try{
      const data=kind.toLowerCase()==='b'?Uint8Array.from(atob(word),c=>c.charCodeAt(0)):
        Uint8Array.from((word.replaceAll('_',' ').match(/=[0-9a-f]{2}|[^]/gi)??[]),c=>c.length===3&&/^=/.test(c)?parseInt(c.slice(1),16):c.charCodeAt(0));
      return new TextDecoder(charset).decode(data);
    }catch{return full;}
  }).replace(/[\x00-\x1f\x7f\u202a-\u202e\u2066-\u2069]/g,'').slice(0,200);
}

export function decodeSubject(raw){
  return decodeHeader(uniqueHeader(raw,'subject')) || '(Kein Betreff)';
}

const addr=/^[a-z0-9!#$%&'*+\-/=?^_`{|}~]+(?:\.[a-z0-9!#$%&'*+\-/=?^_`{|}~]+)*@[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)+$/i;
function mailboxHeader(raw,name){
  const value=uniqueHeader(raw,name);
  if(!value||value.length>1000||/[\x00-\x1f\x7f]/.test(value))return null;
  let address=value,label='';
  if(value.includes('<')||value.includes('>')){
    const parts=/^((?:"(?:[^"\\]|\\.)*"|[^"<>@,;:])*)<([^<>]+)>$/.exec(value);
    if(!parts)return null;
    address=parts[2].trim();
    label=decodeHeader(parts[1].trim().replace(/^"|"$/g,'').replace(/\\(["\\])/g,'$1')).trim();
  }
  if(address.length>254||address.split('@')[0].length>64||!addr.test(address))return null;
  return {address,name:label||null};
}

export function decodeAddressHeaders(raw){
  const sender=mailboxHeader(raw,'from');
  const reply=mailboxHeader(raw,'reply-to');
  return {sender,replyTo:reply && reply.address.toLowerCase()!==sender?.address.toLowerCase()?reply.address:null};
}

export function prepareRecentUids(lines,next){
  if(!validUid(next) || Number(next)===1)return [];
  const low=Math.max(1,Number(next)-70);
  const seen=new Set();
  for(const line of lines){
    if(!/^\* SEARCH(?:[ \t]+[0-9]+)*[ \t]*$/i.test(line))continue;
    for(const s of line.trim().split(/\s+/).slice(2))if(validUid(s)&&Number(s)>=low&&Number(s)<Number(next))seen.add(Number(s));
  }
  return [...seen].sort((a,b)=>b-a).slice(0,12);
}

export function ownerInboxHandler({projectUrl,apiKey,fetcher,readInbox}){
  return async req=>{
    const origin=req.headers.get('origin');
    if(origin && origin!==frameOrigin)return json({error:'not_allowed'},403,origin);
    if(req.method==='OPTIONS')return new Response(null,{status:204,headers:{
      'access-control-allow-origin':frameOrigin,'access-control-allow-headers':'authorization, apikey, content-type, x-client-info',
      'access-control-allow-methods':'POST, OPTIONS','vary':'Origin'
    }});
    if(req.method!=='POST')return json({error:'method'},405,origin);
    const auth=req.headers.get('authorization')??'';
    if(!/^Bearer [A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(auth))return json({error:'not_allowed'},401,origin);
    const headers={authorization:auth,apikey:apiKey};
    try{
      const actor=await fetcher(projectUrl+'/auth/v1/user',{headers});
      if(!actor.ok)return json({error:'not_allowed'},401,origin);
      const {id}=await actor.json();
      if(typeof id!=='string'||!/^[a-f0-9-]{36}$/i.test(id))return json({error:'not_allowed'},401,origin);
      const q=new URLSearchParams({select:'role',business_id:'eq.'+businessId,user_id:'eq.'+id,role:'eq.owner',limit:'1'});
      const member=await fetcher(projectUrl+'/rest/v1/business_members?'+q,{headers});
      if(!member.ok)return json({error:'not_allowed'},403,origin);
      const membership=await member.json();
      if(!Array.isArray(membership)||membership[0]?.role!=='owner')return json({error:'not_allowed'},403,origin);
      const {count,rows}=await readInbox();
      return json({source,count,rows},200,origin);
    }catch{return json({error:'inbox_unavailable'},503,origin);}
  };
}
