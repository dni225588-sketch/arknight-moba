'use strict';
// Compose two client presentation fixes without reinstalling gameplay or assets.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const U=require('./jian186-patch-utils.cjs'),Q=require('../art-source/theresis192/q-visuals.js'),P=require('../art-source/theresis192/portrait-framing.js');
const root=path.resolve(__dirname,'..'),B='/* THERESIS_VISUALS_20261023_BEGIN */',E='/* THERESIS_VISUALS_20261023_END */';
function visual(s){const a=U.uniqueIndex(s,B),b=U.uniqueIndex(s,E)+E.length;assert(b>a);return s.slice(a,b);}
const lf=s=>s.replace(/\r\n/g,'\n');
function patchRuntime(s){return U.syntax(P.transformRuntime(Q.buildRuntime(s)),'theresis192-runtime.js');}
function undo(s){
 s=lf(s);const q=lf(Q.helpers),marker=P.begin+'\nDEPLOY_FOCAL164.theresis=[72,0,1.4];\n'+P.end;
 assert.equal(s.split(q).length,2,'Exact Q192 helper');assert.equal(s.split(marker).length,2,'Exact portrait192 helper');
 return s.replace('\n'+q,'').replace('nativeScale:qWaveScale192(),','nativeScale:qScale191(),').replace('nativeScale:qReleaseScale192(),','nativeScale:qScale191(),').replace('\n'+marker,'');
}
function prepare(){
 const game=path.join(root,'game'),files={html:path.join(game,'moba_single.html'),manifest:path.join(game,'assets-manifest.json'),author:path.join(root,'heroes/theresis-client-visuals.block.js')};
 const before=Object.fromEntries(Object.entries(files).map(([k,p])=>[k,fs.readFileSync(p)])),old=U.linkedRuntime(before.html.toString()),oldFile=path.join(game,'assets',old),source=fs.readFileSync(oldFile),runtime=Buffer.from(patchRuntime(source.toString())),sha=U.sha256(runtime),name='runtime-05-'+sha.slice(0,20)+'.js';
 const author=Buffer.from(P.transformAuthor(Q.transformVisuals(before.author.toString())));assert.equal(lf(visual(runtime.toString())).trim(),lf(author.toString()).trim(),'Authored visuals reproduce runtime');
 assert.equal(undo(runtime.toString()),source.toString().includes(P.begin)?undo(source.toString()):lf(source.toString()),'Only scoped helper and two visual scale calls change');
 assert.equal(patchRuntime(runtime.toString()),runtime.toString(),'Combined idempotence');
 const protectedNames=['lan-config.json','lan-core.cjs','lan-server.cjs','editor-map.js','PRTS地图编辑器.html','地图工作室说明.txt'],protectedFiles=Object.fromEntries(protectedNames.map(n=>[n,U.sha256(fs.readFileSync(path.join(game,n)))]));
 const manifest=JSON.parse(before.manifest);assert(manifest[old]&&manifest[old].bytes===source.length);const oldInfo=manifest[old];delete manifest[old];manifest[name]={...oldInfo,bytes:runtime.length};
 const next={html:Buffer.from(before.html.toString().replaceAll(old,name)),manifest:Buffer.from(JSON.stringify(manifest)),author};
 const report={passed:true,version:'1.9.2',clientPresentationOnly:true,runtime:name,runtimeSHA256:sha,bytes:runtime.length,beforeRuntime:old,beforeRuntimeSHA256:U.sha256(source),protectedFiles,assetsUnchanged:true,gameplayUnchanged:true,idempotent:true,waveFactor:Q.waveFactor,releaseFactor:Q.releaseFactor,portraitFocal:P.focal};
 const tracked=[...Object.entries(files).map(([k,p])=>[p,before[k]]),[oldFile,source]],changes=[...Object.entries(files).map(([k,p])=>[p,next[k]]),[path.join(game,'assets',name),runtime]],removals=old===name?[]:[oldFile];
 return{files,before,next,old,oldFile,source,runtime,name,tracked,changes,removals,report};
}
function run(apply=false){const plan=prepare();if(apply){for(const[f,b]of plan.tracked)assert(fs.readFileSync(f).equals(b),'Concurrent source change: '+f);plan.report.changedFiles=U.commitFiles(plan.changes,plan.removals);for(const[n,h]of Object.entries(plan.report.protectedFiles))assert.equal(U.sha256(fs.readFileSync(path.join(root,'game',n))),h,'Protected source changed');const p=path.join(root,'reports/theresis192-applied.json');fs.mkdirSync(path.dirname(p),{recursive:true});fs.writeFileSync(p,JSON.stringify(plan.report,null,2));}console.log(JSON.stringify({mode:apply?'applied':'check-only',...plan.report}));return plan;}
if(require.main===module)run(process.argv.includes('--apply'));
module.exports={patchRuntime,undo,visual,prepare,run};
