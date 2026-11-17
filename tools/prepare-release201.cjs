'use strict';
throw new Error("RETIRED_HISTORICAL_PUBLISHER: This version-specific historical entry is disabled. It must not promote game, deliver files, or rewrite published release records. Use the current isolated candidate and docs/workflow.md; historical source remains for audit.");
// Manifest-only hardlinks avoid copying old trial bundles or duplicating large assets.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),sha=b=>crypto.createHash('sha256').update(b).digest('hex'),{rootFiles,inspectGame}=require('./repository.cjs');
const build=JSON.parse(fs.readFileSync(path.join(root,'reports/kaltsit201/build.json'))),source=build.game,stage=path.join(root,'.local/release201-adoption/game');
const manifest=inspectGame(source).manifest;
fs.mkdirSync(path.join(stage,'assets'),{recursive:true});assert(!fs.lstatSync(stage).isSymbolicLink());
for(const n of rootFiles){const b=fs.readFileSync(path.join(source,n));assert.equal(sha(b),build.rootFiles[n].sha256,n);fs.writeFileSync(path.join(stage,n),b);}
let bytes=0;for(const[n,m]of Object.entries(manifest)){const src=path.join(source,'assets',n),dst=path.join(stage,'assets',n),b=fs.readFileSync(src);assert.equal(b.length,m.bytes,n);if(m.sha256)assert.equal(sha(b),m.sha256,n);else if(/^[a-f0-9]{64}\./.test(n))assert.equal(sha(b),n.slice(0,64),n);if(!fs.existsSync(dst))fs.linkSync(src,dst);else assert.equal(sha(fs.readFileSync(dst)),sha(b),n);bytes+=b.length;}
assert.equal(fs.readdirSync(path.join(stage,'assets')).length,Object.keys(manifest).length,'No stale trial bundles');
const meta={schema:1,version:build.version,build:build.build,date:new Date().toISOString().slice(0,10),runtime:build.runtime,runtimeSHA256:build.runtimeSHA256,bootstrap:build.bootstrap,coreSHA256:build.coreSHA256,configSHA256:build.configSHA256,capability:build.capability,roots:build.rootFiles,mapSHA256:build.mapSHA256,solidsSHA256:build.solidsSHA256,assets:Object.keys(manifest).length,assetBytes:bytes,releaseLayers:build.releaseLayers,heroes:build.heroes};
fs.writeFileSync(path.join(root,'docs/releases/2.0.1-source.json'),JSON.stringify(meta,null,2)+'\n');require('./release201-source.cjs').verify(stage);require('./release200-source.cjs').verify();
const report={passed:true,stage,source,manifestOnly:true,...meta};fs.mkdirSync(path.join(root,'reports/release201'),{recursive:true});fs.writeFileSync(path.join(root,'reports/release201/prepared.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify({passed:true,stage,runtime:meta.runtime,assets:meta.assets,assetBytes:bytes}));
