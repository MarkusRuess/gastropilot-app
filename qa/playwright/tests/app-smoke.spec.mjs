import {calculatedFriedrichCost} from '../../../friedrich-calculated-cost.mjs';
import {campaignDna,campaignDraft} from '../../../social-studio/campaign.mjs';
import { readFile } from 'node:fs/promises';
import {bonitReceiptAverage} from '../../../bonit-receipt-average.mjs';
import { expect, test } from '@playwright/test';
import { fileURLToPath } from 'node:url';

const origin = 'http://gastropilot.test';
const root = fileURLToPath(new URL('../../../', import.meta.url));
const entrypoints = [
  { path: '/index.html', heading: 'GastroPilot', shell: '#login', protectedView: '#businessHome' },
  { path: '/unternehmenszentrale/index.html', heading: 'KI Unternehmenszentrale · Wissensdatenbank', auth: '#login', protectedView: '#app' },
  { path: '/judith-ai/login.html', heading: 'Judith AI' },
];

test.beforeEach(async ({ page }) => {
  await page.route('**/*', async (route) => {
    const url = new URL(route.request().url());
    if (url.origin !== origin) {
      await route.abort();
      return;
    }
    // Only checked-in app files from the browser's own origin can be served.
    if (!/^\/(?:[\w-]+\/)*[\w.-]+\.(?:html|css|js|mjs)$/.test(url.pathname)) {
      await route.fulfill({ status: 404, body: 'Not found' });
      return;
    }
    try {
      await route.fulfill({ path: root + url.pathname.slice(1) });
    } catch (error) {
      if (error.code !== 'ENOENT') throw error;
      await route.fulfill({ status: 404, body: 'Not found' });
    }
  });
});

for (const { path, heading, shell, auth, protectedView } of entrypoints) {
  test(`@smoke renders signed-out app shell: ${heading}`, async ({ page }) => {
    const response = await page.goto(origin + path);
    expect(response?.status()).toBe(200);
    await expect((shell ? page.locator(shell) : page).getByRole('heading', { name: heading, exact: true, level: 1 })).toBeVisible();
    await expect((shell || auth ? page.locator(shell || auth) : page).locator('input[autocomplete="username"]')).toBeVisible();
    await expect((shell || auth ? page.locator(shell || auth) : page).locator('input[autocomplete="current-password"]')).toBeVisible();
    if (protectedView) await expect(page.locator(protectedView)).toBeHidden();
  });
}

test('@smoke Judith AI rejects a signed-in account without business access', async ({ page }) => {
  let signedOut = false;
  await page.exposeFunction('recordTestSignOut', () => { signedOut = true; });
  await page.route('https://esm.sh/@supabase/supabase-js@2.57.0', (route) => route.fulfill({
    contentType: 'application/javascript',
    headers: { 'Access-Control-Allow-Origin': origin },
    body: `export const createClient = () => ({ auth: {
      signInWithPassword: async () => ({ data: { session: { access_token: 'synthetic-test' } } }),
      signOut: async () => { await window.recordTestSignOut(); }
    } });`,
  }));
  const requests = [];
  await page.route('https://sjnwfwcpgwsavygewwzb.supabase.co/functions/v1/judith-ai-status', (route) => {
    const preflight = route.request().method() === 'OPTIONS';
    if (!preflight) requests.push(route.request().headers().authorization);
    return route.fulfill({
      status: preflight ? 204 : 403,
      contentType: 'application/json',
      headers: {
        'Access-Control-Allow-Origin': origin,
        'Access-Control-Allow-Methods': 'GET, OPTIONS',
        'Access-Control-Allow-Headers': 'Authorization, apikey',
      },
      body: preflight ? '' : '{}',
    });
  });

  await page.goto(origin + '/judith-ai/login.html');
  await page.getByLabel('E-Mail-Adresse').fill('qa@example.invalid');
  await page.getByLabel('Passwort').fill('synthetic-password');
  await page.getByRole('button', { name: /Anmelden/ }).click();
  await expect(page.getByRole('status')).toContainText('noch nicht für Judith AI freigeschaltet');
  await expect(page.getByLabel('Passwort')).toHaveValue('');
  await expect(page.getByRole('button', { name: /Anmelden/ })).toBeEnabled();
  await expect(page).toHaveURL(origin + '/judith-ai/login.html');
  expect(requests).toEqual(['Bearer synthetic-test']);
  expect(signedOut).toBe(true);
});

