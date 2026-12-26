import { test, expect } from '@playwright/test';
import { captureVisualReview } from '../visual-review.mjs';

test('visual review measures synthetic mobile/desktop fixture and writes screenshots', async ({page,isMobile},testInfo)=>{
  await page.route('https://judithwalli.at/',r=>r.fulfill({status:200,contentType:'text/html',body:`<!doctype html><meta name="viewport" content="width=device-width, initial-scale=1"><html lang="de"><style>body{margin:0}p{font-size:10px}img{display:block;width:80px;height:80px}button{width:160px;height:44px}#cart{position:fixed;left:45px;top:125px;width:160px;height:55px;z-index:99;background:white}main{min-height:1800px}</style><main><h1>Hochwertige Torten</h1><p>Beispieltext für die Messung der kleinen Schrift.</p><img width="80" height="80" alt="Defektes Foto" src="/broken.png"><button style="position:absolute;top:130px;left:45px">Jetzt bestellen</button><div id="cart">Test Overlay</div></main></html>`}));
  await page.route('https://judithwalli.at/broken.png',r=>r.fulfill({status:404,body:''}));
  await page.goto('https://judithwalli.at/');
  await page.waitForFunction(()=>{const img=document.querySelector('img');return img?.complete&&img.naturalWidth===0;});
  const report=await captureVisualReview(page,{name:'judith',project:testInfo.project.name,mobile:isMobile,output:testInfo.outputPath('visual-fixture')});
  expect(report.first.h1Count).toBe(1);
  expect(report.first.brokenImages).toBe(1);
  expect(report.first.occludedActions).toBe(1);
  expect(report.first.smallText).toBeGreaterThan(0);
  expect(report.manualPremiumReview.status).toBe('ausstehend');
  expect(report.screenshots).toHaveLength(2);
});
