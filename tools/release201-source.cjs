'use strict';
// Verify current release by immutable bytes, without weakening historical installers.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),sha=b=>crypto.createHash('sha256').update(b).digest('hex');
function verify(game,{allAssets=true}={}){
 if(!game)game=require('./base201.cjs').resolve();
 const meta=JSON.parse(fs.readFileSync(path.join(root,'docs/releases/2.0.1-source.json'))),read=n=>fs.readFileSync(path.join(game,n));
 const config=JSON.parse(read('lan-config.json')),runtime=read('assets/'+meta.runtime).toString(),html=read('moba_single.html').toString();
 assert.equal(config.version,'2.0.1');assert.equal(config.build,'ark-moba-release-201');
 for(const[n,m]of Object.entries(meta.roots)){const b=read(n);assert.equal(b.length,m.bytes,n);assert.equal(sha(b),m.sha256,n);}
 assert.equal(sha(Buffer.from(runtime)),meta.runtimeSHA256);assert.equal(sha(read('lan-core.cjs')),meta.coreSHA256);assert.equal(sha(read('lan-config.json')),meta.configSHA256);
 assert(html.includes('assets/'+meta.runtime)&&html.includes('assets/'+meta.bootstrap));
 assert.equal(meta.capability,'talulah202-v1-'+meta.coreSHA256.slice(0,16)+'-'+meta.configSHA256.slice(0,16));assert(runtime.includes(meta.capability));assert(read('lan-server.cjs').toString().includes(meta.capability));
 assert.equal(config.heroes.kaltsit.implemented,true);assert.equal(config.heroes.talulah.implemented,true);assert.equal(config.heroes.talulah.disabled,false);
 assert.equal(sha(Buffer.from(JSON.stringify(config.map))),meta.mapSHA256);assert.equal(sha(Buffer.from(JSON.stringify(config.solids))),meta.solidsSHA256);
 const layers=['portrait-patch.cjs','talulah-hud-patch.cjs','draft-presentation-patch.cjs','talulah-q-particles-patch.cjs'].map(name=>({name,api:require(path.join(root,'art-source/release201',name))}));
 let plain=runtime;for(const{name,api}of layers.slice().reverse()){const next=api.stripRuntime(plain);assert.notEqual(next,plain,'Installed release fix '+name);plain=next;}
 let rebuilt=plain;for(const{api}of layers)rebuilt=api.patchRuntime(rebuilt);assert.equal(sha(Buffer.from(rebuilt)),meta.runtimeSHA256,'All installed fixes must reproduce in maintained layer order');
 const manifest=JSON.parse(read('assets-manifest.json'));assert.equal(Object.keys(manifest).length,meta.assets);let bytes=0;
 if(allAssets)for(const[n,m]of Object.entries(manifest)){const b=read('assets/'+n);assert.equal(b.length,m.bytes,n);if(m.sha256)assert.equal(sha(b),m.sha256,n);else if(/^[a-f0-9]{64}\./.test(n))assert.equal(sha(b),n.slice(0,64),n);bytes+=b.length;}
 if(allAssets)assert.equal(bytes,meta.assetBytes);
 assert(!runtime.includes('__TALULAH_BATTLE_PREVIEW202')&&!runtime.includes('sandboxEnemy:'));
 return{meta,config,runtime,game};
}
if(require.main===module){const x=verify(process.argv.find(v=>v.startsWith('--game='))?.slice(7));console.log(JSON.stringify({passed:true,version:x.meta.version,runtime:x.meta.runtime,assets:x.meta.assets,capability:x.meta.capability}));}
module.exports={verify};