test('@smoke Judith bank review saves only after the owner confirms and never modifies a payment', async ({page})=>{
  const secure='https://ledger-fixture.test';
  const allowed=new Set(['/judith-bank-ledger-review.mjs','/judith-bank-ledger.mjs','/friedrich-bank-pdf.mjs']);
  let writes=0, compared=0;
  await page.exposeFunction('recordLedgerWrite', (table, rows) => {
    expect(table).toBe('gp_judith_bank_ledger');
    expect(rows).toHaveLength(2);
    expect(rows.map(r=>r.amount_cents)).toEqual([4200,-1500]);
    expect(rows.every(r=>!('description' in r)&&!('business_id' in r))).toBe(true);
    writes++;
  });
  await page.exposeFunction('recordLedgerCompare',()=>{compared++;});
  await page.route(secure+'/**', async route=>{
    const fp=new URL(route.request().url()).pathname;
    if(allowed.has(fp))return route.fulfill({path:root+fp.slice(1),contentType:'application/javascript'});
    if(fp!=='/fixture')return route.abort();
    return route.fulfill({contentType:'text/html',body:`<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width"><main id="panel"></main>
      <script type="module">
       import {addJudithLedgerControls} from '/judith-bank-ledger-review.mjs';
       const db={from(table){
        let q={};
        for(const m of ['select','eq','neq','gte','lte','order'])q[m]=()=>q;
        q.range=async()=>{await window.recordLedgerCompare();return {data:[]}};
        q.upsert=rows=>({select:async()=>{await window.recordLedgerWrite(table,rows);return {data:rows.map(r=>({fingerprint:r.fingerprint}))}}});
        return q;
       }};
       const rows=[{booking_date:'2026-12-31',value_date:'2027-01-02',amount_cents:4200,payee:'Muster 1',description:'Rechnung 125123456'},
       {booking_date:'2027-01-02',value_date:'2027-01-02',amount_cents:-1500,payee:'Muster 2',description:''}];
       addJudithLedgerControls({panel:document.querySelector('#panel'),statement:{account:'Raika',firstDate:'2026-12-31',lastDate:'2027-01-02',rows},db,access:()=>true,formatAmount:String});
      </script>`});
  });
  await page.goto(secure+'/fixture');
  const save=page.getByRole('button',{name:'Eindeutig neue Bankbewegungen speichern'});
  await expect(save).toBeHidden();
  await page.getByRole('button',{name:'Übernahme vorbereiten'}).click();
  await expect(page.getByRole('status')).toContainText('2 eindeutig neu');
  expect(writes).toBe(0);
  expect(compared).toBe(2);
  await save.click();
  await expect(page.getByRole('status')).toContainText('2 Bankbewegungen im privaten Judith-Register gespeichert');
  await expect(save).toBeHidden();
  expect(compared).toBe(4);
  expect(writes).toBe(1);
});

test('@smoke Friedrich dashboard shows the average for matching gross POS sales and receipts', async ({page}) => {
  await page.route(origin+'/overview-fixture', route => route.fulfill({ contentType:'text/html', body:`
    <!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width">
    <input id="homeMonth" value="2026-12"><div id="homeCards"></div>
    <script type="module">
      import {renderBusinessOverview} from '/business-overview.js';
      const sales=[
        {closing_date:'2026-12-01',gross_amount:1000,receipt_count:50},
        {closing_date:'2026-12-02',gross_amount:2000,receipt_count:100},
        {closing_date:'2026-12-03',gross_amount:1390,receipt_count:76},
        {closing_date:'2026-12-04',gross_amount:2000,receipt_count:100},
      ];
      window.paint = (scenario='complete') => {
        const rows=structuredClone(sales);
        const invoices=scenario==='invoice'?[{service_date:'2026-12-04',gross_total:700,net_total:600}]:[];
        if(scenario==='missing') rows[3].receipt_count=null;
        if(scenario==='zero') rows.forEach(row=>row.receipt_count=0);
        const db={from(table){
          const q={};
          for(const method of ['select','eq','gte','lt','in']) q[method]=()=>q;
          q.maybeSingle=async()=>({data:null});
          q.then=(resolve,reject)=>Promise.resolve({data:table==='bonit_daily_closings'?rows:table==='sales_invoices'?invoices:[]}).then(resolve,reject);
          return q;
        }};
        return renderBusinessOverview(db,[{business_id:'friedrich-fixture',businesses:{name:'Das Friedrich'}}],'2026-12',document.querySelector('#homeCards'),()=>{});
      };
      await window.paint();
    </script>` }));
  await page.goto(origin+'/overview-fixture');
  const card=page.getByRole('button').filter({has:page.getByRole('heading',{name:'Das Friedrich',exact:true})});
  const ticket=card.locator('.homeMetric').filter({has:page.getByText('Ø Bon',{exact:true})});
  await expect(ticket.locator('strong')).toContainText('19,60');
  await expect(ticket.getByRole('progressbar')).toHaveAttribute('aria-valuenow','89');
  await expect(card.getByText('326',{exact:true})).toBeVisible();
  await page.evaluate(()=>window.paint('invoice'));
  await expect(ticket.locator('strong')).toContainText('19,60');
  for(const scenario of ['missing','zero']){
    await page.evaluate(s=>window.paint(s),scenario);
    await expect(ticket.locator('strong')).toHaveText('–');
    await expect(ticket.getByRole('progressbar')).not.toHaveAttribute('aria-valuenow');
  }
});

