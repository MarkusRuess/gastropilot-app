function uniqueHeader(raw,name){
  const unfolded=raw.replace(/\r?\n[\t ]+/g,' ');
  const lines=unfolded.split(/\r?\n/).filter(s=>s.slice(0,name.length+1).toLowerCase()===name+':');
  return lines.length===1 ? lines[0].slice(name.length+1).trim() : '';
}

function decodeHeader(header){
  return header.replace(/(\?=)\s+(?==\?)/g,'$1').replace(/=\?([^?\s]+)\?([bq])\?([^?]*)\?=/gi,(full,charset,kind,word)=>{
    try{
      const data=kind.toLowerCase()==='b'?Uint8Array.from(atob(word),c=>c.charCodeAt(0)):
        Uint8Array.from((word.replaceAll('_',' ').match(/=[0-9a-f]{2}|[^]/gi)??[]),c=>c.length===3&&/^=/.test(c)?parseInt(c.slice(1),16):c.charCodeAt(0));
      return new TextDecoder(charset).decode(data);
    }catch{return full;}
  }).replace(/[\x00-\x1f\x7f\u202a-\u202e\u2066-\u2069]/g,'').slice(0,200);
}

export function decodeSubject(raw){
  return decodeHeader(uniqueHeader(raw,'subject')) || '(Kein Betreff)';
}
