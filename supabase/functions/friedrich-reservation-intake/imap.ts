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
export async function collectBox({validity,checkpoint,plan,qualify,canRead}:{validity:number|null;checkpoint:number;plan:(h:string,b:string)=>Record<string,unknown>;qualify:(h:string)=>boolean;canRead:(h:string)=>boolean}){
  const host="ws29.inname.net", mailbox="pilot-eingang@dasfriedrich.at";
  const pw=Deno.env.get("FRIEDRICH_PILOT_IMAP_PASSWORD");
  if(!pw || !/^Aa9![a-f0-9]{32}$/.test(pw))throw Error("Configuration missing");
  let c:Deno.TlsConn|undefined,done=false,timer:number|undefined;
  const task=(async()=>{
    c=await Deno.connectTls({hostname:host,port:993});
    if(done){c.close();c=undefined;throw Error("Timeout");}
    const {line,cmd}=channel(c);
    if(!(await line()).startsWith("* OK"))throw Error("Bad greeting");
    await cmd("A1",'LOGIN "'+mailbox+'" "'+pw+'"');
    const f=await cmd("A2","EXAMINE INBOX");
    if(!/\[READ-ONLY\]/i.test(f.completion))throw Error("Read-only not confirmed");
    const id=Number(f.lines.map(x=>/\[UIDVALIDITY ([0-9]+)\]/i.exec(x)?.[1]).find(Boolean));
    const next=Number(f.lines.map(x=>/\[UIDNEXT ([0-9]+)\]/i.exec(x)?.[1]).find(Boolean));
    if(![id,next].every(n=>Number.isSafeInteger(n)&&n>=1&&n<=4294967295))throw Error("Invalid mailbox checkpoint");
    const items:Record<string,unknown>[]=[];
    if(validity===null||validity!==id)return {validity:id,checkpoint:next-1,items};
    if(checkpoint>=next-1)return {validity:id,checkpoint,items};
    const last=Math.min(next-1,checkpoint+200);
    const search=await cmd("A3","UID SEARCH UID "+(checkpoint+1)+":"+last);
    const lines=search.lines.filter(x=>/^\* SEARCH(?:[ \t]+[0-9]+)*[ \t]*$/i.test(x));
    if(!lines.length)throw Error("Search missing");
    const uids=[...new Set(lines.flatMap(v=>v.trim().split(/\s+/).slice(2).map(Number)))].filter(n=>Number.isSafeInteger(n)&&n>checkpoint&&n<=last).sort((a,b)=>a-b);
    const chosen=uids.slice(0,12);
    let at=uids.length>12?chosen.at(-1)!:last;
    for(const [i,uid] of chosen.entries()){
      const headers=await cmd("H"+i,"UID FETCH "+uid+" (BODY.PEEK[HEADER.FIELDS (SUBJECT CONTENT-TYPE CONTENT-TRANSFER-ENCODING)])");
      if(headers.literals.length!==1){at=uid-1;break;}
      const h=headers.literals[0];
      if(!qualify(h))continue;
      if(!canRead(h)){items.push({uid,outcome:"review"});continue;}
      const part=await cmd("T"+i,"UID FETCH "+uid+" (BODY.PEEK[TEXT]<0.8192>)");
      if(part.literals.length!==1){at=uid-1;break;}
      const b=part.literals[0];
      const result=b.length>=8000?{outcome:"review"}:plan(h,b);
      if(result.outcome!=="ignore")items.push({uid,...result});
    }
    return {validity:id,checkpoint:at,items};
  })();
  try{return await Promise.race([task,new Promise<never>((_,reject)=>{timer=setTimeout(()=>reject(Error("Timeout")),11000);})]);}
  finally{clearTimeout(timer);done=true;try{c?.close();}catch{}}
}
