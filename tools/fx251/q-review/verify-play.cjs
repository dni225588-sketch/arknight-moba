'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {createRequire}=require('node:module'),W=require('../../workflow.cjs');
process.chdir(path.resolve(__dirname,'../../..'));
const original=path.resolve('tools/op250/ther-test.cjs'),[name,device]=process.argv.slice(2);
assert(/^[a-f0-9]{14}$/.test(name)&&['pc','mobile'].includes(device));
const folder='.local/fx251/ther-'+name,p=folder+'/review.json',m=JSON.parse(fs.readFileSync(p,'utf8'));
assert.equal(m.preview,true);assert.equal(W.fileHash(m.base),m.baseSHA256);
for(const [file,h] of Object.entries(m.sourceBuildInputs))assert.equal(W.fileHash(file),h,file);
let driver=fs.readFileSync(original,'utf8');
function edit(from,to){assert.equal(driver.split(from).length,2,from);driver=driver.replace(from,()=>to);}
edit('process.argv.slice(2)',"['b2',process.argv[3]]");
edit("json('.local/op250/'+tag+'.json')","({game:review.game,source:proof,sourceSHA256:W.fileHash(proof),fingerprint:{runtimeSHA256:review.runtimeSHA256}})");
edit("'reports/op250/'+tag","'reports/fx251/q-review/play-'+name");
edit("task:'OP250-09'","task:'FX251-09',preview:true,reviewHash:W.fileHash(proof),wrapper:W.fileHash(wrapper)");
edit("const served=page.waitForResponse","page.on('console',m=>{if(/VALIDATE_STATUS|Shader Error|GL_INVALID|shader compilation failed/i.test(m.text()))report.errors.push(m.text())});const served=page.waitForResponse");
edit(" report.passed=true;"," assert.deepEqual(report.errors,[]);report.passed=true;");
new Function('require','__dirname','__filename','name','wrapper','review','proof',driver)(createRequire(original),path.dirname(original),original,name,__filename,m,p);
