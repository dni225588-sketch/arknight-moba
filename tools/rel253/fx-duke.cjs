'use strict';
// Trial Q with observed source buffers and local player E without a substituted runtime.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{createRequire}=require('node:module'),W=require('../workflow.cjs');
process.chdir(path.resolve(__dirname,'../..'));
const c=require('../../.local/rel253/b1.json'),m=JSON.parse(fs.readFileSync(c.source,'utf8'));
const [device,owner]=process.argv.slice(2);
assert(['pc','mobile'].includes(device));assert.equal(m.version,'2.5.3');
const file=path.resolve('tools/combat254/test-duke-browser.cjs');
let s=fs.readFileSync(file,'utf8');
function edit(a,b){assert.equal(s.split(a).length,2,a);s=s.replace(a,()=>b);}
edit("path.resolve(process.argv[2])","path.resolve("+JSON.stringify(c.game)+")");
edit("mobile=process.argv[3]==='mobile'","mobile=process.argv[2]==='mobile'");
edit("'../../reports/combat254/duke',runtimeSHA256.slice(0,12),device,Date.now().toString()","'../../reports/rel253/b1/fx',device+(owner?'-duke-e':'-duke-q')");
edit("fs.mkdirSync(dir,{recursive:true});","assert.equal(runtimeSHA256,'"+m.runtimeSHA256+"');if(fs.existsSync(path.join(dir,'report.json')))assert(!JSON.parse(readEvidence(dir)).passed);fs.mkdirSync(dir,{recursive:true});");
edit("id:'COMBAT254-05'","id:'REL253-02',fixtureSHA256:'"+W.fileHash(file)+"'");
edit("await page.waitForTimeout(900);","await page.waitForTimeout(900);await shot('q-field');");
edit("report.e=await status();","await shot('q-hit');report.e=await status();");
edit("report.end=await status();","report.end=await status();await shot('end');");
edit("report.spawn=await positions();","report.spawn=await positions();await shot('owner-spawn');");
new Function('require','__filename','__dirname','readEvidence',s)(createRequire(file),__filename,__dirname,d=>fs.readFileSync(path.join(d,'report.json'),'utf8'));
