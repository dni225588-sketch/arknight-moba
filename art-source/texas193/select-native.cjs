'use strict';
// Keep the raw export immutable. Select source objects, never redraw/recolour them.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const dir=__dirname,raw=JSON.parse(fs.readFileSync(path.join(dir,'native-source/native-data.json'))),icons=JSON.parse(fs.readFileSync(path.join(dir,'icons.json')));
const active=r=>r.native?.activeInHierarchy!==false&&r.native?.rendererEnabled!==false&&r.enabled?.emission!==false;
const chosen={
 slash:{source:'texas2_attack_01_start_iteration#1',names:['liang (1)','DG_02','DG_02_02','DG_01','DG_03','guangn_dm (4)']},
 dash:{source:'texas2_skill_02_start_iteration#1',names:['guangn_dm (3)','guangn_dm (2)','liang']},
 dashSecond:{source:'texas2_skill_02_start_02_iteration#1',names:['guangn_dm (3)','guangn_dm (2)','liang']},
 attackHit:{source:'texas2_attack_01_hit',names:['ADD','an','baoshan','baodian','baoci']},
 skillHit:{source:'texas2_skill_01_hit',names:['line_01_add','line_01_ab','lizi_ci','suduxina']},
 sword:{source:'texas2_skill_03_hit_02',names:['suduj','suduxian1','baoshan','baoan','dilieliang','dilie','yanwu_02']},
 vanish:{source:'texas2_skill_03_start',names:['yanwu_02a','yanwu_02','suduxian1']},
 passive:{source:'texas2_buff_01_start',names:['lizi','lizi01']},
 reset:{source:'texas2_buff_02_start',names:['lizi']},
 rainAura:{source:'texas2_skill_03_buff',names:['lizi01','lizi','yan','yan01']}
};
const effects={},textures=new Set(),meshes=new Set(),selection={};
for(const[key,cfg]of Object.entries(chosen)){
 const rows=raw.effects[cfg.source].filter(r=>active(r)&&cfg.names.includes(r.name));assert.equal(rows.length,cfg.names.length,key+' original layers');effects[key]=rows;
 selection[key]={source:cfg.source,skin:cfg.source.includes('iteration#1')?'iteration#1':'base',objects:rows.map(r=>({path:r.path,pathID:r.native.particlePathID,rawObjectSHA256:r.native.rawObjectSHA256}))};
 for(const r of rows){if(r.mesh)meshes.add(r.mesh);if(r.tex)textures.add(r.tex);for(const k of Object.values(r.texenv||{}))if(raw.tex[k])textures.add(k);}
}
const pick=(o,keys)=>Object.fromEntries([...keys].filter(k=>o[k]!==undefined).map(k=>[k,o[k]]));
const db={schemaVersion:1,hero:'texas2',effects,tex:pick(raw.tex,textures),textureSettings:pick(raw.textureSettings||{},textures),meshes:pick(raw.meshes,meshes),alphaFromRGB:(raw.alphaFromRGB||[]).filter(k=>textures.has(k)),icons:['Q','E','R'].map(k=>icons.icons[k].url),selection,provenance:{nativeDataSHA256:crypto.createHash('sha256').update(fs.readFileSync(path.join(dir,'native-source/native-data.json'))).digest('hex'),sources:raw.sources,nativeMeshes:pick(raw.provenance?.meshes||{},meshes),iconsSourceBundleSHA256:icons.sourceBundleSHA256,note:'Base effects plus corresponding iteration#1 native dual-sword meshes supplement base TrailRenderer-only starts, as authorized. Source geometry, semantic UV0, RGBA, shader state and streams retained.'}};
const entityBytes=fs.readFileSync(path.join(dir,'mesh-renderers-source.json')),entities=JSON.parse(entityBytes),entityTextures=new Set(),entityMeshes=new Set(),entityMaterials=new Set();
db.meshSourceSHA256=crypto.createHash('sha256').update(entityBytes).digest('hex');db.meshRenderers={};db.meshMaterials={};db.meshAnimations={};db.meshNodes={};
for(const key of ['dash','dashSecond','sword','vanish','rainAura']){const p=entities.prefabs[key];db.meshRenderers[key]=p.renderers;db.meshNodes[key]=p.nodes;db.meshAnimations[key]={animators:p.animators,clips:{}};for(const a of p.animators)for(const id of a.clips){const c=entities.animationClips[id];db.meshAnimations[key].clips[id]={name:c.name,rawObjectSHA256:c.rawObjectSHA256,decoded:c.decoded};}for(const r of p.renderers){entityMeshes.add(r.mesh);for(const k of r.materials)entityMaterials.add(k);}}
for(const key of entityMaterials){const m=entities.materials[key];db.meshMaterials[key]=m;for(const t of Object.values(m.texenv))if(entities.tex[t])entityTextures.add(t);}
Object.assign(db.meshes,pick(entities.meshes,entityMeshes));Object.assign(db.tex,pick(entities.tex,entityTextures));Object.assign(db.textureSettings,pick(entities.textureSettings,entityTextures));
fs.writeFileSync(path.join(dir,'native-selected.json'),JSON.stringify(db));
const meta=JSON.parse(fs.readFileSync(path.join(dir,'native-source/native-assets.json'))),wanted=new Set([...Object.values(db.tex),...db.icons].map(p=>path.basename(p))),files=[...new Map([...meta.files,...Object.values(icons.icons),...entities.assets].filter(f=>wanted.has(f.file)).map(f=>[f.file,f])).values()];assert.equal(new Set(files.map(f=>f.file)).size,wanted.size);
fs.writeFileSync(path.join(dir,'native-assets.json'),JSON.stringify({schemaVersion:1,hero:'texas2',files},null,2)+'\n');
console.log(JSON.stringify({effects:Object.keys(effects).length,layers:Object.values(effects).flat().length,textures:Object.keys(db.tex).length,meshes:Object.keys(db.meshes).length,bytes:files.reduce((n,f)=>n+f.bytes,0)}));
