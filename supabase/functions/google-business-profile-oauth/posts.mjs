import {hash,TARGET} from './core.mjs';
export const LOCAL_POSTS='https://mybusiness.googleapis.com/v4/accounts/118299593833418495329/'+TARGET+'/localPosts';
const site='https://dasfriedrich.at';
const actions={ORDER:new Set(['/friedrich-shop/','/broetchen-bestellen/']),LEARN_MORE:new Set(['/','/broetchen-bestellen/','/friedrich-shop/'])};
function cleanUrl(input,paths){
  if(typeof input!=='string'||input.length>1024)return '';
  try{
    const u=new URL(input);
    if(u.origin!==site||u.username||u.password||u.search||u.hash)return '';
    if(paths?!paths.has(u.pathname):!/^\/wp-content\/uploads\/\d{4}\/\d{2}\/[\w%.-]+\.(?:png|jpe?g)$/i.test(u.pathname))return '';
    return u.href;
  }catch{return '';}
}
export function normalizePost(input){
  if(!input||typeof input!=='object'||Array.isArray(input))return null;
  const summary=typeof input.summary==='string'?input.summary.trim().normalize('NFC'):'';
  if(!summary||[...summary].length>1500||/[\x00-\x09\x0b-\x1f\x7f]/.test(summary))return null;
  const result={languageCode:'de',summary,topicType:'STANDARD'};
  if(input.actionType||input.ctaUrl){
    if(!Object.hasOwn(actions,input.actionType))return null;
    const url=cleanUrl(input.ctaUrl,actions[input.actionType]);
    if(!url)return null;
    result.callToAction={actionType:input.actionType,url};
  }
  if(input.photoUrl){
    const sourceUrl=cleanUrl(input.photoUrl);
    if(!sourceUrl)return null;
    result.media=[{mediaFormat:'PHOTO',sourceUrl}];
  }
  return result;
}
export const fingerprint=post=>hash(JSON.stringify(post));
export function publicPost(raw){
  const prefix=LOCAL_POSTS.split('/v4/')[1]+'/';
  if(typeof raw?.name!=='string'||!raw.name.startsWith(prefix)||!/^\d+$/.test(raw.name.slice(prefix.length)))return null;
  const id=raw.name.slice(prefix.length);
  const state=['LIVE','PROCESSING','REJECTED'].includes(raw.state)?raw.state:'UNKNOWN';
  return {id,state,summary:typeof raw.summary==='string'?raw.summary.slice(0,1600):'',
    created:typeof raw.createTime==='string'?raw.createTime.slice(0,35):''};
}
export function isDisabled(data){
  return data?.error?.details?.some?.(d=>['SERVICE_DISABLED','API_DISABLED'].includes(d?.reason))===true;
}
export const goodPostId=id=>typeof id==='string'&&/^\d{1,32}$/.test(id);
export function postRevision(raw){
  const post=publicPost(raw);
  if(!post||post.state!=='LIVE'||!normalizePost({summary:raw.summary}))return null;
  return fingerprint(['localPostTextRevision',post.id,raw.summary,typeof raw.updateTime==='string'?raw.updateTime:'']);
}
