'use strict';
const assert = require('node:assert/strict');

// UV (8/33, 1/5) is the lower illuminated lip of the native attack crescent.
// The point lives on the particle mesh, not the effect root or the emitter.
// Fail the build on an incompatible asset instead of reusing a stale pivot.
function validate(db) {
  const rows = db.effects.oxi_attack_start_01;
  const ab = rows.find(r => r.name === 'ab');
  const mesh = db.meshes[ab.mesh];
  assert(rows.every(r => r.space === 0 && r.path.startsWith(ab.path)));
  assert(!ab.nativeSizeOverLife.enabled && !ab.nativeSize3D.enabled && ab.size.state === 0);
  assert(Math.abs(mesh.uv[58][0]-8/33)<1e-5 && Math.abs(mesh.uv[58][1]-.2)<1e-5);
  assert(Math.abs(mesh.v[58][0]+.50897652)<1e-5 && Math.abs(mesh.v[58][1]-.06187868)<1e-5);
}
function initTalulahContact228(h) {
  const main=h.parts.find(s=>s.r.name==='ab');
  if(!main)return;
  const lip=new THREE.Vector3().fromBufferAttribute(main.mesh.geometry.attributes.position,58);
  lip.multiplyScalar(main.r.size.max).applyMatrix4(main.transform);
  h.contact228={lip,x:0,y:0};
}
const edits=[
  ['sample.face=sk.scaleX<0?-1:1;',`sample.face=sk.scaleX<0?-1:1;
  // mirror159F reflects the world bones after evaluation, leaving scaleX positive.
  sample.facing228=sk.mirror159F?-1:sample.face;
  sample.toTipX=blade.a*span/(fxCanvas.width*.5*projection[0]);
  sample.toTipY=blade.c*span/(fxCanvas.height*.5*projection[5]);`],
  ['const sample=talulahBladeScreen001.seen.get(sk);',`// Native effects flush before the Spine overlay. Sample this tick's pose,
  // without advancing animation time or modifying the attack schedule.
  const base228=e.type==='basicBlade';
  if(!h.blade001?.acquired||NATIVE10.clock-h.blade001.at<.14){
    const x=local?charX:view.x,z=local?charZ:view.z;
    if(Number.isFinite(x)&&Number.isFinite(z)&&fxCanvas.width&&fxCanvas.height)
      poseSkeleton(view,x,z,local?face:view.face,CHAR_SCALE*((local?hero.sizeMul:view.sizeMul)||1));
  }
  const sample=talulahBladeScreen001.seen.get(sk);`],
  ['    latch.face=sample.face;',`    latch.face=base228?sample.facing228:sample.face;
    if(base228&&h.contact228){
      // Keep the original skeleton midpoint as the group anchor. Translate
      // the entire native slash together so its bright edge meets the tip.
      const c=h.contact228;
      c.x=sample.toTipX/(4.6*latch.face)-c.lip.x;
      c.y=sample.toTipY/4.6-c.lip.y;
    }`],
  ['for(const s of g.systems)adoptTalulahSystem214(s);pose(h,e);',
   "for(const s of g.systems)adoptTalulahSystem214(s);if(e.type==='basicBlade')initTalulahContact228(h);pose(h,e);"],
  [' function write(h){h.g.root.updateWorldMatrix(true,false);',
   '\n'+initTalulahContact228.toString()+'\n function write(h){h.g.root.updateWorldMatrix(true,false);'],
  ['else object.matrix.premultiply(birth?birthInRoot.copy(rootInverse).multiply(birth):s.transform);s.mesh.setMatrixAt(count++,object.matrix);',
   `else object.matrix.premultiply(birth?birthInRoot.copy(rootInverse).multiply(birth):s.transform);
    if(h.contact228){
      object.matrix.elements[12]+=h.contact228.x;
      object.matrix.elements[13]+=h.contact228.y;
    }
    s.mesh.setMatrixAt(count++,object.matrix);`]
];
function replace(text,reverse) {
  for(const [a,b] of (reverse?edits.slice().reverse():edits)){
    const [before,after]=reverse?[b,a]:[a,b];
    assert.equal(text.split(before).length,2,'Unexpected Talulah source at '+before.slice(0,70));
    text=text.replace(before,()=>after);
  }
  return text;
}
module.exports={apply:s=>replace(s,false),strip:s=>replace(s,true),validate};
