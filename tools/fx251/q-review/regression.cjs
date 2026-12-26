'use strict';
// Run the original pose, brush, damage and input tests against just the Q renderer override.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {createRequire}=require('node:module');
const original=path.resolve(__dirname,'../../op250/ther-test.cjs');
let driver=fs.readFileSync(original,'utf8');
function change(anchor,replacement){
 assert.equal(driver.split(anchor).length,2,anchor);
 driver=driver.replace(anchor,()=>replacement);
}
change("'.local/op250/'","'.local/fx251/'");
change("game=path.resolve(info.game),runtime=","game=path.resolve(info.game),frozen=");
change("assert.equal(W.sha(runtime),fp.runtimeSHA256);","assert.equal(W.sha(frozen),fp.runtimeSHA256);const runtime=patch(frozen);const trialHash=W.sha(runtime);assert.notEqual(trialHash,fp.runtimeSHA256);");
change("'reports/op250/'+tag","'reports/fx251/q-review/qa-'+trialHash.slice(0,10)");
change("task:'OP250-09',tag,device,key,runtimeSHA256:fp.runtimeSHA256,fingerprint:fp,harnessSHA256:W.fileHash(__filename)","task:'FX251-08',preview:true,tag,device,key,runtimeSHA256:trialHash,sourceFingerprint:fp,fixtureSHA256:W.fileHash(__filename),harnessSHA256:W.fileHash(wrapper),qSHA256:W.fileHash(qFile)");
change('const served=page.waitForResponse',String.raw`page.on('console',m=>{if(/VALIDATE_STATUS|Shader Error|GL_INVALID|shader compilation failed/i.test(m.text()))report.errors.push(m.text())});
 await page.route(url,async route=>{
  const response=await route.fetch();
  assert.equal(W.sha(await response.body()),fp.runtimeSHA256);
  await route.fulfill({response,body:runtime,contentType:'application/javascript; charset=utf-8'});
 });
 const served=page.waitForResponse`);
change("assert.equal(report.servedSHA256,fp.runtimeSHA256);","assert.equal(report.servedSHA256,trialHash);");
change(" report.passed=true;"," assert.deepEqual(report.errors,[]); report.passed=true;");
new Function('require','__dirname','__filename','patch','wrapper','qFile',driver)(createRequire(original),path.dirname(original),original,require('./q.cjs').patch,__filename,require.resolve('./q.cjs'));
