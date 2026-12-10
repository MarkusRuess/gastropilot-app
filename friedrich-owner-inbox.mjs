import {mountTeamInvites} from './friedrich-team-owner.mjs';
import {mountTeamIntake} from './friedrich-team-intake-owner.mjs';
export function mountFriedrichOwnerInbox({db,host,tile,allowed}){
  const doc=host.ownerDocument;
  const make=(tag,value)=>Object.assign(doc.createElement(tag),value?{textContent:value}:{});
  const section=make('section');section.className='card';section.hidden=true;
  const panel=make('details'), summary=make('summary','✉ Posteingang – Das Friedrich');
  const intro=make('p','Eigener Pilot-Eingang: pilot-eingang@dasfriedrich.at. Nur lesend, keine Weiterleitung vom Büro-Postfach.');
  const status=make('p');status.setAttribute('role','status');
  const list=make('ul');const button=make('button','Posteingang aktualisieren');button.type='button';
  panel.append(summary,intro,button,status,list);section.append(panel);host.append(section);
  const teamHost=make('div');teamHost.className='friedrich-team-tools';panel.append(teamHost);
  const teamAllowed=()=>allowed()&&panel.open&&!section.hidden;
  const invites=mountTeamInvites({db,host:teamHost,allowed:teamAllowed});
  const intake=mountTeamIntake({db,host:teamHost,allowed:teamAllowed});
  const syncTeam=()=>{invites.sync();intake.sync();};
  const date=new Intl.DateTimeFormat('de-AT',{dateStyle:'short',timeStyle:'short',timeZone:'Europe/Vienna'});
  let generation=0;
  function clear(){++generation;list.replaceChildren();status.textContent='';button.disabled=false;}
  function sync(){
    if(tile)tile.hidden=!allowed();
    if(!allowed()){panel.open=false;section.hidden=true;clear();syncTeam();return;}
    section.hidden=false;syncTeam();
  }
  async function load(){
    if(!allowed()||!panel.open||section.hidden||button.disabled)return;
    const run=++generation;button.disabled=true;list.replaceChildren();status.textContent='Wird geladen …';
    try{
      const answer=await db.functions.invoke('friedrich-owner-inbox',{body:{}});
      if(run!==generation||!allowed()||!panel.open)return;
      if(answer.error||answer.data?.source!=='pilot-eingang@dasfriedrich.at'||
         !Array.isArray(answer.data.rows)||!Number.isSafeInteger(answer.data.count))throw Error('not available');
      for(const row of answer.data.rows.slice(0,12)){
        if(typeof row.subject!=='string') continue;
        const t=new Date(row.receivedAt??'');
        list.append(make('li',(Number.isFinite(t.getTime())?date.format(t)+' · ':'')+row.subject.slice(0,200)));
      }
      status.textContent=list.childElementCount?list.childElementCount+' aktuelle Betreffzeilen angezeigt.':
        answer.data.count===0?'Das separate Pilot-Postfach ist leer.':
          'Das Postfach ist erreichbar. Es gibt keine Betreffzeilen im letzten geprüften Bereich.';
    }catch{if(run===generation&&allowed()&&panel.open)status.textContent='Der Pilot-Posteingang ist aktuell nicht erreichbar. Das Büro-Postfach ist davon getrennt.';}
    finally{if(run===generation)button.disabled=false;}
  }
  panel.addEventListener('toggle',()=>{syncTeam();if(panel.open)void load();else clear();});
  button.addEventListener('click',()=>void load());
  doc.defaultView?.addEventListener('gp:friedrich-mail-area',({detail})=>{
    if(detail===true&&allowed()){panel.open=true;void load();}
    else{panel.open=false;clear();}
  });
  sync();
  return {sync,load};
}
