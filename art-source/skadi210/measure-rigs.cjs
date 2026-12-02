'use strict';
// Measure source assets with the project's Spine 3.8 decoder. All coordinates
// are in skeleton units before world scale; the renderer uses Chen as reference.
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const ctx = vm.createContext({console, Uint8Array, Int16Array, Float32Array, ArrayBuffer});
const lib = path.resolve(__dirname, '../talulah202/preview/spine-webgl-3.8.js');
vm.runInContext(fs.readFileSync(lib, 'utf8'), ctx);
const spine = ctx.spine, meta = require('./metadata.json'), metrics = {};

for (const [key, cfg] of Object.entries(meta.models)) {
  const read = field => fs.readFileSync(path.join(__dirname, cfg[field]));
  const image = read('png'), dims = {width:image.readUInt32BE(16), height:image.readUInt32BE(20)};
  const atlas = new spine.TextureAtlas(read('atlas').toString('utf8'), () => ({
    getImage: () => dims, setFilters() {}, setWraps() {}
  }));
  const data = new spine.SkeletonBinary(new spine.AtlasAttachmentLoader(atlas)).readSkeletonData(new Uint8Array(read('skel')));
  const walking = key.includes('Walk');
  const idle = data.findAnimation(walking ? 'Move' : 'Idle');
  assert(idle, key);
  const samples = [];
  for (const t of [0, .2, .4]) {
    const skeleton = new spine.Skeleton(data);
    skeleton.setToSetupPose();
    idle.apply(skeleton, 0, t, false, [], 1, spine.MixBlend.setup, spine.MixDirection.mixIn);
    skeleton.updateWorldTransform();
    let top = -Infinity, bottom = Infinity, left = Infinity, right = -Infinity, feet = Infinity;
    for (const slot of skeleton.slots) {
      const a = slot.attachment, name = slot.data.name;
      if (!a || slot.color.a * (a.color?.a ?? 1) < .01) continue;
      if (!/^F_/.test(name) || /weapon|sword|effect/i.test(name)) continue;
      let xy;
      if (a instanceof spine.MeshAttachment) {
        xy = new Float32Array(a.worldVerticesLength);
        a.computeWorldVertices(slot, 0, xy.length, xy, 0, 2);
      } else if (a instanceof spine.RegionAttachment) {
        xy = new Float32Array(8);
        a.computeWorldVertices(slot.bone, xy, 0, 2);
      } else continue;
      for (let j=0; j<xy.length; j+=2) {
        top=Math.max(top, xy[j+1]); bottom=Math.min(bottom, xy[j+1]);
        left=Math.min(left, xy[j]); right=Math.max(right, xy[j]);
        if (/foot|shoe|boot/.test(name.toLowerCase())) feet=Math.min(feet,xy[j+1]);
      }
    }
    if (Number.isFinite(feet)) bottom = feet;
    const chest = skeleton.findBone('F_Chest') || skeleton.findBone('F_Chest_01');
    const centerX = chest?.worldX ?? (left + right) / 2;
    assert(Number.isFinite(centerX) && top-bottom>20, key + ' visible bounds');
    samples.push({height:top-bottom,bottom,centerX});
  }
  const med = field => samples.map(s=>s[field]).sort((a,b)=>a-b)[1];
  const attack = data.findAnimation('Attack');
  const signal = attack?.timelines.filter(t=>t.events).flatMap(t=>t.events).find(e=>e.data.name==='OnAttack');
  const row = {height:med('height'), bottom:med('bottom'), centerX:med('centerX'),
    animation:idle.name, animations:data.animations.map(a=>a.name), bodySamples:samples,
    attack:attack?.name, duration:attack?.duration, contact:signal?.time};
  if (!walking) {
    assert(signal && data.findAnimation('Die'));
    const pose = new spine.Skeleton(data);
    attack.apply(pose, 0, signal.time, false, [], 1, spine.MixBlend.setup, spine.MixDirection.mixIn);
    pose.updateWorldTransform();
    const anchorName='F_weapon';
    const mount=pose.findBone(anchorName);
    assert(mount && mount.worldY>row.bottom && mount.worldY<row.bottom+row.height, key+' weapon anchor');
    const slot=pose.findSlot('F_Weapon'), sword=slot.attachment;
    assert.equal(sword.name,'C_Weapon');
    assert(!sword.bones && sword instanceof spine.MeshAttachment);
    // C_Weapon is an unweighted 71 x 213 atlas region. Read the visible grip
    // and distal blade tip at their UVs, interpolating across the genuine mesh.
    function mountAt(u,v) {
      const coords=sword.regionUVs, vertices=sword.vertices;
      for (let j=0; j<sword.triangles.length; j+=3) {
        const [a,b,c]=sword.triangles.slice(j,j+3).map(i=>i*2);
        const ux=coords[b]-coords[a], uy=coords[b+1]-coords[a+1];
        const vx=coords[c]-coords[a], vy=coords[c+1]-coords[a+1];
        const x=u-coords[a], y=v-coords[a+1], determinant=ux*vy-uy*vx;
        if (Math.abs(determinant)<1e-8) continue;
        const wb=(x*vy-y*vx)/determinant, wc=(ux*y-uy*x)/determinant, wa=1-wb-wc;
        if (Math.min(wa,wb,wc)<-1e-6) continue;
        return {slot:slot.data.name,bone:slot.bone.data.name,
          x:wa*vertices[a]+wb*vertices[b]+wc*vertices[c],
          y:wa*vertices[a+1]+wb*vertices[b+1]+wc*vertices[c+1]};
      }
      throw Error('Landmark outside original weapon mesh');
    }
    row.mounts={hilt:mountAt(36/71,34/213),tip:mountAt(34/71,208/213)};
    row.contactAnchor = {bone:anchorName, x:mount.worldX,y:mount.worldY};
  }
  metrics[key]=row;
}
fs.writeFileSync(path.join(__dirname,'rigs.json'), JSON.stringify(metrics,null,2)+'\n');
