import {mountTeamInvites} from './friedrich-team-owner.mjs?v=20261210-presence';
import {mountTeamIntake} from './friedrich-team-intake-owner.mjs';
export function mountFriedrichOwnerInbox({db,host,tile,aiTile,allowed}){
  const doc=host.ownerDocument;
  const make=(tag,value)=>Object.assign(doc.createElement(tag),value?{textContent:value}:{});
  // The cockpit host controls navigation. A generic section.card is hidden by the legacy mobile tab switcher.
  const section=make('section');section.className='friedrich-owner-mail-panel';section.hidden=true;
  const panel=make('details'), summary=make('summary','✉ Posteingang – Das Friedrich');
  const intro=make('p','Eigener Pilot-Eingang: pilot-eingang@dasfriedrich.at. Nur lesend, keine Weiterleitung vom Büro-Postfach.');
  const status=make('p');status.setAttribute('role','status');
  const list=make('ul');list.className='friedrich-mail-rows';const button=make('button','Posteingang aktualisieren');button.type='button';
  const teamHost=make('div');teamHost.className='friedrich-team-tools';
  panel.append(summary,intro,teamHost,button,status,list);section.append(panel);host.append(section);
  const teamAllowed=()=>allowed()&&panel.open&&!section.hidden;
  const invites=mountTeamInvites({db,host:teamHost,allowed:teamAllowed});
  const intake=mountTeamIntake({db,host:teamHost,allowed:teamAllowed});
  const syncTeam=()=>{invites.sync();intake.sync();};
  const date=new Intl.DateTimeFormat('de-AT',{dateStyle:'short',timeStyle:'short',timeZone:'Europe/Vienna'});
  let generation=0;
  function clear(){++generation;list.replaceChildren();status.textContent='';button.disabled=false;}
  function sync(){
    const canOpen=allowed();
    if(tile)tile.hidden=!canOpen;
    if(aiTile)aiTile.hidden=!canOpen;
    if(!canOpen){panel.open=false;section.hidden=true;clear();syncTeam();return;}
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
        const item=make('li');
        const title=make('strong',row.subject.slice(0,200));
        const address=typeof row.sender?.address==='string'?row.sender.address.slice(0,254):'';
        const label=typeof row.sender?.name==='string'?row.sender.name.slice(0,120):'';
        const sender=make('span','Von: '+(address?(label?label+' <'+address+'>':address):'Nicht verfügbar'));
        const timeLabel=make('span','Eingang: '+(Number.isFinite(t.getTime())?date.format(t):'Nicht verfügbar'));
        item.append(title,sender);
        if(typeof row.replyTo==='string'&&row.replyTo)item.append(make('span','Antwortadresse: '+row.replyTo.slice(0,254)));
        item.append(timeLabel);list.append(item);
      }
      status.textContent=list.childElementCount?list.childElementCount+(list.childElementCount===1?' aktuelle E-Mail':' aktuelle E-Mails'):
        answer.data.count===0?'Das separate Pilot-Postfach ist leer.':
          'Das Postfach ist erreichbar. Es gibt keine Betreffzeilen im letzten geprüften Bereich.';
    }catch{if(run===generation&&allowed()&&panel.open)status.textContent='Der Pilot-Posteingang ist aktuell nicht erreichbar. Das Büro-Postfach ist davon getrennt.';}
    finally{if(run===generation)button.disabled=false;}
  }
  panel.addEventListener('toggle',()=>{syncTeam();if(panel.open)void load();else clear();});
  button.addEventListener('click',()=>void load());
  doc.defaultView?.addEventListener('gp:friedrich-mail-area',({detail})=>{
    if(detail===true&&allowed()){section.hidden=false;panel.open=true;syncTeam();}
    else{panel.open=false;clear();}
  });
  sync();
  return {sync,load};
}
