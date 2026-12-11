import {createClient} from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm';
import {mountFriedrichTeamPilot} from '../friedrich-team-pilot.mjs?v=20261211-sales-compact';

// Same origin, project and default auth storage key as the Pilot dashboard.
// No tokens in the URL or in messages to the opener.
const db=createClient('https://sjnwfwcpgwsavygewwzb.supabase.co','sb_publishable__tucXG-IQGUhibMqMSUzCw_5RnH_sbQ',{auth:{detectSessionInUrl:false}});
const FRIEDRICH='6a5484d1-daf6-4263-897d-24cdf536aa29';
const div=document.getElementById('pilotTeamBoard'), status=document.getElementById('pilotTeamAuth');
let owner=false,generation=0,identity=null;
const view=mountFriedrichTeamPilot({db,host:div,allowed:()=>owner,calendarFirst:true});
function lock(message){
  owner=false;identity=null;div.hidden=true;view.sync();status.textContent=message;
}
async function check(){
  const n=++generation;
  lock('Pilot-Anmeldung wird geprüft …');
  try{
    const {data,error}=await db.auth.getSession();
    if(n!==generation)return;
    if(error)throw error;
    const id=data?.session?.user?.id;
    if(!id){lock('Bitte melde dich zuerst im Friedrich-Pilot an. Ein Team-Passwort ist hier nicht nötig.');return;}
    const member=await db.from('business_members').select('role').eq('business_id',FRIEDRICH)
      .eq('user_id',id).eq('role','owner').limit(1).maybeSingle();
    if(n!==generation)return;
    if(member.error)throw member.error;
    if(member.data?.role!=='owner'){lock('Dieses Pilot-Konto hat keinen Verwaltungszugriff auf Das Friedrich.');return;}
    identity=id;owner=true;div.hidden=false;
    status.textContent='Mit deiner Pilot-Anmeldung geöffnet.';
    document.defaultView?.dispatchEvent(new CustomEvent('gp:friedrich-ai-area',{detail:true}));
  }catch{if(n===generation)lock('Die Pilot-Anmeldung konnte nicht geprüft werden. Bitte lade die Seite neu.');}
}
db.auth.onAuthStateChange((event,session)=>{
  if(event==='SIGNED_OUT'){
    ++generation;lock('Du bist vom Pilot abgemeldet. Bitte melde dich dort wieder an.');
  }else if(identity && session?.user?.id && session.user.id!==identity){
    ++generation;lock('Pilot-Konto gewechselt.');setTimeout(()=>void check(),0);
  }
});
void check();
