import {decodeAddressHeaders,decodeSubject,ownerInboxHandler,prepareRecentUids} from "./core.mjs";

const host="ws29.inname.net", mailbox="pilot-eingang@dasfriedrich.at";
const encoder=new TextEncoder(), decoder=new TextDecoder();
function channel(c:Deno.TlsConn){
  let pending=new Uint8Array(0);
  async function fill(){
    const buf=new Uint8Array(2048),n=await c.read(buf);
    if(!n || pending.length>32768)throw Error("IMAP incomplete");
    const joined=new Uint8Array(pending.length+n);joined.set(pending);joined.set(buf.subarray(0,n),pending.length);pending=joined;
  }
  async function take(n:number){
    if(!Number.isSafeInteger(n)||n<0||n>16384)throw Error("Invalid literal");
    while(pending.length<n)await fill();
    const out=pending.subarray(0,n);pending=pending.subarray(n);return decoder.decode(out);
  }
  async function line(){
    for(;;){
      const i=pending.indexOf(10);
      if(i>=0){const out=await take(i+1);return out.replace(/\r?\n$/,"");}
      await fill();
    }
  }
  async function cmd(tag:string,arg:string){
    let out=encoder.encode(tag+" "+arg+"\r\n");
    while(out.length){const n=await c.write(out);if(n<1)throw Error("IMAP write");out=out.subarray(n);}
    const lines:string[]=[],literals:string[]=[];
    for(let i=0;i<100;i++){
      const s=await line();
      if(s.startsWith(tag+" ")){if(!s.startsWith(tag+" OK"))throw Error("IMAP failure");return {completion:s,lines,literals};}
      lines.push(s);
      const m=/\{([0-9]{1,6})\}$/.exec(s);if(m)literals.push(await take(Number(m[1])));
    }
    throw Error("IMAP line limit");
  }
  return {line,cmd};
}
async function readInbox(){
  const pw=Deno.env.get("FRIEDRICH_PILOT_IMAP_PASSWORD");
  if(!pw || !/^Aa9![a-f0-9]{32}$/.test(pw))throw Error("Configuration missing");
  let c:Deno.TlsConn|undefined, done=false, timer:number|undefined;
  const work=(async()=>{
    c=await Deno.connectTls({hostname:host,port:993});
    if(done){c.close();c=undefined;throw Error("Timeout");}
    const {line,cmd}=channel(c);
    if(!(await line()).startsWith("* OK"))throw Error("Bad greeting");
    await cmd("A1",'LOGIN "'+mailbox+'" "'+pw+'"');
    const folder=await cmd("A2","EXAMINE INBOX");
    if(!/\[READ-ONLY\]/i.test(folder.completion))throw Error("Read-only not confirmed");
    const count=Number(folder.lines.map(x=>/^\* ([0-9]+) EXISTS$/i.exec(x)?.[1]).find(Boolean));
    const next=Number(folder.lines.map(x=>/\[UIDNEXT ([0-9]+)\]/i.exec(x)?.[1]).find(Boolean));
    if(!Number.isSafeInteger(count)||count<0)throw Error("Message count not confirmed");
    if(!count)return {count,rows:[]};
    if(!Number.isSafeInteger(next)||next<2||next>4294967295)throw Error("UID range not confirmed");
    const search=await cmd("A3","UID SEARCH UID "+Math.max(1,next-70)+":"+(next-1));
    const uids=prepareRecentUids(search.lines,next);
    const rows=[];
    for(const [i,uid] of uids.entries()){
      const msg=await cmd("R"+i,"UID FETCH "+uid+" (UID INTERNALDATE BODY.PEEK[HEADER.FIELDS (FROM REPLY-TO SUBJECT)])");
      const date=msg.lines.map(x=>/\bINTERNALDATE "([^"]+)"./i.exec(x+" ")?.[1]).find(Boolean);
      const time=Date.parse(date??"");
      if(msg.literals.length!==1)continue;
      rows.push({uid,receivedAt:Number.isFinite(time)?new Date(time).toISOString():null,subject:decodeSubject(msg.literals[0]),...decodeAddressHeaders(msg.literals[0])});
    }
    return {count,rows};
  })();
  try{return await Promise.race([work,new Promise<never>((_,reject)=>{timer=setTimeout(()=>reject(Error("Timeout")),11000);})]);}
  finally{clearTimeout(timer);done=true;try{c?.close();}catch{}}
}
const projectUrl=Deno.env.get("SUPABASE_URL")??"";
const apiKey=Deno.env.get("SUPABASE_ANON_KEY")??"";
Deno.serve(ownerInboxHandler({projectUrl,apiKey,fetcher:(...args:Parameters<typeof fetch>)=>fetch(...args),readInbox}));
