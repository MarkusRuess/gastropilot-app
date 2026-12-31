import os
from playwright.sync_api import sync_playwright
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
import threading,json
server=ThreadingHTTPServer(('127.0.0.1',0),SimpleHTTPRequestHandler)
threading.Thread(target=server.serve_forever,daemon=True).start()
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.getenv('CHROMIUM'))
 for width in [390,1366]:
  page=b.new_page(viewport={'width':width,'height':850})
  page.set_default_timeout(15000)
  page.once('dialog',lambda d:d.accept())
  page.route('**/*',lambda r:r.continue_() if r.request.url.startswith('http://127.0.0.1:') else r.abort())
  page.on('pageerror',lambda e: print(e))
  page.goto('http://127.0.0.1:%s/'%server.server_port)
  page.select_option('#brand','mira')
  assert page.get_attribute('#cinema-link','href').endswith('konto=mira')
  page.focus('#cinema-link')
  page.keyboard.press('Enter')
  page.wait_for_selector('#mira-cut textarea')
  page.fill('#brief','Gastro-Kalkulation erklären')
  page.click('#generate')
  assert page.is_visible('#result')
  assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
  for ext in ['json','srt']:
   with page.expect_download() as event:page.click('[data-type='+ext+']')
   data=event.value.path().read_text()
   if ext=='json':assert json.loads(data)['shots'][-1]['end']==24
   else:assert '00:00:24,000' in data
  page.locator('#mira-cut textarea').first.fill('privat')
  page.select_option('#brand','markus')
  assert not page.is_visible('#mira-cut')
  page.select_option('#brand','mira')
  assert page.locator('#mira-cut textarea').first.input_value()!='privat'
  print('PASS',width)
  page.close()
 b.close()
