import { expect, test } from '@playwright/test';
import { fileURLToPath } from 'node:url';
import { existsSync } from 'node:fs';

const origin = 'https://app.fixture.invalid';
const root = fileURLToPath(new URL('../../../', import.meta.url));
const mock = `
const Judith = '87889eaf-f865-4e3a-8f9a-cd01db483e0e';
const Friedrich = '6a5484d1-daf6-4263-897d-24cdf536aa29';
const user = {id:'fixture-user'};
const members=[{business_id:Judith,role:'owner',businesses:{name:'Judith und die Torten'}},{business_id:Friedrich,role:'owner',businesses:{name:'Das Friedrich'}}];
const documents=[];
window.uploadFixture={holdReceipts:false, holdReads:0, saved:[]};
function query(table){
 const conditions={};let mode='select', payload, fields='', single=false, limit=0;
 const q=new Proxy({}, {get(_t,key){
  if(key==='then')return (resolve,reject)=>{
   let data=[];
   if(table==='business_members')data=members;
   if(table==='documents'){
    if(mode==='insert'){
     const row={...payload,id:'fixture-document-'+(documents.length+1), created_at:new Date().toISOString()};
     documents.push(row);data=[row];
    }else if(mode==='update'){
     data=documents.filter(row=>Object.keys(conditions).every(k=>row[k]===conditions[k]));
     data.forEach(row=>Object.assign(row,payload));
    }else if(limit===12&&fields.includes('storage_path')){
     if(window.uploadFixture.holdReceipts && conditions.business_id===Judith){window.uploadFixture.holdReads++;return new Promise(()=>{});}
     data=documents.filter(row=>row.business_id===conditions.business_id);
    }
   }
   return Promise.resolve({data:single?(data[0]||null):data,error:null}).then(resolve,reject);
  };
  return (...args)=>{if(key==='eq')conditions[args[0]]=args[1];if(key==='select')fields=args[0];if(key==='single'||key==='maybeSingle')single=true;if(key==='limit')limit=args[0];if(key==='insert'||key==='update'){mode=key;payload=args[0];}return q;};
 }});
 return q;
}
export const createClient=()=>({
 auth:{getSession:async()=>({data:{session:{user,access_token:'fake'}}}),getUser:async()=>({data:{user}}),onAuthStateChange:()=>({}),signOut:async()=>({})},
 from:query,rpc:async()=>({data:[],error:null}),
 storage:{from:()=>({upload:async(path,file)=>{
  window.uploadFixture.saved.push({path,name:file.name});return {};
 },remove:async()=>({})})},
 functions:{invoke:async(name,{body})=>{
  if(name!=='analyze-receipt')return {data:{},error:null};
  return {data:{documents:[{document_type:'monthly_report',date:'2026-11-30',period_start:'2026-11-01',period_end:'2026-11-30',gross_total:120,image_indices:body.images.map((_,i)=>i+1)}]},error:null};
 }},
});
`;
const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAYAAAAICAIAAABVpBlvAAAAEElEQVR4nGNgUHJAR4NBCABpYxJhNAL6rAAAAABJRU5ErkJggg==', 'base64');
const image = name => ({name,mimeType:'image/png',buffer:png});

test.beforeEach(async ({ page }) => {
  await page.route('**/*', async route => {
    const url = new URL(route.request().url());
  if(url.protocol==='blob:'&&url.origin===origin)return route.continue();
    if (url.href === 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm') {
      await route.fulfill({contentType:'text/javascript',headers:{'Access-Control-Allow-Origin':'*'},body:mock});
      return;
    }
    if (url.origin !== origin || !/^\/(?:[\w-]+\/)*[\w.-]+\.(?:html|css|js|mjs)$/.test(url.pathname)) {
      await route.abort();
      return;
    }
    const file = root + url.pathname.slice(1);
    if (existsSync(file)) await route.fulfill({path:file});
    else await route.fulfill({status:404,body:'Not found'});
  });
  await page.goto(origin + '/index.html');
  await switchBusiness(page, 'Judith und die Torten');
});

