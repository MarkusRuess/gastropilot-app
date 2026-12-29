// Usage: node social-studio/preflight-runner.mjs < preflight-input.json
// Exit 0 READY, 2 BLOCKED, 3 REVIEW (human resolution), 1 invalid JSON.
import {readFileSync} from 'node:fs';
import {preflight} from './preflight.mjs';
try{
 const input=JSON.parse(readFileSync(0,'utf8'));
 if(!input||typeof input!=='object'||Array.isArray(input))throw new Error('JSON object required');
 const report=preflight(input);
 console.log(JSON.stringify(report,null,2));
 process.exitCode=report.status==='READY'?0:report.status==='REVIEW'?3:2;
}catch{console.error('Ungültiger JSON-Prüfauftrag. Keine Veröffentlichung.');process.exitCode=1;}
