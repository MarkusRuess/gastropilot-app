import {test} from 'node:test';
import assert from 'node:assert/strict';
import {COOKIE_CATALOG,summarizeCookieOrder} from './weihnachtskekse.mjs';
test('eight unique products',()=>{assert.equal(COOKIE_CATALOG.length,8);assert.equal(new Set(COOKIE_CATALOG.map(p=>p.id)).size,8)});
test('850g assortment',()=>{const r=summarizeCookieOrder([{id:'sortiment-850',quantity:1}]);assert.equal(r.totalCents,8650);assert.equal(r.totalGrams,850)});
test('multiple products and repeated lines',()=>{const r=summarizeCookieOrder([{id:'sortiment-300',quantity:2},{id:'sortiment-300',quantity:1},{id:'kokoskuppeln',quantity:2}]);assert.equal(r.totalCents,12170);assert.equal(r.totalGrams,1260);assert.equal(r.items.length,2)});
test('invalid inputs',()=>{for(const lines of [[],null,[{id:'unknown',quantity:1}],[{id:'sortiment-850',quantity:0}],[{id:'sortiment-850',quantity:1.5}],[{id:'sortiment-850',quantity:-1}],[{id:'sortiment-850',quantity:100001}]])assert.throws(()=>summarizeCookieOrder(lines))});
