'use strict';
// Deterministic stage selection from verified native rows. No game files written.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const root=__dirname,data=JSON.parse(fs.readFileSync(path.join(root,'native-data.json'),'utf8')),sha=b=>crypto.createHash('sha256').update(b).digest('hex');
const emitting=r=>r.native.activeInHierarchy&&r.native.rendererEnabled&&r.enabled.emission&&r.tex&&(r.rate>0||(r.bursts||[]).some(b=>b.n>0&&(b.prob??1)>0));
const rows=name=>{assert(data.effects[name],name);return data.effects[name].filter(emitting);};
const phases={
 qSweep:rows('blkkgt_skill_01_start_02').filter(r=>!r.path.match(/\/r\/dg_2 \([12]\)\//)&&!/^trail_[123]$/.test(r.name)),
 eHorizontal:rows('blkkgt_skill_02_start_04_h'),
 eVertical:rows('blkkgt_skill_02_start_04_v'),
 rBlink:rows('blkkgt_skill_03_start_01').filter(r=>r.path.includes('/rotation_z/1/')),
 rDetonate:rows('blkkgt_skill_03_end')
};
const expected={qSweep:14,eHorizontal:18,eVertical:18,rBlink:9,rDetonate:15};
for(const suffix of ['attack_start_01','attack_hit_1','skill_01_start_01','skill_01_hit_01','skill_02_start_01','skill_02_start_05','skill_02_hit_1','skill_02_hit_2','skill_03_start_03','skill_03_hit_1']){
 phases[suffix]=rows('blkkgt_'+suffix);expected[suffix]=phases[suffix].length;assert(phases[suffix].length>0,suffix+' original emitting layers');
}
for(const[k,v]of Object.entries(phases)){assert.equal(v.length,expected[k],k+' exact native selection');assert(v.length<=30);}
// Group 1's offset is zero. Keep the explicit offset rule for future groups;
// callers must not play all thirty delayed groups on every authoritative hit.
const blinkOffset=Math.min(...phases.rBlink.map(r=>r.delay||0));
phases.rBlink=phases.rBlink.map(r=>({...r,delay:Math.max(0,(r.delay||0)-blinkOffset)}));
const effects=Object.fromEntries(Object.entries(phases).map(([k,v])=>[k,v.map(r=>{
 const {materials,native,...row}=r;
 return{...row,native:{particlePathID:native.particlePathID,activeSelf:native.activeSelf,activeInHierarchy:native.activeInHierarchy,rendererEnabled:native.rendererEnabled,rawObjectSHA256:native.rawObjectSHA256,meshRawObjectSHA256:native.meshRawObjectSHA256,vertexStreams:native.vertexStreams,originalDelay:r.delay||0}};
})]));
// Native Skill_3_Loop is the long intersecting orange slash in the supplied
// battle video; Skill_3_End is the later frame-shaped finisher. Keep three
// original numbered loop groups (27 emitting systems), never all 302 layers.
const rCrossRows=rows('blkkgt_skill_03_start_01').filter(r=>/\/rotation_z\/[123]\//.test(r.path)).map(r=>{const {materials,native,...row}=r;const group=Number(r.path.match(/\/rotation_z\/(\d+)\//)[1]);return{...row,native:{particlePathID:native.particlePathID,activeSelf:native.activeSelf,activeInHierarchy:native.activeInHierarchy,rendererEnabled:native.rendererEnabled,rawObjectSHA256:native.rawObjectSHA256,originalDelay:r.delay||0,loopGroup:group,groupDelayOffset:(group-1)*.1}};});
assert.equal(rCrossRows.length,27,'Exactly three original loop slash groups');
const selection={rCross:[{rows:rCrossRows}]};
const shippedRows=[...Object.values(effects).flat(),...rCrossRows];
const textureNames=new Set(shippedRows.flatMap(r=>[r.tex,...Object.values(r.texenv||{})]).filter(Boolean)),meshNames=new Set(shippedRows.map(r=>r.mesh).filter(Boolean));
const tex=Object.fromEntries([...textureNames].map(n=>{assert(data.tex[n],n);return[n,data.tex[n]];})),meshes=Object.fromEntries([...meshNames].map(n=>{assert(data.meshes[n],n);return[n,data.meshes[n]];}));
for(const[n,m]of Object.entries(meshes)){
 assert.equal(m.v.length,m.uv.length,n+' native UV0 count');
 assert(m.uv.every(v=>v.length===2&&v.every(Number.isFinite)),n+' finite original UV0');
 for(let axis=0;axis<2;axis++){const values=m.uv.map(v=>v[axis]),span=Math.max(...values)-Math.min(...values);assert(span>.00001&&span<16,n+' non-degenerate native UV0 axis '+axis);}
 if(m.color)assert.equal(m.color.length,m.v.length,n+' native vertex colors');
}
const provenance={source:'native-data.json',sha256:sha(fs.readFileSync(path.join(root,'native-data.json'))),rBlinkGroup:1,rBlinkDelayOffset:blinkOffset,phaseCounts:expected,
 qSelection:'Original main sweep plus two blade planes, glow, native circle and smoke; omit extra curved alternates and six trailing icons.',
 runtimeBudget:'Caller caps every layer to 12 instances and strictly owns cancellation/lifetime. Each selected stage has fewer than 30 systems.',
 originalsPreserved:'No texture recolour, alpha invention, mesh reconstruction or generic procedural circles.'};
provenance.materialBlend=Object.fromEntries(Object.values(phases).flat().filter(r=>r.mat&&r.shaderState).map(r=>[r.mat,{shader:r.shader,resolvedNativeShaderState:r.shaderState,originalSavedBlendProperties:r.native.savedBlendProperties,mfltCompatibilityBlend:{_SrcBlend:r.mflt?._SrcBlend,_DstBlend:r.mflt?._DstBlend}}]));
provenance.meshes=Object.fromEntries([...meshNames].map(n=>{assert(data.provenance.meshes[n],n+' original mesh proof');return[n,data.provenance.meshes[n]];}));
const iconMeta=JSON.parse(fs.readFileSync(path.join(root,'icons.json'),'utf8')),icons=['Q','E','R'].map(k=>{assert(iconMeta.icons[k]?.url,k+' original icon');return iconMeta.icons[k].url;});
provenance.icons={source:'icons.json',sourceBundle:iconMeta.sourceBundle,sourceBundleSHA256:iconMeta.sourceBundleSHA256,names:['Q','E','R'].map(k=>iconMeta.icons[k].name)};
const textureSettings=Object.fromEntries([...textureNames].map(n=>{assert(data.textureSettings[n],n+' original sampler');return[n,data.textureSettings[n]];}));
provenance.rCross={groups:[1,2,3],source:'blkkgt_skill_03_start_01',rows:27,originalVideo:'fc23d51eacb594c53e57f7ea15cab224.mp4 at 2.10-3.63s',note:'Long sharp crossing slashes are Loop; frame-shaped End is a separate finisher.'};
const out=path.join(root,'native-selected.json'),result={schemaVersion:1,hero:'jian',effects,selection,tex,textureSettings,meshes,icons,alphaFromRGB:(data.alphaFromRGB||[]).filter(n=>textureNames.has(n)),provenance};
fs.writeFileSync(out,JSON.stringify(result)+'\n');console.log(JSON.stringify({file:out,bytes:fs.statSync(out).size,phaseCounts:expected,textures:textureNames.size,meshes:meshNames.size,sha256:sha(fs.readFileSync(out))}));
