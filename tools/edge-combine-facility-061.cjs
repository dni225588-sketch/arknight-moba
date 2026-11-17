'use strict';
// Compose independent map-only edits into a new, isolated candidate. No game files are touched.
const fs=require('node:fs'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const folder='reports/sanctuary/',read=name=>JSON.parse(fs.readFileSync(folder+name,'utf8'));
const hash=x=>crypto.createHash('sha256').update(JSON.stringify(x)).digest('hex');
const main=read('edge-facility-last6-candidate-map.json'),mainMeta=read('edge-facility-last6-candidate-manifest.json');
const patch=read('edge-061-grass-candidate-map.json'),patchMeta=read('edge-061-grass-candidate-manifest.json');
const original=JSON.parse(fs.readFileSync('D:/CodexBuild/ark-moba-grass199-native-20261109/game/lan-config.json')).maps17[mainMeta.mapId].map;
assert.equal(hash(original),mainMeta.oldMapHash);assert.equal(hash(original),patchMeta.oldMapHash);
assert.equal(hash(main),mainMeta.newMapHash);assert.equal(hash(patch),patchMeta.newMapHash);
const id='sr-wall-061',a=main.walls23.find(x=>x.id===id),b=patch.walls23.find(x=>x.id===id),o=original.walls23.find(x=>x.id===id);
assert(a&&b&&o);assert.deepEqual(a,o,'061 is already modified in main candidate');
const before=structuredClone(b),expected=structuredClone(o);delete before.points;delete expected.points;assert.deepEqual(before,expected,'061 metadata differs');
const combined=structuredClone(main),wall=combined.walls23.find(x=>x.id===id);wall.points=structuredClone(b.points);
function solids(m){const out=[],seen=new Set;for(const w of m.walls23||[]){if(w.collision===false||w.blocking28===false)continue;for(let i=0;i<w.points.length;i++){const a=w.points[i],b=w.points[(i+1)%w.points.length],n=Math.max(1,Math.ceil(Math.hypot(b.x-a.x,b.z-a.z)/1.1));for(let j=0;j<n;j++){const x=+(a.x+(b.x-a.x)*j/n).toFixed(4),z=+(a.z+(b.z-a.z)*j/n).toFixed(4),k=x+','+z;if(!seen.has(k)){seen.add(k);out.push({x,z,r:.22,sourceWall28:w.id});}}}}return out;}
assert.deepEqual(solids(original),original.solids23);assert.deepEqual(solids(main),main.solids23);assert.deepEqual(solids(patch),patch.solids23);
combined.solids23=solids(combined);combined.solids149j=structuredClone(combined.solids23);
const wallIds=[...new Set([...mainMeta.wallIds,id])],meta={...mainMeta,newMapHash:hash(combined),solidsHash:hash(combined.solids23),wallIds,count:wallIds.length,
 status:'ISOLATED COMPOSITE CANDIDATE; NOT DEPLOYABLE',limitations:'061 visual, grass walkability, network, repeated-map, long-wave and full-map edge checks remain required.',
 parentHashes:{main:mainMeta.newMapHash,wall061:patchMeta.newMapHash}};
fs.writeFileSync(folder+'edge-facility-plus061-candidate-map.json',JSON.stringify(combined));
fs.writeFileSync(folder+'edge-facility-plus061-candidate-manifest.json',JSON.stringify(meta,null,2));
console.log(JSON.stringify({hash:meta.newMapHash,walls:meta.count,solids:meta.solidsHash}));
