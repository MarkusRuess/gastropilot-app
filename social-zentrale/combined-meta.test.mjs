import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync as read} from 'node:fs';
const get = p => read(new URL(p,import.meta.url),'utf8');

test('combined entry point has unique controls, matching app modules and current cache version', () => {
  const html = get('index.html');
  for(const id of ['connectMeta','connectMetaIg','markusInstagram','markusIgConnect','markusIgStatus']){
    assert.equal(html.split(' id="'+id+'"').length,2,id);
  }
  assert.equal(get('app.mjs'),get('app.js'));
  const v=html.match(/app\.js\?v=(\d+)/)?.[1];
  assert(v && get('sw.js').includes('gastropilot-social-shell-v'+v+'"'));
  assert.equal(get('rss-ingest.mjs'),get('../supabase/functions/social-zentrale/rss-ingest.mjs'));
});

test('each integration keeps its separate callback and endpoints', () => {
  const js = get('app.mjs');
  assert.match(js,/action\.startsWith\("markus_instagram_"\)\?MARKUS_API_URL:API_URL/);
  const marker=js.indexOf('pending.provider==="markus_instagram"');
  assert(marker>0);
  assert.match(js.slice(marker),/markus_instagram_finish[\s\S]*?return;[\s\S]*?meta_finish[\s\S]*?platform:pending\.platform/);
  assert.match(js,/state\.business===friedrichMetaBusiness/);
  assert.match(js,/isMarkusWorkspace\(\).*ch\.display_name==="@mrschwanberg"/);
  assert.doesNotMatch(js,/^(<<<<<<<|=======|>>>>>>>)/m);
});
