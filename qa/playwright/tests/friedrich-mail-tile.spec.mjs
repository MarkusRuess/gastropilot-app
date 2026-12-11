import { expect,test } from '@playwright/test';
import { readFile } from 'node:fs/promises';
const root=new URL('../../../',import.meta.url);
const fixture='http://friedrich-mail.test';
const files=new Set(['friedrich-stock.js','friedrich-stock-engine.mjs','friedrich-stock-costs.mjs','friedrich-owner-inbox.mjs','friedrich-team-owner.mjs','friedrich-team-intake-owner.mjs','friedrich-team-pilot.mjs','friedrich-ai/day-overview.mjs','friedrich-ai/prep-overview.mjs','friedrich-ai/cockpit.mjs']);
const salesPath='friedrich_team_sales_overview';
function prepFixture(){
  const stamp=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Vienna',dateStyle:'short'}).format(new Date());
  const day=new Date(stamp+'T12:00:00Z');day.setUTCDate(day.getUTCDate()+1);
  return {day:day.toISOString().slice(0,10),items:['rolls','baguettes','toast','bauerntoast','sacher','kaese','prosciutto'].map((key,i)=>({key,label:'Test '+key,unit:'Stück',quantity:i+1,adjusted:false,auto_quantity:i+1})),sample_days:8888};
}
const stats={receipt_average_per_day:78,average_receipt:22.11,sales_through:'2026-12-09',articles:['Test-Melange','Test-Bauerntoast'],publication_should_not_render:'Unerlaubte Summe 8888'};
async function expectSales(page){
  const overview=page.getByRole('region',{name:'Überblick für heute'});
  const strip=overview.getByRole('group',{name:'BONit-Belegübersicht'});
  await expect(strip.getByText('78',{exact:true})).toBeVisible();
  await expect(strip.getByText(/22,11/)).toBeVisible();
  await expect(strip.getByText(/30 €/)).toBeVisible();
  await expect(strip.getByRole('progressbar',{name:'Anteil am Teamziel je Rechnung'})).toHaveAttribute('aria-valuetext','74 % vom Teamziel je Rechnung');
  await expect(strip.getByText(/letzter Abschlusstag: 09.12.26/)).toBeVisible();
  const advice=overview.locator('.friedrich-sales-motivation');
  await expect(advice.getByText('Aktiv beraten gehört zur Bestellannahme.',{exact:true})).toBeVisible();
  expect(await advice.evaluate(el=>el.previousElementSibling?.getAttribute('aria-label'))).toBe('Monatsziel erreicht');
  await expect(advice.getByText(/Mehlspeise, zum Bauerntoast ein Getränk anbieten. Ein Nein/)).toBeVisible();
  await expect(advice.locator('summary')).toHaveCount(0);
  await expect(overview.getByText(/8888|Besucher/)).toHaveCount(0);
  const nav=page.getByRole('navigation',{name:'Friedrich AI Bereiche'});
  const top=nav.getByRole('button',{name:/Top 30 Artikel/});
  const tiles=nav.locator('.friedrich-cockpit-tile:visible');
  const layout=()=>tiles.evaluateAll(bs=>bs.map(b=>[b.offsetLeft,b.offsetTop,b.offsetWidth,b.offsetHeight]));
  const before=await layout();
  await expect(top).toHaveAttribute('aria-expanded','false');
  await top.click();
  await expect(top).toHaveAttribute('aria-expanded','true');
  const panel=page.getByRole('region',{name:'Top 30 Artikel'});
  await expect(panel.locator('li>span:last-child')).toHaveText(['Test-Melange','Test-Bauerntoast']);
  await expect(panel.locator('.friedrich-article-rank')).toHaveText(['01','02']);
  expect(await panel.evaluate(el=>el.parentElement.previousElementSibling.matches('.friedrich-cockpit-menu'))).toBe(true);
  expect(await layout()).toEqual(before);
  const prepTile=nav.getByRole('button',{name:/Für morgen vorbereiten/});
  const scheduled=new Intl.DateTimeFormat('de-AT',{timeZone:'UTC',weekday:'long',day:'numeric',month:'long'}).format(new Date(prepFixture().day+'T12:00:00Z'));
  await expect(prepTile.locator('small')).toHaveText(scheduled);
  await prepTile.click();
  await expect(top).toHaveAttribute('aria-expanded','false');
  expect(await layout()).toEqual(before);
  await nav.getByRole('button',{name:/Für morgen vorbereiten/}).click();
}
async function expectCompactCalendar(page){
  const overview=page.getByRole('region',{name:'Überblick für heute'});
  const pickup=page.getByRole('region',{name:'Abholkalender',exact:true});
  await expect(overview).toBeVisible();
  await expect(pickup.getByRole('region',{name:'Monatsübersicht'})).toBeVisible();
  expect(await overview.evaluate(el=>el.nextElementSibling?.getAttribute('aria-label'))).toBe('Abholkalender');
  const box=await overview.boundingBox();
  expect(box.height).toBeLessThan(270);
  expect(await pickup.evaluate(el=>{
    const calendar=el.querySelector('.friedrich-pickup-month');
    return el.scrollWidth<=el.clientWidth+1&&calendar.clientWidth>=el.clientWidth-2;
  })).toBe(true);
}

