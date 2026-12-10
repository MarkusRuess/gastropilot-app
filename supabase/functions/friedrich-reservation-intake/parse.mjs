import {decodeSubject} from './headers.mjs';
function header(raw,name){
  const found=raw.replace(/\r?\n[ \t]+/g,' ').split(/\r?\n/).filter(s=>s.slice(0,name.length+1).toLowerCase()===name+':');
  return found.length===1?found[0].slice(name.length+1).trim():'';
}
export const isReservation=raw=>/\b(?:tischreservierung|tischanfrage|reservierungsanfrage|tisch anfragen|tisch reservieren)\b/i.test(decodeSubject(raw));
export const canReadBody=raw=>!header(raw,'content-type')||/^(text\/(?:plain|html)|multipart\/alternative)(?:\s*;|$)/i.test(header(raw,'content-type'));
function textBody(raw,text,depth=0){
  if(text.length>10000||depth>1)return '';
  const content=header(raw,'content-type')||'text/plain';
  if(/^multipart\/alternative/i.test(content)){
    const boundary=/;\s*boundary\s*=\s*(?:"([^"\r\n]+)"|([^\s;]+))/i.exec(content);
    const b=boundary?.[1]??boundary?.[2];
    if(!b||b.length>150||!text.includes('--'+b+'--'))return '';
    for(const part of text.split('--'+b).slice(1,-1)){
      const stripped=part.replace(/^\r?\n/,'');const split=/\r?\n\r?\n/.exec(stripped);
      if(!split)continue;
      const hdr=stripped.slice(0,split.index);
      if(/^text\/plain/i.test(header(hdr,'content-type')))return textBody(hdr,stripped.slice(split.index+split[0].length),depth+1);
    }
    return '';
  }
  if(!/^text\/(plain|html)(?:\s*;|$)/i.test(content))return '';
  const enc=header(raw,'content-transfer-encoding').toLowerCase();
  try{
    if(enc==='base64')text=new TextDecoder(/charset="?([a-z0-9-]+)/i.exec(content)?.[1]??'utf-8').decode(Uint8Array.from(atob(text.replace(/\s/g,'')),s=>s.charCodeAt(0)));
    if(enc==='quoted-printable')text=new TextDecoder(/charset="?([a-z0-9-]+)/i.exec(content)?.[1]??'utf-8').decode(Uint8Array.from((text.replace(/=\r?\n/g,'').match(/=[a-f0-9]{2}|[^]/gi)??[]),s=>s.length===3&&s[0]==='='?parseInt(s.slice(1),16):s.charCodeAt(0)));
  }catch{return '';}
  if(/^text\/html/i.test(content))text=text.replace(/<(script|style)[^>]*>[\s\S]*?<\/\1>/gi,'')
      .replace(/<\/?(?:br|p|div|tr|li)\b[^>]*>/gi,'\n').replace(/<[^>]*>/g,'').replace(/&nbsp;/gi,' ').replace(/&amp;/gi,'&');
  return text;
}
const sole=(s,re)=>{
 const a=s.split(/\r?\n/).map(x=>x.trim().match(re)).filter(Boolean);
 return a.length===1?a[0][1].trim():null;
};
function calendar(value){
  if(!value)return null;
  let m=/^(\d{2})\.(\d{2})\.(\d{4})$/.exec(value);
  let iso=m?m[3]+'-'+m[2]+'-'+m[1]:value;
  if(!/^\d{4}-\d{2}-\d{2}$/.test(iso))return null;
  const d=new Date(iso+'T00:00:00Z');
  return Number.isFinite(+d)&&d.toISOString().slice(0,10)===iso?iso:null;
}
export function planReservationMail(raw,text){
 if(!isReservation(raw))return {outcome:'ignore'};
 const subject=decodeSubject(raw);
 if(/^(?:re:|aw:|fwd:|fw:|wg:)|\b(?:absage|storno|änderung|stornierung)\b/i.test(subject))return {outcome:'review'};
 if(!canReadBody(raw))return {outcome:'review'};
 const body=textBody(raw,text);
 const name=sole(body,/^(?:name|vollständiger name|reservierung auf)\s*:\s*(.+)$/i);
 const day=calendar(sole(body,/^(?:datum|wunschtermin|wunschdatum|termin|reservierungsdatum)\s*:\s*(.+)$/i));
 const time=sole(body,/^(?:uhrzeit|zeit|wunschuhrzeit)\s*:\s*([0-2]\d:[0-5]\d)(?:\s*uhr)?$/i);
 const count=sole(body,/^(?:personen(?:zahl)?|gäste|anzahl personen)\s*:\s*([1-9]\d{0,2})(?:\s*(?:gäste|personen))?$/i);
 if(!day||!time||+time.slice(0,2)>23||!name||name.length<2||name.length>80||/[<>\x00-\x1f\x7f]/.test(name)||!count||+count>150)return {outcome:'review'};
 // Form notes are not copied as task details. Time/name/guests only; ask the
 // owner to review any non-empty note so requirements are never lost.
 const note=/(?:^|\n)\s*(?:nachricht|anmerkung|bemerkung)(?:\s*\(optional\))?\s*:[ \t]*([\s\S]*)$/i.exec(body)?.[1]?.trim();
 if(note&&note!=='-'&&note!=='–')return {outcome:'review'};
 return {outcome:'reservation',name,day,time,guests:+count};
}