async function switchBusiness(page, business) {
  await page.locator('#gpHeaderSwitch').getByRole('button',{name:business,exact:true}).click();
  await expect(page.locator('#gpHeaderSwitch [aria-current="page"]')).toHaveText(business);
  await page.locator('#gpUploadShortcut').click();
  await expect(page.locator('#fileQueue')).toBeVisible();
}

test('keeps unsaved photos with their original business', async ({ page }) => {
  await page.locator('#fileInput').setInputFiles(image('nur-judith.png'));
  await expect(page.locator('#fileQueue')).toContainText('1 von 12');
  await switchBusiness(page, 'Das Friedrich');
  await expect(page.locator('#fileQueue')).toContainText('0 von 12');
  await expect(page.locator('#confirmUpload')).toBeDisabled();
  await switchBusiness(page, 'Judith und die Torten');
  await expect(page.locator('#fileQueue')).toContainText('nur-judith.png');
  await expect(page.locator('#confirmUpload')).toBeEnabled();
});

test('switches businesses after a successful upload while receipts are still loading', async ({ page }) => {
  await page.evaluate(() => { window.uploadFixture.holdReceipts = true; });
  await page.locator('#fileInput').setInputFiles(image('erfolg-judith.png'));
  await page.locator('#confirmUpload').click();
  await expect(page.locator('#uploadStatus')).toContainText('Verarbeitung abgeschlossen');
  await page.waitForFunction(() => window.uploadFixture.holdReads > 0);
  await switchBusiness(page, 'Das Friedrich');
  await expect(page.locator('#fileQueue')).toContainText('0 von 12');
  await expect(page.locator('#uploadStatus')).toHaveText('');
  await expect(page.locator('#uploadReceipts')).not.toContainText('erfolg-judith.png');
  const uploads = await page.evaluate(() => window.uploadFixture.saved);
  expect(uploads.map(upload => upload.name)).toEqual(['erfolg-judith.png']);
});

test('Friedrich Hobex drop is read-only, repeat safe, and not visible in Judith', async ({page}) => {
  await expect(page.locator('#friedrichHobex')).toBeHidden();
  await switchBusiness(page, 'Das Friedrich');
  await expect(page.locator('#friedrichHobex')).toBeVisible();
  await page.route('https://cdnjs.cloudflare.com/ajax/libs/pdf.js/4.10.38/pdf.min.mjs', route => route.fulfill({
    contentType:'text/javascript', headers:{'Access-Control-Allow-Origin':'*'}, body:`
    export const GlobalWorkerOptions={};
    const lines=['Brot & Wasser RA GmbH','Datum: 28.02.2026','Rechnung Nr. DIS2526-999 999','Verarbeitungszeitraum','Disagio Rechnungsbetrag','Total EUR 50,00 10,00 60,00','Gesamt EUR 50,00 10,00 60,00'];
    export function getDocument(){return {promise:Promise.resolve({numPages:1,getPage:async()=>({getTextContent:async()=>({items:lines.map((str,i)=>({str,transform:[1,0,0,1,1,100-i]}))})})}),destroy:async()=>{}}}
    `
  }));
  const file={name:'Rechnung_DIS2526-999 999.pdf',mimeType:'application/pdf',buffer:Buffer.from('%PDF-1.7 fixture')};
  for(let i=0;i<2;i++){
    await page.locator('#fileInput').setInputFiles(file);
    await page.locator('#confirmUpload').click();
    await expect(page.locator('#friedrichHobexResult')).toContainText(/Brutto\s+€\s*60,00/);
    await expect(page.locator('#uploadStatus')).toContainText('1 Hobex-Beleg(e) nur gelesen.');
    await expect(page.locator('#confirmUpload')).toBeDisabled();
  }
  expect(await page.evaluate(()=>window.uploadFixture.saved)).toEqual([]);
  await switchBusiness(page, 'Judith und die Torten');
  await expect(page.locator('#friedrichHobex')).toBeHidden();
  await expect(page.locator('#friedrichHobexResult')).toBeEmpty();
});