test('@smoke Friedrich inbox and AI tiles open the right destinations for the owner',async({page,context})=>{
  const app=await readFile(new URL('index.html',root),'utf8');
  const nav=app.match(/<nav id="gpCockpitNav"[^>]*>[^]*?<\/nav>/)?.[0];
  expect(nav).toContain('friedrichOwnerMailTile');
  expect(app).toContain("friedrichai:['friedrichTeamPilotHost']");
  expect(nav).toContain('href="./friedrich-ai/pilot.html"');
  let reads=0;
  const added=[];
  await page.exposeFunction('recordTeamAdd',(data)=>added.push(data));
  await page.exposeFunction('countInboxRead',()=>{reads++;});
  await context.route('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm',async route=>route.fulfill({
    contentType:'text/javascript',headers:{'Access-Control-Allow-Origin':fixture},
    body:`export function createClient(){
      const mode=new URLSearchParams(location.search).get('qa');let version=1;
      const member={select(){return this},eq(){return this},limit(){return this},
        maybeSingle:async()=>({data:mode==='other'?null:{role:'owner'}})};
      return {auth:{
        getSession:async()=>({data:{session:mode==='signed-out'?null:{user:{id:'qa-owner'}}}}),
        onAuthStateChange(fn){window.addEventListener('qa:logout',()=>fn('SIGNED_OUT',null));}
      },from:()=>member,rpc:async (name,args)=>{
        if(mode)throw Error('unauthorized account should not reach the queue');
        if(name==='friedrich_team_prep_overview')return {data:(${prepFixture.toString()})()};
        if(name==='friedrich_team_prep_save'){
          const draft=(${prepFixture.toString()})();
          if(args.p_day!==draft.day||!['{"rolls":0}','{}'].includes(JSON.stringify(args.p_values)))throw Error('wrong override');
          if(args.p_values.rolls===0){draft.items[0].quantity=0;draft.items[0].adjusted=true;}
          return {data:draft};
        }
        if(name==='friedrich_team_sales_overview'){if(args?.p_token!=null)throw Error('owner RPC used team token'); return {data:${JSON.stringify(stats)}};}
        if(name==='friedrich_team_goal_progress')return {data:{percent:28.1,day:new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Vienna'}).format(new Date())}};
        if(name==='friedrich_team_pilot_feed')return {data:[{id:'00000000-0000-4000-8000-000000000456',kind:'reservation_request',event_at:'2026-12-10T18:00:00Z',details:{guests:4,name:'Testgast Pilot'},status:version===1?'open':'taken',version},{id:'00000000-0000-4000-8000-000000000457',kind:'order',event_at:'2026-12-10T23:15:00Z',details:{orderNumber:'999',positions:[{product:'Testbrötchen',quantity:2}]},status:'ready',version:1}]};
        if(name==='friedrich_team_pilot_contacts')return {data:{'00000000-0000-4000-8000-000000000457':{name:'Testkontakt Kalender',phone:'+43 1234567'}}};
        if(name==='friedrich_team_pilot_change'&&args.p_status==='taken')return {data:++version};
        return {error:true};
      }};
    }`}));
  await context.route(fixture+'/**',async route=>{
    const f=new URL(route.request().url()).pathname.slice(1);
    if(files.has(f))return route.fulfill({contentType:'text/javascript',body:await readFile(new URL(f,root),'utf8')});
    const standalone={'friedrich-ai/pilot.html':'text/html','friedrich-ai/pilot.mjs':'text/javascript','friedrich-ai/pilot.css':'text/css','friedrich-ai/team.css':'text/css','friedrich-ai/sales-overview.css':'text/css'};
    if(Object.hasOwn(standalone,f))return route.fulfill({contentType:standalone[f],body:await readFile(new URL(f,root),'utf8')});
    if(f!=='fixture')return route.abort();
    return route.fulfill({contentType:'text/html',body:`<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width">
      <style>@media(max-width:680px){#app section.card.mobileHidden{display:none!important}}</style>
      <main id="app">${nav}<section id="gpMockupDetailBody"></section><div id="mail-host"></div><div id="team-host"></div></main>
      <button id="leave">Betrieb wechseln</button>
      <script type="module">
       import {mountStock} from '/friedrich-stock.js';
       import {FRIEDRICH} from '/friedrich-stock-engine.mjs';
       import {mountFriedrichOwnerInbox} from '/friedrich-owner-inbox.mjs';
       import {mountFriedrichTeamPilot} from '/friedrich-team-pilot.mjs';
       let isOwner=true, version=1;
       const db={rpc:async(name,data)=>{if(name==='friedrich_team_pilot_feed')return {data:[{id:'00000000-0000-4000-8000-000000000456',kind:'reservation_request',event_at:'2026-12-10T18:00:00Z',details:{guests:4,name:'Testgast Pilot'},status:version===1?'open':'taken',version}]};if(name==='friedrich_team_pilot_change'){if(data.p_status==='taken')return {data:++version};return {error:true};}if(name==='friedrich_team_devices')return {data:[{id:'00000000-0000-4000-8000-000000000458',label:'Küche Test',activated_at:'2026-12-10',token_until:'2099-12-10',online:true},{id:'00000000-0000-4000-8000-000000000459',label:'Service Test',activated_at:'2026-12-10',token_until:'2099-12-10',online:false}]};if(name==='friedrich_team_owner_add'){await window.recordTeamAdd(data);return {data:'added'};}return {data:[]};},functions:{invoke:async()=>{await window.countInboxRead();return {data:{source:'pilot-eingang@dasfriedrich.at',
         count:1,rows:[{subject:'Synthetische Friedrich-Testmail',receivedAt:'2026-12-10T14:00:00Z',sender:{name:'Testkunde',address:'test@example.invalid'},replyTo:'antwort@example.invalid'}]}};}}};
       const tile=document.getElementById('friedrichOwnerMailTile');
       const inbox=mountFriedrichOwnerInbox({db,host:document.getElementById('mail-host'),tile,aiTile:document.getElementById('friedrichAiTile'),allowed:()=>isOwner});
       for(const card of document.querySelectorAll('#app section.card'))card.classList.add('mobileHidden');
       const pilot=mountFriedrichTeamPilot({db,host:document.getElementById('team-host'),allowed:()=>isOwner});
       if(new URLSearchParams(location.search).get('ansicht')==='friedrich-ai') window.dispatchEvent(new CustomEvent('gp:friedrich-ai-area',{detail:true}));
       tile.onclick=()=>{window.dispatchEvent(new CustomEvent('gp:friedrich-ai-area',{detail:false}));window.dispatchEvent(new CustomEvent('gp:friedrich-mail-area',{detail:true}));};
       document.getElementById('leave').onclick=()=>{isOwner=false;inbox.sync();pilot.sync();};
       await mountStock(db,()=>FRIEDRICH);
      </script>`});
  });
  await page.goto(fixture+'/fixture');
  const tile=page.getByRole('button',{name:/Posteingang/});
  await expect(tile).toBeVisible();
  expect(await page.locator('#friedrichStockTile + #friedrichOwnerMailTile').count()).toBe(1);
  const ai=page.getByRole('link',{name:/Friedrich AI/});
  await expect(ai).toBeVisible();
  expect(await page.locator('#friedrichOwnerMailTile + #friedrichAiTile').count()).toBe(1);
  await expect(ai).toHaveAttribute('target','_blank');
  await expect(ai).toHaveAttribute('rel','noopener');
  const ownerTab=await context.newPage();
  const url=await ai.getAttribute('href');
  await ownerTab.goto(new URL(url,page.url()).href);
  await expect(ownerTab).toHaveTitle('Friedrich AI · Verwaltung');
  await expect(ownerTab.getByRole('heading',{name:'Friedrich AI',exact:true})).toBeVisible();
  await expect(ownerTab.getByText('Mit deiner Pilot-Anmeldung geöffnet.')).toBeVisible();
  const day=ownerTab.getByRole('region',{name:'Überblick für heute'});
  await expect(day.getByText('28,1 %',{exact:true})).toBeVisible();
  await expect(day.getByText(/Monatsende|Letzter Tag des Monats/)).toBeVisible();
  await expect(ownerTab.getByLabel('Team-Passwort')).toHaveCount(0);
  const cockpitNav=ownerTab.getByRole('navigation',{name:'Friedrich AI Bereiche'});
  await expect(cockpitNav.locator('button.friedrich-cockpit-tile')).toHaveCount(6);
  await expectCompactCalendar(ownerTab);
  await expectSales(ownerTab);
  const prep=ownerTab.locator('.friedrich-menu-panels .friedrich-prep');
  await expect(cockpitNav.locator('.friedrich-cockpit-tile:visible')).toHaveCount(6);
  await expect(prep).toBeHidden();
  await ownerTab.getByRole('button',{name:/Für morgen vorbereiten/}).click();
  await expect(prep.getByText('Test rolls: 1 Stück',{exact:true})).toBeVisible();
  await prep.getByRole('button',{name:'Richtmengen anpassen'}).click();
  await prep.getByLabel('Test rolls (Stück)',{exact:true}).fill('0');
  await prep.getByRole('button',{name:'Richtmengen speichern'}).click();
  await expect(prep.getByText('Test rolls: 0 Stück',{exact:true})).toBeVisible();
  await prep.getByRole('button',{name:'Richtmengen anpassen'}).click();
  await prep.getByLabel('Test rolls (Stück)',{exact:true}).fill('');
  await prep.getByRole('button',{name:'Richtmengen speichern'}).click();
  await expect(prep.getByText('Test rolls: 1 Stück',{exact:true})).toBeVisible();
  await ownerTab.getByLabel('Abholdatum').fill('2026-12-11');
  await expect(ownerTab.getByText('2 × Testbrötchen',{exact:true})).toBeVisible();
  await expect(ownerTab.getByText('Name: Testkontakt Kalender')).toBeVisible();
  await expect(ownerTab.getByRole('link',{name:'+43 1234567'})).toHaveAttribute('href','tel:+431234567');
  await expect(ownerTab.getByText(/Abholung:.*00:15/)).toBeVisible();
  const month=ownerTab.getByRole('region',{name:'Monatsübersicht'});
  await expect(month.getByRole('heading',{name:'Dezember 2026'})).toBeVisible();
  await month.getByRole('button',{name:/11. Dezember 2026 · 1 Abholung$/}).click();
  await expect(ownerTab.getByText('2 × Testbrötchen',{exact:true})).toBeVisible();
  await month.getByRole('button',{name:'Nächster Monat'}).click();
  await expect(month.getByRole('heading',{name:'Jänner 2027'})).toBeVisible();
  await month.getByRole('button',{name:'Vorheriger Monat'}).click();
  await month.getByRole('button',{name:/11. Dezember 2026 · 1 Abholung$/}).click();
  await ownerTab.getByRole('button',{name:'Vorheriger Tag'}).click();
  await expect(ownerTab.getByText('Keine Abholungen an diesem Tag.')).toBeVisible();
  await cockpitNav.getByRole('button',{name:/Reservierungen/}).click();
  await expect(ownerTab.getByText('Testgast Pilot · 4 Gäste',{exact:true})).toBeVisible();
  await expect(month).toBeVisible();
  await ownerTab.getByRole('button',{name:'Übernommen',exact:true}).click();
  await expect(ownerTab.getByText(/Status gespeichert/)).toBeVisible();
  await ownerTab.getByRole('button',{name:'Zur Übersicht'}).click();
  await expect(cockpitNav).toBeVisible();
  await expect(month).toBeVisible();
  await expect(page).toHaveURL(fixture+'/fixture');
  await ownerTab.evaluate(()=>window.dispatchEvent(new Event('qa:logout')));
  await expect(day).toBeHidden();
  await expect(ownerTab.getByText('Test-Melange',{exact:true})).toHaveCount(0);
  await expect(ownerTab.getByText('Testgast Pilot · 4 Gäste',{exact:true})).toHaveCount(0);
  for(const [mode,notice] of [['other',/keinen Verwaltungszugriff/],['signed-out',/Bitte melde dich zuerst/]]){
    await ownerTab.goto(new URL(url+'?qa='+mode,page.url()).href);
    await expect(ownerTab.getByRole('status')).toContainText(notice);
    await expect(ownerTab.getByText('Testgast Pilot · 4 Gäste',{exact:true})).toHaveCount(0);
    await expect(ownerTab.getByText('Top 30 · Das sollte immer da sein',{exact:true})).toBeHidden();
  }
  await ownerTab.close();
  expect(reads).toBe(0);
  await tile.click();
  await expect(page.getByText('Testgast Pilot · 4 Gäste',{exact:true})).toHaveCount(0);
  await expect(page.getByText('Synthetische Friedrich-Testmail')).toBeVisible();
  expect(reads).toBe(1);
  await expect(page.getByText('Von: Testkunde <test@example.invalid>',{exact:true})).toBeVisible();
  await expect(page.getByText('Antwortadresse: antwort@example.invalid',{exact:true})).toBeVisible();
  await expect(page.getByText(/Eingang:.*15:00/)).toBeVisible();

  await page.getByText('Bestellung oder Reservierung ans Team',{exact:true}).click();
  await page.getByLabel('Datum',{exact:true}).fill('2026-12-10');
  await page.getByLabel('Uhrzeit (Wien)').fill('15:00');
  await page.getByLabel('Shop-Bestellnummer').fill('12345');
  await page.getByLabel('Produkte und Mengen, je eine Zeile').fill('4 × Lachs-Baguette');
  await page.getByRole('button',{name:'Fürs Team eintragen'}).click();
  await expect(page.getByText('Ans Team übergeben.',{exact:true})).toBeVisible();
  expect(added).toEqual([{p_kind:'order',p_ref:'12345',p_day:'2026-12-10',p_time:'15:00',p_details:{positions:[{product:'Lachs-Baguette',quantity:4}]}}]);

  await page.getByText('Friedrich AI · Team-Zugänge',{exact:true}).click();
  await expect(page.getByText('1 Gerät online',{exact:true})).toBeVisible();
  await expect(page.getByText('Küche Test · Online',{exact:true})).toBeVisible();
  await expect(page.getByText('Service Test · Offline',{exact:true})).toBeVisible();
  await page.getByRole('button',{name:'Betrieb wechseln'}).click();
  await expect(tile).toBeHidden();
  await expect(ai).toBeHidden();
  await expect(page.getByText('Bestellung oder Reservierung ans Team',{exact:true})).toBeHidden();
  await expect(page.getByText('Synthetische Friedrich-Testmail')).toHaveCount(0);
  await expect(page.getByText(/test@example.invalid/)).toHaveCount(0);
});


