const keys=['rolls','baguettes','toast','bauerntoast','sacher','kaese','prosciutto'];
const units=new Set(['Stück','Paar','Portionen']);
const quantity=v=>Number.isSafeInteger(v)&&v>=0;
const dateFormat=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Vienna',dateStyle:'short'});
const prepDateFormat=new Intl.DateTimeFormat('de-AT',{timeZone:'UTC',weekday:'long',day:'numeric',month:'long'});
export const prepDateLabel=day=>prepDateFormat.format(new Date(day+'T12:00:00Z'));
export function tomorrowVienna(now=new Date()){
  const today=new Date(dateFormat.format(now)+'T12:00:00Z');
  today.setUTCDate(today.getUTCDate()+1);
  return today.toISOString().slice(0,10);
}
export function normalizePrep(data,day,{owner=false}={}){
  if(data?.day!==day||!Array.isArray(data?.items)||data.items.length!==keys.length)return null;
  const items=keys.map(key=>{
    const row=data.items.find(item=>item?.key===key);
    if(!row||typeof row.label!=='string'||!row.label.trim()||row.label.length>120||!units.has(row.unit))return null;
    const result={key,label:row.label,unit:row.unit,quantity:quantity(row.quantity)?row.quantity:null};
    if(owner){result.adjusted=row.adjusted===true;result.auto=quantity(row.auto_quantity)?row.auto_quantity:null;}
    return result;
  });
  return items.every(Boolean)?items:null;
}
import {mountMenuPanel} from './cockpit.mjs?v=20261211-prep-date';
export function mountTeamPrep(host,{owner=false}={}){
  const doc=host.ownerDocument;
  const make=(tag,label='')=>Object.assign(doc.createElement(tag),{textContent:label});
  const box=make('section');box.className='friedrich-prep';
  const body=make('div'), content=make('div'), status=make('p');
  status.setAttribute('role','status');
  body.append(content,status);
  box.append(body);
  const menu=mountMenuPanel(host,{id:'friedrich-prep-details',title:'Für morgen vorbereiten',subtitle:'',panel:box,onOpen:()=>void load()});
  menu.setVisible(false);
  let context=null, day=null, nonce=0, items=null, editing=false, loading=false, availableAt=0;
  const valid=(n,c)=>nonce===n&&context===c&&c.active()&&day===tomorrowVienna();
  function render(){
    content.replaceChildren();
    if(!items)return;
    const list=make('ul');
    for(const row of items)list.append(make('li',row.label+': '+(row.quantity===null?'Keine Richtmenge':row.quantity+' '+row.unit)));
    content.append(list,make('p','In Etappen vorbereiten. Fixe Abholungen stehen im Kalender.'));
    if(!owner)return;
    const edit=make('button','Richtmengen anpassen');edit.type='button';
    content.append(edit);
    edit.onclick=()=>{
      if(editing||!context?.active()||day!==tomorrowVienna())return;
      editing=true;++nonce;loading=false;
      const form=make('form'), fields=[];
      form.append(make('p','Leere Felder verwenden den automatischen Vorschlag.'));
      for(const row of items){
        const label=make('label',row.label+' ('+row.unit+')'), input=make('input');
        input.type='number';input.min='0';input.max='1000';input.step='1';
        if(row.auto!==null)input.placeholder='Automatisch: '+row.auto;
        if(row.adjusted&&row.quantity!==null)input.value=String(row.quantity);
        label.append(input);form.append(label);fields.push([row.key,input]);
      }
      const save=make('button','Richtmengen speichern'), cancel=make('button','Abbrechen');
      save.type='submit';cancel.type='button';form.append(save,cancel);
      edit.replaceWith(form);status.textContent='';
      cancel.onclick=()=>{editing=false;render();};
      form.onsubmit=async ev=>{
        ev.preventDefault();
        if(loading||!context?.active()||day!==tomorrowVienna()||!form.reportValidity())return;
        const values={};
        for(const [key,input] of fields)if(input.value!=='')values[key]=input.valueAsNumber;
        const c=context,n=++nonce;loading=true;
        for(const el of [save,cancel,...fields.map(([,input])=>input)])el.disabled=true;
        status.textContent='Wird gespeichert …';
        try{
          const next=normalizePrep(await c.save(day,values),day,{owner});
          if(!valid(n,c))return;
          if(!next)throw Error();
          items=next;editing=false;availableAt=Date.now()+60000;render();status.textContent='Richtmengen gespeichert.';
        }catch{if(valid(n,c))status.textContent='Nicht gespeichert. Bitte erneut versuchen.';}
        finally{if(valid(n,c)){loading=false;for(const el of [save,cancel,...fields.map(([,input])=>input)])el.disabled=false;}}
      };
    };
  }
  async function load(){
    if(!menu.open||!context?.active()||editing||loading||Date.now()<availableAt)return;
    const c=context,n=++nonce;loading=true;
    if(!items)status.textContent='Richtmengen werden geladen …';
    try{
      const data=await c.read();
      if(!valid(n,c))return;
      items=normalizePrep(data,day,{owner});render();
      status.textContent=items?'':'Richtmengen sind gerade nicht verfügbar.';
    }catch{if(valid(n,c)){items=null;render();status.textContent='Richtmengen sind gerade nicht verfügbar.';}}
    finally{if(valid(n,c)){loading=false;availableAt=Date.now()+60000;}}
  }
  function clear(){++nonce;context=null;day=null;items=null;loading=false;editing=false;availableAt=0;menu.setVisible(false);content.replaceChildren();status.textContent='';}
  return {clear,update(next){
    const tomorrow=tomorrowVienna();
    if(context?.id!==next.id||day!==tomorrow){clear();context=next;day=tomorrow;}
    menu.setSubtitle(prepDateLabel(tomorrow));menu.setVisible(true);void load();
  }};
}
