import {createWooHandler} from './handler.mjs';
Deno.serve(createWooHandler({
  secret: Deno.env.get('FRIEDRICH_WOO_WEBHOOK_SECRET') ?? '',
  async store(state) {
    const key=Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
    if(!key)throw Error('Missing configuration');
    const res=await fetch(Deno.env.get('SUPABASE_URL')+'/rest/v1/rpc/friedrich_team_ingest_woo',{
      method:'POST',headers:{apikey:key,authorization:'Bearer '+key,'Content-Type':'application/json'},
      body:JSON.stringify({p_event:state})
    });
    if(!res.ok)throw Error('Ingest failed');
    return await res.json();
  }
}));
