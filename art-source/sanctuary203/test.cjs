'use strict';
const fs=require('fs'),path=require('path'),vm=require('vm'),assert=require('assert/strict'),crypto=require('crypto'),A=require('./index.cjs'),P=require('../talulah202/patch-core.cjs'),sha=s=>crypto.createHash('sha256').update(s).digest('hex');
const game='D:/CodexBuild/ark-moba-grass199-native-20261109/game',html=fs.readFileSync(path.join(game,'moba_single.html'),'utf8'),name=html.match(/runtime-05-[a-f0-9]{20}\.js/)[0],source=fs.readFileSync(path.join(game,'assets',name),'utf8'),map=JSON.parse(fs.readFileSync(path.join(game,'lan-config.json'))).maps17['sanctuary-forest-185'].map;
const out=A.patchRuntime(source);assert.equal(sha(source),A.canonicalSourceSHA256);assert.equal(sha(out),A.canonicalTargetSHA256);new vm.Script(out);
const generated=A.createMap(map);assert.deepEqual(generated,JSON.parse(fs.readFileSync('reports/sanctuary/architecture203-candidate-map.json')));assert.throws(()=>A.createMap(generated));assert.throws(()=>A.patchRuntime(out));
new vm.Script(A.patchRuntime(P.patchRuntime(source)));
console.log(JSON.stringify({passed:true,map:A.spec.targetMapSHA256,wallEdits:A.spec.wallEdits.length,canonicalOutputMatches:true,combinedTalulahSyntax:true,staleOrDuplicateRejected:true}));
