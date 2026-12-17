import test from 'node:test';
import assert from 'node:assert/strict';
import {randomBytes} from 'node:crypto';
import {sealConnection,unsealConnection} from '../integrations/x/sealed-connection.mjs';
const key=randomBytes(32).toString('base64url');
const owner='12345678-1000-4000-8000-012345678901';
const account={id:'123456789',handle:'Example'};
const secret={accessToken:'access-token-example',refreshToken:'refresh-token-example',expiresIn:7200};
test('connection roundtrip persists ciphertext only and uses fresh nonces',()=>{
  const stored=sealConnection(key,owner,account,secret);
  assert.ok(!stored.includes(secret.accessToken)&&!stored.includes(secret.refreshToken));
  assert.notEqual(stored,sealConnection(key,owner,account,secret));
  assert.deepEqual(unsealConnection(key,owner,{...account,handle:'example'},stored),secret);
});
test('wrong owner, immutable account ID, handle and encryption key all fail closed',()=>{
  const stored=sealConnection(key,owner,account,secret);
  for(const [k,u,a] of [[key,owner.replace(/1$/,'2'),account],[key,owner,{...account,id:'408'}],
    [key,owner,{...account,handle:'Other'}],[randomBytes(32).toString('base64url'),owner,account]]){
      assert.throws(()=>unsealConnection(k,u,a,stored),/^Error: connection_cannot_be_opened$/);
  }
});
test('tampered payload, malformed value and missing encryption secret fail closed',()=>{
  const stored=sealConnection(key,owner,account,secret);
  const changed=stored.replace(/(\.[A-Za-z0-9_-])(?=[A-Za-z0-9_-]{30,}$)/,m=>m.endsWith('B')?'.A':'.B');
  assert.notEqual(changed,stored);
  assert.throws(()=>unsealConnection(key,owner,account,changed),{message:'connection_cannot_be_opened'});
  assert.throws(()=>unsealConnection(key,owner,account,'plaintext'),{message:'connection_cannot_be_opened'});
  assert.throws(()=>sealConnection('',owner,account,secret),{message:'invalid_key'});
  assert.throws(()=>sealConnection(key,owner,account,{...secret,refreshToken:''}),{message:'invalid_credentials'});
});
