'use strict';
const WORKFLOW_RELEASE_GATE=require('./workflow.cjs').gate({root:require('node:path').resolve(__dirname,'..'),phase:'deploy'});
require('node:assert/strict').equal(WORKFLOW_RELEASE_GATE.version,'2.0.3','Version-specific historical entry cannot run for another candidate');
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),assert=require('node:assert/strict'),os=require('node:os'),{spawnSync}=require('node:child_process'),root=path.resolve(__dirname,'..'),{meta,inventory}=require('./release203-source.cjs').verify(undefined,{maintained:true});
assert.equal(meta.version,WORKFLOW_RELEASE_GATE.version,'Historical source identity differs from approved candidate');assert.equal(meta.runtimeSHA256,WORKFLOW_RELEASE_GATE.runtimeSHA256,'Historical source runtime differs from approved candidate');assert.deepEqual(require('./workflow.cjs').fingerprint(meta),WORKFLOW_RELEASE_GATE.fingerprint,'Historical source fingerprint differs from approved candidate');
const old=require('./release202-source.cjs').verify(),sha=b=>crypto.createHash('sha256').update(b).digest('hex');
const suffix=meta.runtimeSHA256.slice(0,6),stage=path.join(os.homedir(),'AppData/Local/Temp/ark-release203-cloud-20261112-'+suffix),remote='/root/ark-release203-20261112-'+suffix;assert(!fs.existsSync(stage),'Fresh cloud overlay required');fs.mkdirSync(path.join(stage,'overlay/game/assets'),{recursive:true});
require('./workflow.cjs').exportDeployment({root,game:path.join(root,'game'),out:path.join(stage,'workflow')});
const changes=Object.entries(inventory.files).filter(([n,m])=>old.inventory.files[n]?.sha256!==m.sha256);for(const[n,m]of changes){const src=path.join(root,'game',n);assert.equal(sha(fs.readFileSync(src)),m.sha256);fs.copyFileSync(src,path.join(stage,'overlay/game',n));}fs.cpSync(path.join(root,'deploy/network199'),path.join(stage,'deploy/network199'),{recursive:true});fs.writeFileSync(path.join(stage,'source-files.json'),JSON.stringify(inventory,null,2)+'\n');
const removed=Object.keys(old.inventory.files).filter(n=>!Object.hasOwn(inventory.files,n));assert.deepEqual(removed.sort(),['assets/'+old.meta.runtime,'assets/'+old.meta.bootstrap].sort());
const verify=`'use strict';const fs=require('fs'),path=require('path'),assert=require('assert/strict'),crypto=require('crypto'),game=path.resolve(process.argv[2]),inventory=JSON.parse(fs.readFileSync(process.argv[3]));assert(game===${JSON.stringify(remote+'/game')}||game==='/opt/ark-moba/releases/2.0.3');assert.equal(inventory.version,'2.0.3');assert.equal(Object.keys(inventory.files).length,${Object.keys(inventory.files).length});for(const[n,m]of Object.entries(inventory.files)){assert(!path.isAbsolute(n)&&!n.split('/').includes('..'));const p=path.join(game,n);assert(fs.lstatSync(p).isFile()&&!fs.lstatSync(p).isSymbolicLink());const b=fs.readFileSync(p);assert.equal(b.length,m.bytes,n);assert.equal(crypto.createHash('sha256').update(b).digest('hex'),m.sha256,n);}assert.equal(fs.readdirSync(path.join(game,'assets')).length,${meta.assets});assert.equal(JSON.parse(fs.readFileSync(path.join(game,'lan-config.json'))).build,'ark-moba-release-203');console.log(JSON.stringify({passed:true,game,version:'2.0.3',files:${Object.keys(inventory.files).length},assets:${meta.assets},runtimeSHA256:inventory.runtimeSHA256}));\n`;
fs.writeFileSync(path.join(stage,'verify-files.cjs'),verify);const script=`#!/usr/bin/env bash
set -euo pipefail
BASE=${remote}
NODE=/opt/ark-moba/runtime-current/bin/node
[[ $(readlink -f /opt/ark-moba/current) == /opt/ark-moba/releases/2.0.2 ]]
[[ ! -e /opt/ark-moba/releases/2.0.3 && ! -e "$BASE/game" ]]
cp -a /opt/ark-moba/releases/2.0.2 "$BASE/game"
cp -a "$BASE/overlay/game/." "$BASE/game/"
${removed.map(n=>'rm -- "$BASE/game/'+n+'"').join('\n')}
"$NODE" "$BASE/verify-files.cjs" "$BASE/game" "$BASE/source-files.json"
"$NODE" -e 'fetch("http://127.0.0.1:8787/api/lobby").then(r=>r.json()).then(j=>{require("assert/strict").equal(j.rooms.length,0,"Existing room; abort deployment");require("assert/strict").equal(j.stats.onlinePlayers,0);console.log(JSON.stringify({noRoomsBeforeDeployment:true,stats:j.stats}));}).catch(e=>{console.error(e.message);process.exitCode=1;})'
bash "$BASE/deploy/network199/deploy.sh" install "$BASE/game" 2.0.3
"$NODE" "$BASE/verify-files.cjs" /opt/ark-moba/releases/2.0.3 "$BASE/source-files.json"
printf 'CURRENT='
readlink -f /opt/ark-moba/current
printf 'PREVIOUS='
readlink -f /opt/ark-moba/previous
curl -fsS http://127.0.0.1/healthz
printf '\\n'
`;fs.writeFileSync(path.join(stage,'install203.sh'),script);const archive=stage+'.tar.gz',r=spawnSync('tar',['-czf',archive,'-C',stage,'.'],{encoding:'utf8',windowsHide:true});assert.equal(r.status,0,r.stderr);const report={passed:true,version:'2.0.3',stage,remote,archive,archiveSHA256:sha(fs.readFileSync(archive)),archiveBytes:fs.statSync(archive).size,runtimeSHA256:meta.runtimeSHA256,inventorySHA256:sha(fs.readFileSync(path.join(stage,'source-files.json'))),changedFiles:changes.map(([n])=>n),removedPrivateCopyOnly:removed,retainedProductionRelease:'2.0.2'};fs.writeFileSync(path.join(root,'reports/release203/cloud-prepared.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report));