test('@smoke Friedrich headline average uses recorded BONit receipts for the selected month only',async({page})=>{
  const html=await readFile(new URL('../../../index.html',import.meta.url),'utf8');
  expect(html).toContain('bonitReceiptAverage(bonit,selectedMonth)');
  const metrics=html.slice(html.indexOf('function monthText(){'),html.indexOf('let gpLatest=null;'));
  const fid='6a5484d1-daf6-4263-897d-24cdf536aa29';
  await page.setContent('<div id="app" data-kpi-business="'+fid+'"><input id="month" type="month" value="2026-12"><div id="gpMockupMetrics"></div></div>');
  await page.addScriptTag({content:`const el=id=>document.getElementById(id);
    const fmtEUR=n=>typeof n==='number'&&Number.isFinite(n)?new Intl.NumberFormat('de-AT',{style:'currency',currency:'EUR'}).format(n):'—';
    let gpLatest=null;${metrics}
    window.runMetrics=(report)=>{gpLatest=report;updateMetrics();};`});
  const result=bonitReceiptAverage([
    {closing_date:'2026-12-01',gross_amount:'1940.20',receipt_count:90},
    {closing_date:'2026-12-02',gross_amount:'13540',receipt_count:610},
  ],'2026-12');
  await page.evaluate(report=>window.runMetrics(report),{month:'2026-12',businessId:fid,friedrichBonitAverage:result,paid:null,paidGross:null,invoiceGross:9999});
  const tile=page.locator('.gp-metric').filter({hasText:'Ø Bon'});
  await expect(tile).toContainText('22,11');
  await expect(tile).toContainText('700 BONit-Bons');
  await page.locator('#month').fill('2026-11');
  await page.evaluate(report=>window.runMetrics(report),{month:'2026-12',businessId:fid,friedrichBonitAverage:result});
  await expect(tile).toContainText('—');
  await page.locator('#month').fill('2026-12');
  await page.evaluate(({fid,result})=>{
    document.getElementById('app').dataset.kpiBusiness='other-business';
    window.runMetrics({month:'2026-12',businessId:fid,friedrichBonitAverage:result,paid:700,paidGross:15480.20});
  },{fid,result});
  await expect(tile).toContainText('—');
});

test('@smoke Friedrich headline cost shows recipe cost or a clear missing-data explanation',async({page})=>{
  const html=await readFile(new URL('../../../index.html',import.meta.url),'utf8');
  expect(html).toContain('calculatedFriedrichCost({sales:articles,closings:bonit,costs:articleCosts.data,month:selectedMonth})');
  const metrics=html.slice(html.indexOf('function monthText(){'),html.indexOf('let gpLatest=null;'));
  const fid='6a5484d1-daf6-4263-897d-24cdf536aa29';
  await page.setContent('<div id="app" data-kpi-business="'+fid+'"><input id="month" type="month" value="2026-12"><div id="gpMockupMetrics"></div></div>');
  await page.addScriptTag({content:`const el=id=>document.getElementById(id); const fmtEUR=n=>typeof n==='number'&&Number.isFinite(n)?String(n):'—';
    let gpLatest=null;${metrics}
    window.runMetrics=(report)=>{gpLatest=report;updateMetrics();};`});
  const data={month:'2026-12',sales:[{closing_date:'2026-12-01',article_name:'Lachs-Baguette',quantity:4,gross_amount:48}],
    closings:[{closing_date:'2026-12-01',gross_amount:48,net_amount:40}],costs:[]};
  const tile=page.locator('.gp-metric').filter({hasText:'Kalkulatorischer Wareneinsatz'});
  const render=async result=>page.evaluate(report=>window.runMetrics(report),{month:'2026-12',businessId:fid,friedrichCalculatedCost:result,purchasePercent:4.9});
  await render(calculatedFriedrichCost(data));
  await expect(tile).toContainText('Rezeptkosten fehlen');
  await expect(tile).not.toContainText('4,9');
  await render(calculatedFriedrichCost({...data,costs:[{article_name:'Lachs-Baguette',cost_net:2.40}]}));
  await expect(tile).toContainText('24,0');
  await expect(tile).toContainText('Verkäufe × Rezeptkosten');
});

