import {createWooHandler} from './handler.mjs';
async function rpc(name: string,body: unknown){
  const key=Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if(!key)throw Error('Missing configuration');
  const res=await fetch(Deno.env.get('SUPABASE_URL')+'/rest/v1/rpc/'+name,{
    method:'POST',headers:{apikey:key,authorization:'Bearer '+key,'Content-Type':'application/json'},
    body:JSON.stringify(body)
  });
  if(!res.ok)throw Error('Ingest failed');
  return await res.json();
}
Deno.serve(createWooHandler({
  secret: Deno.env.get('FRIEDRICH_WOO_WEBHOOK_SECRET') ?? '',
  store: (state: unknown)=>rpc('friedrich_team_ingest_woo',{p_event:state}),
  storeContact: (state: unknown)=>rpc('friedrich_team_store_woo_contact',state),
  storeDisplay: (state: unknown)=>rpc('friedrich_team_store_woo_display',state)
}));
