import {collectBox} from "./imap.ts";
import {planReservationMail,isReservation,canReadBody} from "./parse.mjs";
const project=Deno.env.get("SUPABASE_URL")??"";
const service=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")??"";
const reply=(body:unknown,status=200)=>Response.json(body,{status,headers:{"cache-control":"no-store"}});
async function rpc(name:string,args:Record<string,unknown>){
  const r=await fetch(project+"/rest/v1/rpc/"+name,{method:"POST",
    headers:{authorization:"Bearer "+service,apikey:service,"content-type":"application/json"},
    body:JSON.stringify(args),signal:AbortSignal.timeout(2500)});
  if(!r.ok)throw Error("backend failed");
  return r.json();
}
Deno.serve(async req=>{
  if(req.method!=="POST")return reply({error:"method"},405);
  const token=req.headers.get("x-friedrich-mail-run")??"";
  if(!/^[a-f0-9]{64}$/.test(token)||!service)return reply({error:"unauthorized"},401);
  try{
    const claim=await rpc("friedrich_reservation_mail_claim",{p_token:token});
    if(!claim)return reply({error:"unauthorized"},401);
    const batch=await collectBox({validity:claim.validity,checkpoint:claim.checkpoint,plan:planReservationMail,qualify:isReservation,canRead:canReadBody});
    const result=await rpc("friedrich_reservation_mail_commit",{p_token:token,p_validity:batch.validity,p_checkpoint:batch.checkpoint,p_items:batch.items});
    // Only operational counts, never subject, guest data or message contents.
    return reply(result);
  }catch{return reply({error:"inbox_unavailable"},503);}
});
