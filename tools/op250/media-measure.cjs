'use strict';
// Measure source assets with the project's Spine 3.8 decoder. All coordinates
// are in skeleton units before world scale; the renderer uses Chen as reference.
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const ctx = vm.createContext({console, Uint8Array, Int16Array, Float32Array, ArrayBuffer});
const lib = path.resolve(__dirname, '../../art-source/talulah202/preview/spine-webgl-3.8.js');
vm.runInContext(fs.readFileSync(lib, 'utf8'), ctx);
const spine = ctx.spine, meta = JSON.parse(fs.readFileSync(process.argv[2],'utf8')), metrics = {};

for (const [key, cfg] of Object.entries(meta.models)) {
  const read = field => fs.readFileSync(path.join(__dirname,'../../art-source/op250/game',cfg[field]));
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
      if (!/^F_/.test(name) || /weapon|sword|effect|katana|scabbard|_fx_|_blade/i.test(name)) continue;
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
  const timing=Object.fromEntries(data.animations.map(a=>[a.name,{
    duration:a.duration,
    contacts:a.timelines.filter(t=>t.events).flatMap(t=>t.events)
      .filter(e=>e.data.name==='OnAttack').map(e=>e.time)
  }]));
  const row=metrics[key]={height:med('height'), bottom:med('bottom'), centerX:med('centerX'),
    animation:idle.name, animations:data.animations.map(a=>a.name), timing, bodySamples:samples};
  if(!walking){
    const attack=data.findAnimation('Attack')||data.findAnimation('Attack_A');
    assert(data.findAnimation('Die')&&attack,key);
    const contact=timing[attack.name].contacts[0];
    assert(Number.isFinite(contact),key+' missing OnAttack');
    Object.assign(row,{attack:attack.name,duration:attack.duration,contact});
    for(const name of meta.heroes[key.replace(/250$/,'')].motions){
      const action=data.findAnimation(name);
      assert(action && action.duration>0,key+' invalid animation '+name);
      const pose=new spine.Skeleton(data);
      pose.setToSetupPose();
      action.apply(pose,0,timing[name].contacts[0]??action.duration/2,false,[],1,spine.MixBlend.setup,spine.MixDirection.mixIn);
      pose.updateWorldTransform();
      const visible=pose.slots.filter(s=>s.attachment&&s.color.a*(s.attachment.color?.a??1)>.03);
      console.log(key,name,visible.length,'visible slots');
    }
  }
  console.log(key,row.height,row.bottom,row.centerX);
}
meta.rigs=metrics;
fs.writeFileSync(process.argv[2],JSON.stringify(meta,null,2)+'\n');

