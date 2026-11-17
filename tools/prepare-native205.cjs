'use strict';
// Prepare auditable native copies only. This does not compile, sign, deliver,
// deploy, alter game/, or change published 2.0.3 native inputs.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const ROOT=path.resolve(__dirname,'..'),A=require('../art-source/release205/native-identity.cjs');
const hash=b=>crypto.createHash('sha256').update(b).digest('hex');
function prepare(out=path.join(ROOT,'.local/release205/native-b2')){
 out=path.resolve(out);assert(!fs.existsSync(out),'Fresh native output required');
 const relative=path.relative(ROOT,out);assert(relative&&!relative.startsWith('..')&&!path.isAbsolute(relative),'Native stage must remain inside the repository');
 assert(relative.replaceAll('\\','/').startsWith('.local/'),'Use an isolated .local native stage');
 const manifest=JSON.parse(fs.readFileSync(path.join(ROOT,'art-source/release204/native-base203.json'))),files={};
 assert.equal(manifest.version,'2.0.3');
 // Validate every historical byte before creating the new stage.
 for(const[n,m]of Object.entries(manifest.files)){const f=path.join(ROOT,n);assert(fs.lstatSync(f).isFile()&&!fs.lstatSync(f).isSymbolicLink());const b=fs.readFileSync(f);assert.equal(b.length,m.bytes,n);assert.equal(hash(b),m.sha256,'Frozen native 2.0.3 input changed: '+n);}
 fs.mkdirSync(out,{recursive:true});
 for(const[n,m]of Object.entries(manifest.files)){
  assert(n.startsWith('native/'));const name=n.slice(7),before=fs.readFileSync(path.join(ROOT,n)),after=A.patchFile(name,before);
  assert(A.stripFile(name,after).equals(before),'Native adapter is not exactly reversible: '+n);
  const f=path.join(out,name);fs.mkdirSync(path.dirname(f),{recursive:true});fs.writeFileSync(f,after);
  files[name]={bytes:after.length,sha256:hash(after),sourceSHA256:m.sha256,identityChanged:!after.equals(before)};
 }
 const report={schema:1,passed:true,task:'RELEASE-205',version:'2.0.5',nativeVersion:'2.0.5.0',versionCode:2000500,stage:out,sourceManifestSHA256:hash(fs.readFileSync(path.join(ROOT,'art-source/release204/native-base203.json'))),adapterSHA256:hash(fs.readFileSync(path.join(ROOT,'art-source/release205/native-identity.cjs'))),files,originalNativeUnchanged:true,exactReverse:true,compiled:false,signed:false,delivered:false};
 fs.writeFileSync(path.join(out,'native205-preparation.json'),JSON.stringify(report,null,2)+'\n');
 return report;
}
if(require.main===module){const out=process.argv.find(v=>v.startsWith('--out='))?.slice(6);const r=prepare(out);console.log(JSON.stringify({passed:r.passed,stage:r.stage,files:Object.keys(r.files).length,version:r.version,compiled:false}));}
module.exports={prepare};
