'use strict';
throw new Error("RETIRED_HISTORICAL_PUBLISHER: This version-specific historical entry is disabled. It must not promote game, deliver files, or rewrite published release records. Use the current isolated candidate and docs/workflow.md; historical source remains for audit.");
// Promote a verified manifest-only candidate; preserve old entrypoints by rename.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const root=fs.realpathSync(path.resolve(__dirname,'..')),game=path.join(root,'game'),stage=path.join(root,'.local/release201-adoption/game'),proof=require('./release201-source.cjs'),sha=b=>crypto.createHash('sha256').update(b).digest('hex');
const frozen=proof.verify(stage),old=JSON.parse(fs.readFileSync(path.join(game,'lan-config.json')));assert.equal(old.version,'2.0.1','Initial 200 promotion uses the separately verified baseline move');
for(const p of [game,stage,path.join(game,'assets'),path.join(stage,'assets')]){assert(fs.realpathSync(p).startsWith(root+path.sep));assert(!fs.lstatSync(p).isSymbolicLink());}
const manifest=JSON.parse(fs.readFileSync(path.join(stage,'assets-manifest.json'))),saved=path.join(root,'.local/release201-superseded-entrypoints');fs.mkdirSync(saved,{recursive:true});
for(const[n,m]of Object.entries(manifest)){const src=path.join(stage,'assets',n),dst=path.join(game,'assets',n);if(fs.existsSync(dst))assert.equal(sha(fs.readFileSync(dst)),sha(fs.readFileSync(src)),n);else fs.linkSync(src,dst);}
const moved=[];for(const n of fs.readdirSync(path.join(game,'assets'))){if(Object.hasOwn(manifest,n))continue;assert(/^(runtime-05|bootstrap199)-[a-f0-9]+\.js$/.test(n),'Only superseded entrypoints may be archived');const src=path.join(game,'assets',n),dst=path.join(saved,n);assert(!fs.existsSync(dst),'Never overwrite an archived entrypoint');assert.equal(path.dirname(src),path.join(game,'assets'));assert.equal(path.dirname(dst),saved);assert(fs.lstatSync(src).isFile());fs.renameSync(src,dst);moved.push(n);}
for(const n of require('./repository.cjs').rootFiles)fs.copyFileSync(path.join(stage,n),path.join(game,n));
proof.verify(game);require('./release200-source.cjs').verify();
const report={passed:true,game,stage,version:frozen.meta.version,runtime:frozen.meta.runtime,runtimeSHA256:frozen.meta.runtimeSHA256,archivedEntrypoints:moved,keptOriginal200:true};fs.writeFileSync(path.join(root,'reports/release201/game-adoption.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report));
