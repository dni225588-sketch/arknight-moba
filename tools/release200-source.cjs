'use strict';
// Current-source proof. Historical installer inverses remain pinned to 1.9.x.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),sha=x=>crypto.createHash('sha256').update(x).digest('hex');
function verify(game){
 if(!game)game=require('./base200.cjs').resolve();
 const meta=JSON.parse(fs.readFileSync(path.join(root,'docs/releases/2.0.0-source.json'))),read=f=>fs.readFileSync(path.join(game,f));
 const c=JSON.parse(read('lan-config.json')),html=read('moba_single.html').toString(),runtime=read('assets/'+meta.runtime).toString();
 assert.equal(c.version,'2.0.0');assert.equal(c.build,'ark-moba-release-200');assert.equal(meta.version,c.version);assert.equal(meta.build,c.build);
 for(const [name,row]of Object.entries(meta.roots)){const bytes=read(name);assert.equal(bytes.length,row.bytes,name);assert.equal(sha(bytes),row.sha256,name);}
 assert(html.includes('assets/'+meta.runtime)&&html.includes('assets/'+meta.bootstrap));assert.equal(sha(Buffer.from(runtime)),meta.runtimeSHA256);assert.equal(sha(read('lan-core.cjs')),meta.coreSHA256);assert.equal(sha(read('lan-config.json')),meta.configSHA256);
 assert.equal(meta.capability,'talulah202-v1-'+meta.coreSHA256.slice(0,16)+'-'+meta.configSHA256.slice(0,16));assert(runtime.includes(meta.capability));assert(read('lan-server.cjs').toString().includes(meta.capability));
 assert.equal(c.heroes.talulah.implemented,true);assert.equal(c.heroes.talulah.disabled,false);assert.equal(c.heroes.talulah.skills[2].impactRadius,2.05);
 assert.equal(sha(Buffer.from(JSON.stringify(c.map))),meta.mapSHA256);assert.equal(sha(Buffer.from(JSON.stringify(c.solids))),meta.solidsSHA256);
 assert(!runtime.includes('__TALULAH_BATTLE_PREVIEW202')&&!runtime.includes('sandboxEnemy:'));
 return{meta,config:c,runtime,game};
}
if(require.main===module){const x=verify(process.argv.find(v=>v.startsWith('--game='))?.slice(7));console.log(JSON.stringify({passed:true,version:x.meta.version,runtime:x.meta.runtime,assets:x.meta.assets,capability:x.meta.capability}));}
module.exports={verify};
