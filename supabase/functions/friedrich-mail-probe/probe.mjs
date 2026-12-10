const maxBytes=64*1024;
const response=(status,outcome)=>new Response(JSON.stringify({outcome}),{status,headers:{
  'Content-Type':'application/json','Cache-Control':'no-store'
}});
async function readBounded(request){
  if(!request.body)throw Error('missing body');
  const reader=request.body.getReader(), decoder=new TextDecoder('utf-8',{fatal:true});
  let bytes=0,text='';
  try {
    for(;;){
      const {value,done}=await reader.read();
      if(done)break;
      bytes+=value.byteLength;
      if(bytes>maxBytes)throw Error('body exceeded');
      text+=decoder.decode(value,{stream:true});
    }
    return text+decoder.decode();
  } catch(error) {
    await reader.cancel().catch(()=>{});
    throw error;
  } finally {reader.releaseLock();}
}

/**
 * Setup probe, not a production inbox. Never fetches, stores or forwards an email.
 * A dedicated provider receiving stream is mandatory; the Judith stream must
 * never receive a Friedrich event.
 */
export function createFriedrichProbe({target,probeSubject,verify}) {
  const recipient=typeof target==='string'?target.trim().toLowerCase():'';
  const expected=typeof probeSubject==='string'?probeSubject.trim():'';
  const configured=recipient.startsWith('friedrich-') &&
    recipient.endsWith('.resend.app') &&
    /^friedrich-[a-z0-9-]+@[a-z0-9-]+\.resend\.app$/.test(recipient) &&
    /^Friedrich-Test-[A-Za-z0-9]{12,64}$/.test(expected) && typeof verify==='function';
  return async request=>{
    if(request.method!=='POST')return response(405,'method_not_allowed');
    if(!configured)return response(503,'not_configured');
    const headers={
      'svix-id':request.headers.get('svix-id'),
      'svix-timestamp':request.headers.get('svix-timestamp'),
      'svix-signature':request.headers.get('svix-signature')
    };
    if(Object.values(headers).some(x=>!x))return response(401,'not_signed');
    let body;
    try{body=await readBounded(request);}catch{return response(413,'invalid_body');}
    let event;
    try{event=await verify(body,headers);}catch{return response(401,'invalid_signature');}
    if(event?.type!=='email.received'||!Array.isArray(event?.data?.to)||event.data.to.length!==1||
       typeof event.data.to[0]!=='string'||event.data.to[0].trim().toLowerCase()!==recipient){
      return response(200,'ignored');
    }
    if(event.data.subject!==expected)return response(200,'ignored');
    if(typeof event.data.email_id!=='string'||!event.data.email_id)return response(200,'ignored');
    return response(200,'probe_received');
  };
}
