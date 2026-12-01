import {test} from 'node:test';
import assert from 'node:assert/strict';
import {COOKIE_CATALOG,summarizeCookieOrder,parseCookieOrderText,cookieProduction} from './weihnachtskekse.mjs';

test('recognition requires an explicit quantity and assortment size',()=>{
 assert.deepEqual(parseCookieOrderText('2 x Sortiment 850 g und 1 Packung Sortiment (300g), 4 Sortiment'),[{id:'sortiment-850',quantity:2},{id:'sortiment-300',quantity:1}]);
 assert.deepEqual(parseCookieOrderText('1,5 Kokoskuppeln; -3 Kokoskuppeln; 100001 Kokoskuppeln; 2 Kokoskuppelnamen'),[]);
 assert.deepEqual(parseCookieOrderText('2 Sortiment 850 g oder 300 g'),[]);
});
test('production adds only outstanding confirmed orders by date and exact product',()=>{
 const items=summarizeCookieOrder([{id:'sortiment-850',quantity:2},{id:'sortiment-300',quantity:1}]).items;
 const order=(status,due_date)=>({status,due_date,items});
 assert.deepEqual(cookieProduction([order('confirmed','2026-12-21'),order('ready','2026-12-20'),order('collected','2026-12-20'),order('cancelled','2026-12-20'),order('confirmed','2026-12-20'),order('confirmed','2026-12-20')]).map(p=>[p.date,p.id,p.quantity,p.totalGrams]),[
  ['2026-12-20','sortiment-300',2,600],['2026-12-20','sortiment-850',4,3400],['2026-12-21','sortiment-300',1,300],['2026-12-21','sortiment-850',2,1700],
 ]);
});
test('eight unique products',()=>{assert.equal(COOKIE_CATALOG.length,8);assert.equal(new Set(COOKIE_CATALOG.map(p=>p.id)).size,8)});
test('850g assortment',()=>{const r=summarizeCookieOrder([{id:'sortiment-850',quantity:1}]);assert.equal(r.totalCents,8650);assert.equal(r.totalGrams,850)});
test('multiple products and repeated lines',()=>{const r=summarizeCookieOrder([{id:'sortiment-300',quantity:2},{id:'sortiment-300',quantity:1},{id:'kokoskuppeln',quantity:2}]);assert.equal(r.totalCents,12170);assert.equal(r.totalGrams,1260);assert.equal(r.items.length,2)});
test('email text extraction suggests only explicit, unambiguous products',()=>{assert.deepEqual(parseCookieOrderText('Bitte 3x Vanillekipferl und 2 Kokoskuppeln bestellen.'),[{id:'vanillekipferl',quantity:3},{id:'kokoskuppeln',quantity:2}]);assert.deepEqual(parseCookieOrderText('Bitte 2 Sortiment bestellen.'),[])});
test('email text extraction merges repeated explicit items',()=>{assert.deepEqual(parseCookieOrderText('2x Kakaostangerl, später noch 1 Packung Kakaostangerl'),[{id:'kakaostangerl',quantity:3}])});
test('invalid inputs',()=>{for(const lines of [[],null,[{id:'unknown',quantity:1}],[{id:'sortiment-850',quantity:0}],[{id:'sortiment-850',quantity:1.5}],[{id:'sortiment-850',quantity:-1}],[{id:'sortiment-850',quantity:100001}]])assert.throws(()=>summarizeCookieOrder(lines))});