test('@smoke Social Studio checks German content locally on each business entry', async ({page})=>{
  const httpRequests=[];
  page.on('request', r=>httpRequests.push(r.url()));
  await page.goto(origin+'/social-studio/index.html?konto=judith');
  await expect(page.getByText('Judith und die Torten · @judithunddietorten')).toBeVisible();
  await expect(page.locator('#editorial-checks input')).toHaveCount(8);
  await page.locator('#editorial-0').check();
  await expect(page.locator('#editorial-result')).toContainText('1 von 8');
  await page.getByLabel('Thema',{exact:true}).fill('Punschkrapferl in Baden');
  await page.getByRole('button',{name:'Drei Einstiege vorschlagen'}).click();
  await expect(page.locator('#hooks button')).toHaveCount(3);
  await page.locator('#hooks button').first().click();
  await expect(page.locator('#hook-result')).toContainText('Text-Check');
  await page.locator('#hook-library-details summary').click();
  await expect(page.locator('#hook-library button')).toHaveCount(26);
  await expect(page.locator('#hook-result')).toContainText('Glaubwürdigkeit');
  await page.getByLabel('Text für dein Reel').fill('Punschkrapferl in Baden – welche Sorte magst du?');
  await page.getByRole('button',{name:'Text prüfen'}).click();
  await expect(page.locator('#caption-result')).toContainText('Vorschau der ersten 125 Zeichen');
  await page.locator('#competitors').fill('A;10000;2000;1000;3000');
  await page.getByRole('button',{name:'Vergleichen'}).click();
  await expect(page.locator('#compare-result')).toContainText('5× typisch');
  await page.locator('#profile-0').check();
  await expect(page.locator('#profile-result')).toHaveText('10 von 100 Punkten geprüft');
  await expect(page.locator('#week-Mo')).toHaveValue(/Torte/);
  await page.getByRole('button',{name:'Antwort vorbereiten'}).click();
  await expect(page.locator('#reply-output')).toHaveValue(/prüfen/);
  page.once('dialog',d=>d.accept());
  await page.getByLabel('Konto',{exact:true}).selectOption('friedrich');
  await expect(page.locator('#account')).toContainText('@_dasfriedrich');
  await expect(page.locator('#editorial-result')).toContainText('0 von 8');
  await expect(page.locator('#topic')).toHaveValue('');
  await expect(page.locator('#profile-result')).toHaveText('0 von 100 Punkten geprüft');
  await expect(page.locator('#week-Mo')).toHaveValue(/Brötchen/);
  page.once('dialog',d=>d.accept());
  await page.getByLabel('Konto',{exact:true}).selectOption('markus');
  await expect(page.locator('#account')).toContainText('@mrschwanberg');
  await page.getByLabel('Serienformat unter Markus').selectOption('retro');
  await page.getByLabel('Thema',{exact:true}).fill('Martin und Sabine');
  await page.getByRole('button',{name:'Drei Einstiege vorschlagen'}).click();
  await expect(page.locator('#hooks button').first()).toContainText('Martin und Sabine');
  expect(httpRequests.every(r=>r.startsWith(origin))).toBe(true);
  for (const [path,k] of [['/facebook-markus/index.html','markus'],['/meta-judith/index.html','judith'],['/meta-friedrich/index.html','friedrich']]) {
    const html=await readFile(root+path.slice(1),'utf8');
    expect(html).toContain('../social-studio/?konto='+k);
  }
});


test('@smoke Social Studio automatically loads owner observations and isolates brands', async ({page})=>{
  await page.addInitScript(()=>localStorage.setItem('sb-sjnwfwcpgwsavygewwzb-auth-token','test-session-marker'));
  await page.route('**/social-studio/measurement-db.mjs',route=>route.fulfill({contentType:'application/javascript',body:`
    export const client={auth:{getSession:async()=>({data:{session:{}}})},from:()=>({select:()=>({eq:(_key,brand)=>({order:()=>({limit:async()=>({data:brand==='judith'?[{brand:'judith',post_id:'TEST-OBS',platform:'TikTok',published_at:'2026-12-25T10:00:00+01:00',measured_at:'2026-12-26T10:00:00+01:00',views:746,goal:'Anfrage',source_label:'Testquelle',duration_seconds:8}]:[{brand:'judith',post_id:'MUST-NOT-LEAK'}],error:null})})})})})};`}));
  await page.goto(origin+'/social-studio/index.html?konto=judith');
  await expect(page.locator('#auto-result')).toContainText('TEST-OBS');
  await expect(page.locator('#auto-result')).toContainText('746');
  await expect(page.locator('#auto-result')).toContainText('unbekannt');
  await expect(page.locator('#auto-status')).toContainText('Testquelle');
  page.once('dialog',d=>d.accept());
  await page.getByLabel('Konto',{exact:true}).selectOption('mira');
  await expect(page.locator('#auto-status')).toContainText('keine bestätigten Messungen');
  await expect(page.locator('#auto-result')).toBeEmpty();
  await page.evaluate(()=>localStorage.removeItem('sb-sjnwfwcpgwsavygewwzb-auth-token'));
  await page.getByRole('button',{name:'Messdaten neu laden'}).click();
  await expect(page.locator('#auto-login')).toBeVisible();
  await expect(page.locator('#auto-result')).toBeEmpty();
});

