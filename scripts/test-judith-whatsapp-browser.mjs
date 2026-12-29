import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
const source=new URL('../',import.meta.url);
const browser=await chromium.launch({headless:true,executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE});
try{
 for(const width of [390,1280]){
  const page=await browser.newPage({viewport:{width,height:900}});let mutations=[];
  const base='http://localhost:18871';
  await page.route('**/*',async route=>{
   const request=route.request(),u=new URL(request.url());
   if(u.hostname==='esm.sh')return route.fulfill({contentType:'text/javascript',headers:{'Access-Control-Allow-Origin':'*'},body:`export const createClient=()=>({auth:{getSession:async()=>({data:{session:{access_token:'synthetic',user:{email:'test@example.invalid',id:'qa'}}}}),signOut:async()=>{},onAuthStateChange:()=>({data:{subscription:{unsubscribe(){}}}})}});`});
   if(u.hostname==='sjnwfwcpgwsavygewwzb.supabase.co'){
    if(request.method()==='POST'||request.method()==='PATCH'||request.method()==='DELETE')mutations.push({url:u.pathname,body:request.postDataJSON()});
    const body=u.pathname.endsWith('judith-ai-status')?{ok:true,role:'owner',settings:{}}:u.pathname.endsWith('judith-ai-photo-order')?{ok:true,id:'synthetic-test',price_linked:true}:{ok:true,inquiries:[],customers:[],attachments:[],percent:0};
    return route.fulfill({status:request.method()==='OPTIONS'?204:200,contentType:'application/json',headers:{'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'authorization, apikey, content-type, x-client-info, prefer','Access-Control-Allow-Methods':'GET,POST,PATCH,OPTIONS'},body:request.method()==='OPTIONS'?'':JSON.stringify(body)});
   }
   if(u.origin===base&&/^\/(?:[\w-]+\/)*[\w.-]+\.(?:html|css|js|mjs)$/.test(u.pathname)){
    try{return await route.fulfill({body:await readFile(new URL(u.pathname.slice(1),source)),contentType:u.pathname.endsWith('.html')?'text/html':u.pathname.endsWith('.css')?'text/css':'text/javascript'})}catch{}
   }
   return route.abort();
  });
  await page.goto(base+'/judith-ai/postfach.html');
  await page.locator('#app').waitFor({state:'visible'});
  await page.locator('body.jd-nav-mode').waitFor();
  await page.locator('.jd-cards a[href="#judith-photo-order"]').click();
  await page.locator('#judith-photo-order.jd-active-panel').waitFor({state:'visible'});
  await page.locator('#jpo-whatsapp summary').click();
  await page.locator('#jpo-wa-text').fill('Name: Testperson\nTermin: 18.01.2027\nPersonen: 25\nEine Geburtstagstorte');
  await page.locator('#jpo-wa-import').click();
  await page.locator('#jpo-review').waitFor({state:'visible'});
  assert.equal(await page.locator('#jpo-name').inputValue(),'Testperson');
  assert.equal(await page.locator('#jpo-date').inputValue(),'2027-01-18');
  assert.equal(await page.locator('#jpo-price').inputValue(),'');
  assert.match(await page.locator('#jpo-details').inputValue(),/WhatsApp/);
  assert.match(await page.locator('#jpo-wa-reply').inputValue(),/unverbindlichen/);
  assert.equal(mutations.length,0);
  await page.locator('#jpo-wa-text').fill('Name: Andere Person');
  await page.locator('#jpo-wa-import').click();
  assert.match(await page.locator('#jpo-wa-status').innerText(),/nichts überschrieben/);
  assert.equal(await page.locator('#jpo-name').inputValue(),'Testperson');
  page.once('dialog',d=>d.accept());
  await page.locator('#jpo-save-inquiry').click();
  await page.waitForFunction(()=>{const s=document.querySelector('#jpo-status')?.textContent||'';return s.includes('Offene Anfrage gespeichert')||s.startsWith('❌')},{},{timeout:12000}).catch(async e=>{throw Error('Save status: '+await page.locator('#jpo-status').innerText()+'; requests: '+JSON.stringify(mutations.map(m=>m.url))+'; '+e.message)});
  assert.match(await page.locator('#jpo-status').innerText(),/Offene Anfrage gespeichert/);
  await page.locator('#jpo-review').waitFor({state:'hidden'});
  assert.equal(mutations.length,1);
  assert.equal(mutations[0].body.confirmed,false);
  assert.equal(mutations[0].body.action,'save');
  assert.equal(await page.locator('#jpo-wa-reply').inputValue(),'');
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
  console.log('Passed '+width+'px: actual protected entry, local draft, no automatic send, overwrite protection, confirmed open-inquiry save to mocked API.');
  await page.close();
 }
}finally{await browser.close()}
