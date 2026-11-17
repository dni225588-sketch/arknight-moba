'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const sha=x=>crypto.createHash('sha256').update(x).digest('hex');
function readRelease200Proof(game,proof){
 game=path.resolve(game);proof=path.resolve(proof);const j=JSON.parse(fs.readFileSync(proof,'utf8'));
 assert.equal(j.version,'2.0.0');assert.equal(j.build,'ark-moba-release-200');assert.equal(path.resolve(j.game),game,'frozen release belongs to a different directory');
 assert.equal(j.unchangedCombatCore,true);assert.equal(j.unchangedMap,true);
 for(const [name,meta]of Object.entries(j.rootFiles)){assert.equal(path.basename(name),name);const bytes=fs.readFileSync(path.join(game,name));assert.equal(bytes.length,meta.bytes,'frozen root bytes '+name);assert.equal(sha(bytes),meta.sha256,'frozen root hash '+name);}
 const cfg=JSON.parse(fs.readFileSync(path.join(game,'lan-config.json'),'utf8'));assert.equal(cfg.version,'2.0.0');assert.equal(cfg.build,'ark-moba-release-200');
 const runtime=fs.readFileSync(path.join(game,'assets',j.runtime));assert.equal(sha(runtime),j.runtimeSHA256,'frozen runtime hash');assert.equal(sha(fs.readFileSync(path.join(game,'lan-core.cjs'))),j.coreSHA256);assert.equal(sha(fs.readFileSync(path.join(game,'lan-config.json'))),j.configSHA256);
 assert.equal(j.capability,'talulah202-v1-'+j.coreSHA256.slice(0,16)+'-'+j.configSHA256.slice(0,16));
 return{...j,proof,proofSHA256:sha(fs.readFileSync(proof)),runtimeSHA256:j.runtimeSHA256,checks:{clientCapability:j.capability},battleFingerprint:{coreSHA256:j.coreSHA256,configSHA256:j.configSHA256}};
}
module.exports={readRelease200Proof};