test('@smoke Social Studio checks direct accounts without posting or switching credentials', async ({page})=>{
  await page.addInitScript(()=>localStorage.setItem('sb-sjnwfwcpgwsavygewwzb-auth-token','test-session-marker'));
  await page.route('**/social-studio/measurement-db.mjs',route=>route.fulfill({contentType:'application/javascript',body:`
    export const client={auth:{getSession:async()=>({data:{session:{access_token:'test-token'}}})},from:()=>({select:()=>({eq:()=>({order:()=>({limit:async()=>({data:[],error:null})})})})})};`}));
  let calls=[];
  await page.route('https://sjnwfwcpgwsavygewwzb.supabase.co/functions/v1/**',async route=>{
    if(route.request().method()==='OPTIONS')return route.fulfill({status:204,headers:{'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'authorization,apikey,content-type','Access-Control-Allow-Methods':'POST,OPTIONS'}});
    calls.push(route.request().url());
    await route.fulfill({status:200,contentType:'application/json',headers:{'Access-Control-Allow-Origin':'*'},body:JSON.stringify({status:'verified'})});
  });
  await page.goto(origin+'/social-studio/index.html?konto=judith');
  await expect(page.locator('#connection-grid')).toContainText('YouTube-Verbindung & privater Upload');
  // Read-only official health checks now run on opening the selected brand.
  await expect(page.locator('#connection-grid [data-state="verified"]')).toHaveCount(2);
  expect([...calls].sort()).toEqual(['https://sjnwfwcpgwsavygewwzb.supabase.co/functions/v1/judith-meta?action=check','https://sjnwfwcpgwsavygewwzb.supabase.co/functions/v1/judith-youtube'].sort());
  await page.locator('[data-connector="youtube"]').click();
  await expect.poll(()=>calls.filter(x=>x.endsWith('/judith-youtube')).length).toBe(2);
  await expect(page.locator('#connection-grid [data-state="verified"]')).toHaveCount(2);
  // An auth change clears previous verified states even when the provider stays healthy.
  await page.evaluate(()=>{localStorage.removeItem('sb-sjnwfwcpgwsavygewwzb-auth-token');window.dispatchEvent(new StorageEvent('storage',{key:'sb-sjnwfwcpgwsavygewwzb-auth-token'}));});
  await expect(page.locator('#connection-grid [data-state="owner"]')).toHaveCount(2);
  page.once('dialog',d=>d.accept());
  await page.getByLabel('Konto',{exact:true}).selectOption('dynastie');
  await expect(page.locator('#connection-grid')).not.toContainText('Direkt beim Anbieter verifiziert');
  await expect(page.locator('#connection-grid')).toContainText('Separater OAuth-Zugang');
  await expect(page.locator('#connection-grid button')).toHaveCount(0);
  expect(calls).toHaveLength(3);
});


test('@smoke Cinema Studio plans private local storyboard without external calls',async({page})=>{
 await page.setViewportSize({width:390,height:844});
 await page.goto(origin+'/social-studio/index.html?konto=friedrich');
 await page.getByRole('link',{name:'Cinema Studio öffnen'}).click();
 await expect(page.getByRole('heading',{name:'Cinema Studio',exact:true})).toBeVisible();
 await expect(page.locator('#brand')).toHaveValue('friedrich');
 await page.locator('#generate').click();
 await expect(page.locator('#status')).toContainText('Bitte');
 await page.locator('#brief').fill('Echte Brötchen und Aperitivo am Grünen Markt');
 await page.locator('#generate').click();
 await expect(page.locator('#shots .shot')).toHaveCount(4);
 await expect(page.locator('#summary')).toContainText('Das Friedrich');
 await expect(page.locator('#master')).toHaveValue(/maximal ein Auftrag/);
 await expect(page.locator('#master')).toHaveValue(/REDAKTIONSSTANDARD/);
 await expect(page.locator('#production-steps li')).toHaveCount(5);
 await expect(page.locator('#master')).toHaveValue(/PREMIUM-WORKFLOW/);
 await expect(page.locator('#master')).toHaveValue(/ANIMATION AB FREIGEGEBENEM STANDBILD/);
 await expect(page.locator('#shots .shot').first().locator('details')).toHaveCount(2);
 await page.locator('#shots .shot').first().locator('summary').first().click();
 await expect(page.locator('#shots .shot').first().locator('pre').first()).toBeVisible();
 await expect(page.locator('#checklist input')).toHaveCount(10);
 await page.locator('#checklist input').first().check();
 await expect(page.locator('#check-status')).toContainText('1 von 10');
 await page.locator('#brand').selectOption('dynastie');
 await expect(page.locator('#result')).toBeHidden();
 await expect(page.locator('#mode')).toHaveValue('fiction');
 await expect(page.locator('#brief')).toHaveValue('');
 await page.locator('#brief').fill('Nora enthüllt ein Familiengeheimnis. Alexander antwortet.');
 await page.locator('#duration').selectOption('15');
 await page.locator('#generate').click();
 await expect(page.locator('#shots .shot')).toHaveCount(3);
 await expect(page.locator('#master')).toHaveValue(/Cliffhanger/);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth)).toBeTruthy();
});


test('@smoke KundenPilot is private when signed out and linked only for Markus', async ({page})=>{
 await page.setViewportSize({width:390,height:844});
 await page.goto(origin+'/social-studio/index.html?konto=markus');
 await expect(page.locator('#kunden-entry')).toBeVisible();
 await page.getByRole('link',{name:'KundenPilot öffnen'}).click();
 await expect(page.getByRole('heading',{name:'KundenPilot',exact:true})).toBeVisible();
 await expect(page.locator('#status')).toContainText('Pilot-Inhaber-Anmeldung');
 await expect(page.locator('#dashboard')).toBeHidden();
 await page.goto(origin+'/social-studio/index.html?konto=judith');
 await expect(page.locator('#kunden-entry')).toBeHidden();
});
test('@smoke KundenPilot checks owner, renders leads and never sends messages',async({page})=>{
 await page.addInitScript(()=>localStorage.setItem('sb-sjnwfwcpgwsavygewwzb-auth-token','test-session-marker'));
 await page.route('**/social-studio/measurement-db.mjs',route=>route.fulfill({contentType:'application/javascript',body:
 "const B='73a12601-2f9c-41cc-abd9-dd5e25c1da4d'; export const client={auth:{getUser:async()=>({data:{user:{id:'test-owner'}}})},from:(table)=>table==='business_members'?{select:()=>({eq:()=>({eq:()=>({maybeSingle:async()=>({data:{role:'owner'}})})})})}:{select:()=>({eq:()=>({order:()=>({limit:async()=>({data:[{id:'one',business_id:B,owner_user_id:'test-owner',company:'Test GmbH',website:'https://example.org/',source_url:'https://example.org/info',observation:'Testbeobachtung',recommendations:'A | B | C',stage:'research',permission:'unknown',package:'none'}]})})})})}};"}));
 await page.goto(origin+'/social-studio/kunden.html');
 await expect(page.locator('#dashboard')).toBeVisible();
 await expect(page.locator('#list')).toContainText('Test GmbH');
 await page.getByRole('button',{name:'Prüfen / bearbeiten'}).click();
 await page.locator('#draft').click();
 await expect(page.locator('#output')).toHaveValue(/Nicht versenden/);
 await page.locator('#permission').selectOption('documented');
 await page.locator('#draft').click();
 await expect(page.locator('#editor-status')).toContainText('Quelle und Datum');
});


test('@smoke Website-Check inbox renders owner-only contact requests and drafts without sending',async({page})=>{
 const calls=[];
 await page.addInitScript(()=>localStorage.setItem('sb-sjnwfwcpgwsavygewwzb-auth-token','test-session-marker'));
 page.on('request',r=>{if(r.method()!=='GET')calls.push(r.url())});
 await page.route('**/social-studio/measurement-db.mjs',route=>route.fulfill({contentType:'application/javascript',body:
 "const B='73a12601-2f9c-41cc-abd9-dd5e25c1da4d'; const req={business_id:B,owner_user_id:'test-owner',company:'Test Anfrage',website:'https://example.org/',contact_email:'office@example.org',consent_at:'2026-12-29T10:00:00Z',status:'draft_ready',report_draft:'Interner Testbericht'}; export const client={auth:{getUser:async()=>({data:{user:{id:'test-owner'}}})},from:(table)=>table==='business_members'?{select:()=>({eq:()=>({eq:()=>({maybeSingle:async()=>({data:{role:'owner'}})})})})}:{select:()=>({eq:()=>({order:()=>({limit:async()=>({data:table==='markus_website_check_requests'?[req,{...req,owner_user_id:'wrong-owner',contact_email:'wrong@example.org'}]:[]})})})})}};"}));
 await page.goto(origin+'/social-studio/kunden.html');
 await expect(page.locator('#requests')).toContainText('office@example.org');
 await expect(page.locator('#requests')).not.toContainText('wrong@example.org');
 await expect(page.getByRole('textbox',{name:'Interner Berichtsentwurf'})).toHaveValue('Interner Testbericht');
 await expect(page.locator('#requests')).toContainText('Keine Werbeeinwilligung');
 const erase=page.getByRole('button',{name:'Anfrage und Kontaktangaben löschen'});
 await expect(erase).toHaveCount(1);
 page.once('dialog',d=>d.dismiss());await erase.click();
 await expect(page.locator('#requests')).toContainText('office@example.org');
 expect(calls).toEqual([]);
});


test('@smoke Campaign Studio makes editable account-specific channel drafts without network writes',async ({page})=>{
  const writes=[],external=[];
  page.on('request',r=>{if(r.method()!=='GET')writes.push(r.url());if(!r.url().startsWith(origin))external.push(r.url())});
  await page.setViewportSize({width:390,height:844});
  await page.goto(origin+'/social-studio/index.html?konto=judith');
  await expect(page.locator('#campaign-dna')).toContainText('Schokoladenbraun');
  await page.locator('#campaign-create').click();
  await expect(page.locator('#campaign-status')).toContainText('Bitte Thema');
  await page.locator('#campaign-topic').fill('Hochzeitstorten-Planer');
  await page.locator('#campaign-facts').fill('Gratis auf unserer Homepage.');
  await page.locator('#campaign-url').fill('javascript:alert(1)');
  await page.locator('#campaign-create').click();
  await expect(page.locator('#campaign-status')).toContainText('HTTPS-Link');
  await page.locator('#campaign-url').fill('https://judithwalli.at/hochzeitstorten-planer/');
  await page.locator('#campaign-create').click();
  await expect(page.locator('#campaign-output textarea')).toHaveCount(9);
  await expect(page.locator('#campaign-draft-website')).toHaveValue(/Meta-Beschreibung/);
  await expect(page.locator('#campaign-draft-facebook')).toHaveValue(/Gratis auf unserer Homepage/);
  await page.locator('#campaign-check-0').check();
  await expect(page.locator('#campaign-review-status')).toContainText('1 von 6');
  await page.locator('#campaign-draft-facebook').fill('Eigenständiger Entwurf');
  await expect(page.locator('#campaign-review-status')).toContainText('0 von 6');
  await page.locator('#campaign-copy').click();
  await expect(page.locator('#campaign-brief')).toHaveValue(/Eigenständiger Entwurf/);
  const local=await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth);
  expect(local).toBe(true);
  page.once('dialog',d=>d.accept());
  await page.getByLabel('Konto',{exact:true}).selectOption('friedrich');
  await expect(page.locator('#campaign-dna')).toContainText('Dunkelgrün');
  await expect(page.locator('#campaign-topic')).toHaveValue('');
  await expect(page.locator('#campaign-output')).toBeEmpty();
  await expect(page.locator('#campaign-brief')).toHaveValue('');
  await page.setViewportSize({width:1280,height:900});
  page.once('dialog',d=>d.accept());
  await page.getByLabel('Konto',{exact:true}).selectOption('markus');
  await page.locator('#campaign-format').selectOption('retro');
  await expect(page.locator('#campaign-dna')).toContainText('Martin und Sabine');
  await page.locator('#campaign-topic').fill('Das Wiedersehen');
  await page.locator('#campaign-facts').fill('Martin trifft Sabine in Baden.');
  await page.locator('#campaign-create').click();
  await expect(page.locator('#campaign-output textarea')).toHaveCount(5);
  await expect(page.locator('#campaign-draft-facebook')).toHaveValue(/Fiktive, KI-generierte Serie/);
  await expect(page.locator('#campaign-draft-google')).toHaveCount(0);
  expect(writes).toEqual([]);expect(external).toEqual([]);
});

