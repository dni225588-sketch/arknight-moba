'use strict';
// Compose the E growth and Q range adapters without reinstalling older modules.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const U=require('./jian186-patch-utils.cjs'),Q=require('../art-source/theresis193/q-range.js'),E=require('../art-source/theresis193/e-shield.js'),M=require('./patch-theresis-shield190.cjs'),HUD=require('./patch-mobile-status193.cjs');
const root=path.resolve(__dirname,'..'),lf=s=>s.replace(/\r\n/g,'\n');
function visual(s){const b='/* THERESIS_VISUALS_20261023_BEGIN */',e='/* THERESIS_VISUALS_20261023_END */',a=U.uniqueIndex(s,b),z=U.uniqueIndex(s,e)+e.length;assert(z>a);return s.slice(a,z);}
function prepare(game=path.join(root,'game')){
 game=path.resolve(game);
 const files={html:path.join(game,'moba_single.html'),manifest:path.join(game,'assets-manifest.json'),config:path.join(game,'lan-config.json'),core:path.join(game,'lan-core.cjs'),author:path.join(root,'heroes/theresis.cjs'),authorVisual:path.join(root,'heroes/theresis-client-visuals.block.js')};
 const before=Object.fromEntries(Object.entries(files).map(([k,p])=>[k,fs.readFileSync(p)]));
 const both=key=>s=>E[key](Q[key](s));
 const old=U.linkedRuntime(before.html.toString()),oldFile=path.join(game,'assets',old),source=fs.readFileSync(oldFile),runtime=Buffer.from(HUD.patchTheresisRuntime(both('patchRuntime')(source.toString()))),hash=U.sha256(runtime),name='runtime-05-'+hash.slice(0,20)+'.js';
 const next={html:Buffer.from(before.html.toString().replaceAll(old,name)),manifest:Buffer.from(M.patchManifest(before.manifest.toString(),old,name,runtime.length)),config:Buffer.from(both('patchConfig')(before.config.toString())),core:Buffer.from(both('patchCore')(before.core.toString())),author:Buffer.from(both('patchAuthor')(before.author.toString())),authorVisual:Buffer.from(both('patchVisualAuthor')(before.authorVisual.toString()))};
 assert.equal(lf(visual(runtime.toString())).trim(),lf(next.authorVisual.toString()).trim(),'Author visuals must reproduce installed runtime');
 for(const[k,patch]of [['core',both('patchCore')],['config',both('patchConfig')],['author',both('patchAuthor')],['authorVisual',both('patchVisualAuthor')]])assert.equal(patch(next[k].toString()),next[k].toString(),k+' idempotence');
 assert.equal(HUD.patchTheresisRuntime(both('patchRuntime')(runtime.toString())),runtime.toString(),'Runtime idempotence');
 const protectedNames=['lan-server.cjs','editor-map.js','PRTS地图编辑器.html','地图工作室说明.txt'];
 const protectedFiles=Object.fromEntries(protectedNames.map(n=>[n,U.sha256(fs.readFileSync(path.join(game,n)))]));
 const report={passed:true,version:'1.9.3',game,beforeRuntime:old,beforeRuntimeSHA256:U.sha256(source),runtime:name,runtimeSHA256:hash,bytes:runtime.length,range:Q.RANGE,fullWidth:Q.WIDTH,previousRange:Q.OLD_RANGE,previousFullWidth:Q.OLD_WIDTH,eShieldRatios:E.RATIOS,assetsUnchanged:true,idempotent:true,protectedFiles};
 const tracked=[...Object.entries(files).map(([k,p])=>[p,before[k]]),[oldFile,source]],changes=[...Object.entries(next).map(([k,b])=>[files[k],b]),[path.join(game,'assets',name),runtime]];
 return{files,before,next,old,oldFile,source,runtime,name,tracked,changes,removals:old===name?[]:[oldFile],report};
}
function run(game,apply=false){const plan=prepare(game);if(apply){assert.equal(path.resolve(plan.report.game).toLowerCase(),path.join(root,'game').toLowerCase(),'Apply only to this checkout');for(const[f,b]of plan.tracked)assert(fs.readFileSync(f).equals(b),'Concurrent source change: '+f);plan.report.changedFiles=U.commitFiles(plan.changes,plan.removals);for(const[n,h]of Object.entries(plan.report.protectedFiles))assert.equal(U.sha256(fs.readFileSync(path.join(root,'game',n))),h,n+' changed');const out=path.join(root,'reports/theresis193-applied.json');fs.mkdirSync(path.dirname(out),{recursive:true});fs.writeFileSync(out,JSON.stringify(plan.report,null,2));}console.log(JSON.stringify({mode:apply?'applied':'check-only',...plan.report}));return plan;}
if(require.main===module)run(process.argv.find(s=>s.startsWith('--game='))?.slice(7),process.argv.includes('--apply'));
module.exports={prepare,run,visual};
