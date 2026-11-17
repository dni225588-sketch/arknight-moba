'use strict';
const WORKFLOW_RELEASE_GATE=require('./workflow.cjs').gate({root:require('node:path').resolve(__dirname,'..'),phase:'deploy'});
require('node:assert/strict').equal(WORKFLOW_RELEASE_GATE.version,'2.0.2','Version-specific historical entry cannot run for another candidate');
// Delta overlay onto an independent 201 copy on the server; never alter live assets.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),assert=require('node:assert/strict'),os=require('node:os'),{spawnSync}=require('node:child_process');
const root=path.resolve(__dirname,'..'),{meta,inventory}=require('./release202-source.cjs').verify(undefined,{maintained:true});
assert.equal(meta.version,WORKFLOW_RELEASE_GATE.version,'Historical source identity differs from approved candidate');assert.equal(meta.runtimeSHA256,WORKFLOW_RELEASE_GATE.runtimeSHA256,'Historical source runtime differs from approved candidate');assert.deepEqual(require('./workflow.cjs').fingerprint(meta),WORKFLOW_RELEASE_GATE.fingerprint,'Historical source fingerprint differs from approved candidate');
const old=JSON.parse(fs.readFileSync(path.join(root,'docs/releases/2.0.1-source.json'))),sha=b=>crypto.createHash('sha256').update(b).digest('hex');
const stage=path.join(os.homedir(),'AppData/Local/Temp/ark-release202-cloud-20261112-44c555'),remote='/root/ark-release202-20261112-44c555';
assert(!fs.existsSync(stage),'Fresh cloud overlay directory required');fs.mkdirSync(path.join(stage,'overlay/game/assets'),{recursive:true});
require('./workflow.cjs').exportDeployment({root,game:path.join(root,'game'),out:path.join(stage,'workflow')});
for(const n of [...require('./repository.cjs').rootFiles,'assets/'+meta.runtime,'assets/'+meta.bootstrap])fs.copyFileSync(path.join(root,'game',n),path.join(stage,'overlay/game',n));
fs.cpSync(path.join(root,'deploy/network199'),path.join(stage,'deploy/network199'),{recursive:true});fs.writeFileSync(path.join(stage,'source-files.json'),JSON.stringify(inventory,null,2)+'\n');
const oldManifest=JSON.parse(fs.readFileSync(path.join(root,'.local/release202-base201/game/assets-manifest.json'))),newManifest=JSON.parse(fs.readFileSync(path.join(root,'game/assets-manifest.json'))),removed=Object.keys(oldManifest).filter(n=>!Object.hasOwn(newManifest,n));assert.deepEqual(removed.sort(),[old.runtime,old.bootstrap].sort());
let verifier=fs.readFileSync(path.join(root,'tools/verify-cloud201-files.cjs'),'utf8').replaceAll('ark-release201-','ark-release202-').replaceAll('2.0.1','2.0.2').replaceAll('ark-moba-release-201','ark-moba-release-202');fs.writeFileSync(path.join(stage,'verify-files.cjs'),verifier);
const script=`#!/usr/bin/env bash
set -euo pipefail
BASE=${remote}
NODE=/opt/ark-moba/runtime-current/bin/node
[[ $(readlink -f /opt/ark-moba/current) == /opt/ark-moba/releases/2.0.1 ]]
[[ ! -e /opt/ark-moba/releases/2.0.2 && ! -e "$BASE/game" ]]
cp -a /opt/ark-moba/releases/2.0.1 "$BASE/game"
cp -a "$BASE/overlay/game/." "$BASE/game/"
${removed.map(n=>'rm -- "$BASE/game/assets/'+n+'"').join('\n')}
"$NODE" "$BASE/verify-files.cjs" "$BASE/game" "$BASE/source-files.json"
"$NODE" -e 'fetch("http://127.0.0.1:8787/api/lobby").then(r=>r.json()).then(j=>{require("assert/strict").equal(j.rooms.length,0,"Do not interrupt existing rooms");require("assert/strict").equal(j.stats.onlinePlayers,0);console.log(JSON.stringify({noRoomsBeforeDeployment:true,stats:j.stats}));}).catch(e=>{console.error(e.message);process.exitCode=1;})'
bash "$BASE/deploy/network199/deploy.sh" install "$BASE/game" 2.0.2
"$NODE" "$BASE/verify-files.cjs" /opt/ark-moba/releases/2.0.2 "$BASE/source-files.json"
printf 'CURRENT='
readlink -f /opt/ark-moba/current
printf 'PREVIOUS='
readlink -f /opt/ark-moba/previous
curl -fsS http://127.0.0.1/healthz
printf '\\n'
`;fs.writeFileSync(path.join(stage,'install202.sh'),script);
const archive=stage+'.tar.gz',r=spawnSync('tar',['-czf',archive,'-C',stage,'.'],{encoding:'utf8',windowsHide:true});assert.equal(r.status,0,r.stderr);
const report={passed:true,version:'2.0.2',stage,remote,archive,archiveSHA256:sha(fs.readFileSync(archive)),archiveBytes:fs.statSync(archive).size,runtimeSHA256:meta.runtimeSHA256,inventorySHA256:sha(fs.readFileSync(path.join(stage,'source-files.json'))),removedPrivateCopyOnly:removed,retainedProductionRelease:'2.0.1'};fs.writeFileSync(path.join(root,'reports/release202/cloud-prepared.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report));