test('@smoke Campaign draft content is separate for all brands and never invents measured results',()=>{
  const keys=['markus','judith','friedrich','dynastie','mira','park'];
  const names=new Set();
  for(const key of keys){
    const d=campaignDna(key);names.add(d.name);
    const r=campaignDraft(key,{topic:'Testthema',facts:'Bestätigte Information: Test.',cta:'Informieren'});
    expect(r.error).toBeUndefined();
    expect(r.plan.every(x=>typeof x.text==='string'&&x.text.includes('Test'))).toBeTruthy();
    expect(r.plan.some(x=>x.id==='ad')).toBe(d.website);
    expect(r.plan.find(x=>x.id==='youtube').text).toContain(d.name);
    expect(r.measurement).toContain('Nur bestätigte Messwerte');
  }
  expect(names.size).toBe(6);
  expect(campaignDna('judith','retro').name).toBe('Judith und die Torten');
  expect(campaignDraft('unknown',{topic:'X',facts:'Test'}).error).toBeTruthy();
  expect(campaignDraft('markus',{topic:'X',facts:'Test',url:'http://example.test'}).error).toBeTruthy();
});


test('@smoke Social Studio preflight blocks incomplete drafts and resets evidence after edits/account changes', async ({page})=>{
 await page.goto(origin+'/social-studio/index.html?konto=judith');
 await expect(page.locator('#preflight-status')).toContainText('GESPERRT');
 await page.locator('#preflight-platform').selectOption('Instagram');
 await page.locator('#preflight-account').fill('@judithunddietorten');
 await page.locator('#preflight-format').selectOption('reel');
 await page.locator('#preflight-kind').selectOption('advertising');
 await page.locator('#preflight-hook').fill('Baden: Glück kann man verschenken 🍀');
 await page.locator('#preflight-caption').fill('Eigenwerbung | Glücksbringer in Baden entdecken.');
 await page.locator('#preflight-cta').fill('Vor Ort besuchen');
 await page.locator('#preflight-cta-type').selectOption('offline');
 await page.locator('#preflight-goal').fill('Bestätigte Verkäufe');
 await page.locator('#preflight details').filter({hasText:'SEO / Backlinks'}).locator('summary').click();
 await page.locator('#preflight-backlinks').selectOption('not-applicable');
 for(const id of ['account','facts','rights','disclosure','visual','cta','approval'])await page.locator('#preflight-evidence-'+id).check();
 for(let i=0;i<8;i++)await page.locator('#editorial-'+i).check();
 await expect(page.locator('#preflight-status')).toContainText('VORBEREITET');
 await page.locator('#preflight-export').click();
 const report=JSON.parse(await page.locator('#preflight-json').inputValue());
 expect(report.status).toBe('READY');expect(report.scope.brand).toBe('judith');
 expect(report.measurement.windowsHours).toEqual([24,168]);
 await page.locator('#preflight-caption').fill('Geänderte Inhalte');
 await expect(page.locator('#preflight-evidence-approval')).not.toBeChecked();
 await expect(page.locator('#preflight-status')).toContainText('GESPERRT');
 await expect(page.locator('#preflight-json')).toBeHidden();
 page.once('dialog',d=>d.accept());
 await page.locator('#brand').selectOption('friedrich');
 await expect(page.locator('#preflight-account')).toHaveValue('');
 await expect(page.locator('#preflight-hook')).toHaveValue('');
 await expect(page.locator('#preflight-status')).toContainText('GESPERRT');
});


