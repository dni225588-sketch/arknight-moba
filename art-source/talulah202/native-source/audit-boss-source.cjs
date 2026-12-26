'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const read=n=>JSON.parse(fs.readFileSync(path.join(__dirname,n),'utf8')),sha=b=>crypto.createHash('sha256').update(b).digest('hex');
const p=read('boss-particles/runtime-data.json'),o=read('boss-ordinary/runtime-data.json'),manifest=read('boss-particles/native-assets.json');
const names=['enemy_bsnake_attack_01_hit','enemy_bsnake_attack_01_start_02','enemy_bsnake_attack_01_start_02_reborn'];
assert.deepEqual(Object.keys(p.effects).sort(),names);
assert.deepEqual(Object.keys(o.effects).sort(),names.map(n=>'talulah|'+n));
for(const s of manifest.sources)assert(!/screen_bsnake|projectile_enemy_bsnake/.test(s.file));
assert.equal(manifest.sources.find(s=>s.file==='pkgrps/btl_pfb_fx_enemy_1.ab').sha256,'79ddb3d8a12577856bf8646827037c23ba87537da118b4e12d7f04411165cd29');
let rows=0;for(const values of Object.values(p.effects))for(const r of values){
 rows++;assert.equal(typeof r.nativeCustomData194.useCustomVertexStreams,'boolean');
 assert.match(r.materialNative194.shaderSource.rawObjectSHA256,/^[a-f0-9]{64}$/);
 if(r.mesh)assert(p.meshes[r.mesh]);
 for(const key of [r.tex,...Object.values(r.texenv||{}),...Object.values(r.materialNative194.texenv||{})].filter(Boolean))assert(p.tex[key],'Missing particle texture '+key);
}
assert.equal(rows,19);
let renderers=0,animations=0,bindings=0;for(const e of Object.values(o.effects)){
 const nodes=new Map(e.nodes.map(n=>[n.id,n]));
 for(const r of e.renderers){renderers++;assert(nodes.has(r.node));assert(o.meshes[r.mesh]);assert(o.materials[r.material]);}
 for(const a of e.animations){animations++;assert.equal(a.stopTime,1);assert.equal(a.loop,false);for(const b of a.bindings){bindings++;assert(nodes.has(b.node));}}
}
assert.equal(renderers,8);assert.equal(animations,2);assert.equal(bindings,80);
for(const m of Object.values(o.materials)){assert.match(m.shaderSource.rawObjectSHA256,/^[a-f0-9]{64}$/);for(const t of Object.values(m.texenv))assert(o.tex[t]);}
for(const a of manifest.files){const bytes=fs.readFileSync(path.join(__dirname,'boss-particles/textures',a.file));assert.equal(bytes.length,a.bytes);assert.equal(sha(bytes),a.sha256);}
for(const a of o.assets){const bytes=fs.readFileSync(path.join(__dirname,'boss-ordinary/textures',a.file));assert.equal(bytes.length,a.bytes);assert.equal(sha(bytes),a.sha256);}
const eq=read('boss-shader-equivalence.json');assert.equal(eq.rows.length,2);assert(eq.rows.every(r=>r.compatible&&r.allCurrentDXBCIdentical&&r.stateAndPropertiesIdentical));
const result={passed:true,scope:'Exact three independently allowed ordinary melee source data only; not browser or gameplay acceptance',particleRows:rows,ordinaryRenderers:renderers,originalAnimations:animations,originalBindings:bindings,sourceSharedSHA256:manifest.sources.find(s=>s.file==='pkgrps/btl_pfb_fx_enemy_1.ab').sha256,rejectedBundlesRead:false,files:['boss-particles/runtime-data.json','boss-ordinary/runtime-data.json','boss-shader-equivalence.json'].map(file=>({file,bytes:fs.statSync(path.join(__dirname,file)).size,sha256:sha(fs.readFileSync(path.join(__dirname,file)))}))};
fs.writeFileSync(path.join(__dirname,'boss-source-audit.json'),JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify(result));
