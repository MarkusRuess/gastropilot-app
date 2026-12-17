import {createCipheriv, createDecipheriv, randomBytes} from 'node:crypto';

const UUID=/^[a-f\d]{8}(?:-[a-f\d]{4}){3}-[a-f\d]{12}$/i;
const validId=/^\d{1,32}$/;
const validHandle=/^[A-Za-z0-9_]{1,15}$/;
const token=/^[a-zA-Z0-9._~+\/=-]{1,2048}$/;
const b64=/^[A-Za-z0-9_-]+$/;
const maxAgeSec=7*24*60*60;

function binding(ownerId,account){
  if(typeof ownerId!=='string'||!UUID.test(ownerId)||
     typeof account?.id!=='string'||!validId.test(account.id)||
     typeof account?.handle!=='string'||!validHandle.test(account.handle)) throw new Error('invalid_binding');
  return Buffer.from('gp/x/connection/v1:'+ownerId.toLowerCase()+':'+account.id+':'+account.handle.toLowerCase());
}
function keyBytes(key){
  if(typeof key!=='string'||!/^([A-Za-z0-9_-]{43})$/.test(key))throw new Error('invalid_key');
  const bytes=Buffer.from(key,'base64url');
  if(bytes.length!==32 || bytes.toString('base64url')!==key)throw new Error('invalid_key');
  return bytes;
}
function credentials(v){
  if(typeof v?.refreshToken!=='string'||!token.test(v.refreshToken)||
     typeof v?.accessToken!=='string'||!token.test(v.accessToken)||
     !Number.isSafeInteger(v.expiresIn)||v.expiresIn<1||v.expiresIn>maxAgeSec)throw new Error('invalid_credentials');
  return {refreshToken:v.refreshToken,accessToken:v.accessToken,expiresIn:v.expiresIn};
}

// Encryption key comes from a dedicated server secret, not the X client secret.
export function sealConnection(key,ownerId,account,value){
  const aad=binding(ownerId,account), pair=credentials(value), nonce=randomBytes(12);
  const cipher=createCipheriv('aes-256-gcm',keyBytes(key),nonce);
  cipher.setAAD(aad);
  const ciphertext=Buffer.concat([cipher.update(JSON.stringify(pair),'utf8'),cipher.final()]);
  return ['v1',nonce.toString('base64url'),cipher.getAuthTag().toString('base64url'),ciphertext.toString('base64url')].join('.');
}
export function unsealConnection(key,ownerId,account,sealed){
  try{
    if(typeof sealed!=='string'||sealed.length>8192)throw 0;
    const chunks=sealed.split('.');
    if(chunks.length!==4||chunks[0]!=='v1'||chunks.slice(1).some(s=>!b64.test(s)))throw 0;
    const [nonce,tag,data]=chunks.slice(1).map(s=>Buffer.from(s,'base64url'));
    if(nonce.length!==12||tag.length!==16||data.length===0)throw 0;
    const decipher=createDecipheriv('aes-256-gcm',keyBytes(key),nonce);
    decipher.setAAD(binding(ownerId,account));
    decipher.setAuthTag(tag);
    const plaintext=Buffer.concat([decipher.update(data),decipher.final()]).toString('utf8');
    return credentials(JSON.parse(plaintext));
  }catch{throw new Error('connection_cannot_be_opened');}
}