test('@smoke Social Studio UTM generates safe channel link and resets preflight confirmations', async ({page})=>{
 await page.goto(origin+'/social-studio/index.html?konto=judith');
 await page.locator('#utm-url').fill('https://judithwalli.at/hochzeitstorten-planer/?lang=de#planer');
 await page.locator('#utm-source').selectOption('instagram');
 await page.locator('#utm-campaign').fill('Hochzeitstorten Planer 2027');
 await page.locator('#utm-variant').fill('Hook A');
 await page.locator('#utm-generate').click();
 await expect(page.locator('#utm-result')).toContainText('Link erstellt');
 await expect(page.locator('#utm-output')).toHaveValue('https://judithwalli.at/hochzeitstorten-planer/?lang=de&utm_source=instagram&utm_medium=organic_social&utm_campaign=hochzeitstorten-planer-2027&utm_content=hook-a#planer');
 await page.locator('#preflight-evidence-approval').check();
 await page.locator('#utm-preflight').click();
 await expect(page.locator('#preflight-url')).toHaveValue(/utm_campaign=hochzeitstorten-planer-2027/);
 await expect(page.locator('#preflight-cta-type')).toHaveValue('link');
 await expect(page.locator('#preflight-evidence-approval')).not.toBeChecked();
 await expect(page.locator('#preflight-status')).toContainText('GESPERRT');
 await page.locator('#utm-url').fill('https://judithwalli.at/?utm_source=facebook');
 await expect(page.locator('#utm-output')).toHaveValue('');
 await expect(page.locator('#utm-preflight')).toBeDisabled();
 await page.locator('#utm-generate').click();
 await expect(page.locator('#utm-result')).toContainText('weicht ab');
 page.once('dialog',d=>d.accept());
 await page.locator('#brand').selectOption('friedrich');
 await expect(page.locator('#utm-url')).toHaveValue('');
 await page.locator('#utm-url').fill('https://judithwalli.at/hochzeitstorten-planer/');
 await page.locator('#utm-source').selectOption('google');
 await page.locator('#utm-campaign').fill('Hochzeit 2027');
 await page.locator('#utm-generate').click();
 await expect(page.locator('#utm-result')).toContainText('Partner');
 await page.locator('#utm-partner').check();
 await page.locator('#utm-generate').click();
 await expect(page.locator('#utm-output')).toHaveValue(/utm_medium=organic_local/);
 await expect(page.locator('#utm-result')).toContainText('bestätigte Partnerkampagne');
 await page.locator('#utm-variant').fill('Neues Motiv');
 await expect(page.locator('#utm-partner')).not.toBeChecked();
 await expect(page.locator('#utm-output')).toHaveValue('');
});