test('@smoke team phone instructions are always visible above registration',async({page})=>{
  await page.route(fixture+'/**',async route=>{
    const f=new URL(route.request().url()).pathname.slice(1);
    const formats={'friedrich-ai/':'text/html','friedrich-ai/team.css':'text/css','friedrich-ai/team.mjs':'text/javascript','friedrich-ai/sales-overview.css':'text/css','friedrich-ai/day-overview.mjs':'text/javascript','friedrich-ai/prep-overview.mjs':'text/javascript','friedrich-ai/cockpit.mjs':'text/javascript'};
    if(!Object.hasOwn(formats,f))return route.abort();
    return route.fulfill({contentType:formats[f],body:await readFile(new URL(f==='friedrich-ai/'?f+'index.html':f,root),'utf8')});
  });
  await page.goto(fixture+'/friedrich-ai/');
  const guide=page.getByRole('region',{name:'Friedrich AI auf dem Handy speichern'});
  await expect(guide.getByText('iPhone:',{exact:true})).toBeVisible();
  await expect(guide.getByText('Android:',{exact:true})).toBeVisible();
  const field=page.getByLabel('Dein Name',{exact:true});
  await expect(field).toBeVisible();
  const [box,name]=await Promise.all([guide.boundingBox(),field.boundingBox()]);
  expect(box.y+box.height).toBeLessThan(name.y);

  await page.route('https://sjnwfwcpgwsavygewwzb.supabase.co/rest/v1/rpc/**',route=>{
    const cors={'Access-Control-Allow-Origin':fixture,'Access-Control-Allow-Methods':'POST, OPTIONS','Access-Control-Allow-Headers':'apikey, content-type'};
    if(route.request().method()==='OPTIONS')return route.fulfill({status:204,headers:cors});
    const rows=[{id:'00000000-0000-4000-8000-000000000457',kind:'order',event_at:'2026-12-11T09:00:00Z',woo_pickup_until:'10:15:00',details:{orderNumber:'999',positions:[{product:'Testbrötchen',quantity:2}]},contact:{name:'Team-Testkontakt',phone:'+43 1234567'},shop:{currency:'EUR',total:1040,atPickup:true,address:'Testadresse',items:[{price:1040,sku:'TEST-1'}]},status:'open',version:1}];
    const url=route.request().url();
    if(url.endsWith(salesPath)){
      expect(route.request().postDataJSON()).toEqual({p_token:'a'.repeat(64)});
      return route.fulfill({headers:cors,json:stats});
    }
    if(url.endsWith('friedrich_team_prep_overview')){
      expect(route.request().postDataJSON()).toEqual({p_token:'a'.repeat(64)});
      return route.fulfill({headers:cors,json:prepFixture()});
    }
    return route.fulfill({headers:cors,json:url.endsWith('friedrich_team_feed')?rows:null});
  });
  await page.evaluate(()=>localStorage.setItem('das-friedrich-ai:team-device:v1','a'.repeat(64)));
  const heartbeat=page.waitForRequest(r=>r.method()==='POST'&&r.url().endsWith('friedrich_team_presence'));
  await page.reload();
  expect((await heartbeat).postDataJSON().p_active).toBe(true);
  await expectCompactCalendar(page);
  await expectSales(page);
  const prep=page.locator('.friedrich-menu-panels .friedrich-prep');
  await expect(prep).toBeHidden();
  await expect(page.getByRole('navigation',{name:'Friedrich AI Bereiche'}).locator('.friedrich-cockpit-tile:visible')).toHaveCount(6);
  await page.getByRole('button',{name:/Für morgen vorbereiten/}).click();
  await expect(prep.locator('li')).toHaveCount(7);
  await expect(prep.getByText('Test rolls: 1 Stück',{exact:true})).toBeVisible();
  await expect(prep.getByText(/8888|Automatisch/)).toHaveCount(0);
  await expect(prep.getByRole('button')).toHaveCount(0);
  await page.getByLabel('Abholdatum').fill('2026-12-11');
  await expect(page.getByText('Name: Team-Testkontakt')).toBeVisible();
  await expect(page.getByRole('link',{name:'+43 1234567'})).toHaveAttribute('href','tel:+431234567');
  await expect(page.getByText(/Abholung:.*10:00/)).toBeVisible();
  await expect(page.getByText(/2 × Testbrötchen/)).toBeVisible();
  await expect(page.getByText(/Gesamt:.*10,40/)).toBeVisible();
  await expect(page.getByText(/Rechnungsadresse: Testadresse/)).toBeVisible();
});
