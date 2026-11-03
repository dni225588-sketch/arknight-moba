'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),http=require('node:http'),assert=require('node:assert/strict');
const root='D:/CodexBuild/ark-moba-pr190-ci',stage='D:/CodexBuild/ark-moba-art198',game=stage+'/game',reports=root+'/reports/ai-retreat198';
const read=p=>JSON.parse(fs.readFileSync(p,'utf8').replace(/^\uFEFF/,'')),sha=b=>crypto.createHash('sha256').update(b).digest('hex'),hash=p=>sha(fs.readFileSync(p));
async function main(){
 const c=read(reports+'/composition.json');assert(c.passed&&c.version==='1.9.8');
 for(const [file,key]of [['lan-core.cjs','coreSHA256'],['moba_single.html','htmlSHA256'],['lan-config.json','configSHA256'],['assets-manifest.json','manifestSHA256'],['assets/'+c.runtime,'runtimeSHA256'],['assets/'+c.loader,'loaderSHA256']])assert.equal(hash(game+'/'+file),c[key]);
 const proofs=[];let checks=0;
 for(const file of ['behavior-final.json','edges-final.json','vision.json','compat-ew/summary.json','compat-rest/summary.json']){
  const p=reports+'/'+file,r=read(p);assert(r.passed===true,file);assert(r.sourceUnchanged!==false,file);const runtime=r.runtimeSHA256||r.sourceSHA256||r.before?.hashes?.['assets/'+c.runtime]||r.before?.['assets/'+c.runtime];assert.equal(runtime,c.runtimeSHA256,file+' final runtime');
  const n=Array.isArray(r.checks)?r.checks.length:r.checks;checks+=n;proofs.push({file:p,sha256:hash(p),checks:n});
 }
 assert.equal(checks,219);
 const browserPath='C:/Users/20769/Documents/Codex/ai-retreat198-work/browser-final198/report.json',b=read(browserPath);assert(b.passed&&b.sourceUnchanged);assert.equal(b.before['lan-core.cjs'],c.coreSHA256);assert.equal(b.devices.length,2);
 for(const key of ['errors','consoleErrors','missing'])assert.equal(b[key].length,0);
 const prior=fs.readFileSync(game+'/assets/'+b.runtime,'utf8'),final=fs.readFileSync(game+'/assets/'+c.runtime,'utf8');assert.equal(sha(prior),b.runtimeSha);const oldLabel="uctx.fillText('共享视野 / V',l.x+5,l.y+11);",newLabel="uctx.fillText('共享视野',l.x+5,l.y+11);/* VIEW198_MINIMAP_HINT_REMOVED */";assert.equal(prior.split(oldLabel).length,2);assert.equal(sha(final),sha(prior.replace(oldLabel,newLabel)),'Only retired V label and its source marker changed since real browser run');
 const request=p=>new Promise((resolve,reject)=>http.get('http://127.0.0.1:8988'+p,r=>{const parts=[];r.on('data',v=>parts.push(v));r.on('end',()=>{assert.equal(r.statusCode,200,p);resolve(Buffer.concat(parts));});}).on('error',reject));
 const status=JSON.parse((await request('/api/status')).toString('utf8'));assert.equal(status.build,c.build);
 const served=[];for(const [url,expected]of [['/',c.htmlSHA256],['/assets/'+c.runtime,c.runtimeSHA256],['/assets/'+c.loader,c.loaderSHA256]]){const data=await request(url);assert.equal(sha(data),expected);served.push({url,bytes:data.length,sha256:expected,status:200});}
 const result={passed:true,status:'ready-for-review',createdAt:new Date().toISOString(),version:c.version,build:c.build,game,preview:'http://127.0.0.1:8988/',checks,proofs,runtime:c.runtime,runtimeSHA256:c.runtimeSHA256,coreSHA256:c.coreSHA256,browser:{path:browserPath,sha256:hash(browserPath),devices:b.devices.map(d=>d.profile),passed:true,sourceRuntimeSHA256:b.runtimeSha,finalDifference:'Exact single retired V label removal; AI/core/assets unchanged.',actualAndroidDeviceTested:false},served,retainedAssets:c.preservedAssets,externalDataObjects:c.externalDataObjects,nativePackagesBuilt:false};
 fs.mkdirSync(stage+'/verification',{recursive:true});fs.writeFileSync(stage+'/verification/final-ready198.json',JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify({passed:true,checks,preview:result.preview,runtime:result.runtime,out:stage+'/verification/final-ready198.json'}));
}
main().catch(e=>{console.error(e.stack);process.exitCode=1;});