test('@smoke Friedrich BONit free receipts keep Werbung and Personal distinct',async ({page})=>{
 const rows=[
  {closing_date:'2026-10-12',z_number:'1111',gross_amount:12,cash_amount:5,card_amount:7,receipt_count:7,printed_payment_lines:[{label:'Werbung',count:2,amount:0},{label:'Personal',count:3,amount:0}],legacy_free:5},
  {closing_date:'2026-10-13',z_number:'1112',gross_amount:24,cash_amount:12,card_amount:12,receipt_count:8,legacy_combined:4},
  {closing_date:'2026-10-14',z_number:'1113',gross_amount:24,cash_amount:12,card_amount:12,receipt_count:8,legacy_zero:1},
  {closing_date:'2026-10-15',z_number:'1114',gross_amount:24,cash_amount:12,card_amount:12,receipt_count:8}
 ];
 await page.route('https://esm.sh/@supabase/supabase-js@2',route=>route.fulfill({
  contentType:'application/javascript',headers:{'Access-Control-Allow-Origin':origin},
  body:`export function createClient(){return {auth:{getSession:async()=>({data:{session:{user:{id:'fixture'}}}})},from(table){const result={data:table==='bonit_daily_closings'?${JSON.stringify(rows)}:[],error:null};const q={then:(r,j)=>Promise.resolve(result).then(r,j)};for(const m of ['select','eq','gte','lt','order','range','limit'])q[m]=()=>q;return q}}}`
 }));
 const errors=[];page.on('pageerror',error=>errors.push(String(error)));
 await page.goto(origin+'/bonit-dashboard.html');
 await page.locator('#tile-nav button[data-view="daily"]').click();
 await expect(page.locator('#free-advertising')).toHaveText('2');
 await expect(page.locator('#free-personnel')).toHaveText('3');
 await expect(page.locator('#free-combined')).toHaveText('4');
 await expect(page.locator('#free-unassigned')).toHaveText('1');
 await expect(page.locator('#free-coverage')).toContainText('3 von 4');
 expect(errors).toEqual([]);
});
