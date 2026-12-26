'use strict';
const assert=require('node:assert/strict');
const prior=require('../fx219/patch.cjs');
const spine=require('./spine.cjs');

// The map, camera, lights and material program keys must stay real. Only the
// warmup mesh and accepted lights are on layer 30. Keep the scene graph intact.
// If another layer-30 object participates, or a shadow pass needs the complete
// scene, retain the full world-matrix update.
function drawWarm222(mesh,lights,scene,output,render,exclusive) {
  const shadow=output.shadowMap, auto=scene.matrixWorldAutoUpdate;
  if (!exclusive || auto!==true || !mesh.updateWorldMatrix ||
      (shadow?.enabled && (shadow.autoUpdate||shadow.needsUpdate)) ||
      lights.some(([o])=>!o.updateWorldMatrix)) return render();
  mesh.updateWorldMatrix(true,false);
  for(const [light] of lights){
    light.updateWorldMatrix(true,false);
    light.target?.updateWorldMatrix?.(true,false);
  }
  try {scene.matrixWorldAutoUpdate=false;return render();}
  finally {scene.matrixWorldAutoUpdate=auto;}
}

const prefix='/* PERF-222 RENDER */', fromL7='/* PERF-222 FROM L7 */';
const edits=[
  ['function nTick10(dt){const frameDelta194=dt;',
   prefix+'\nconst rotParticle222=new THREE.Quaternion();\nfunction nTick10(dt){const frameDelta194=dt;'],
  // Object3D.quaternion changes also rebuild its Euler angles. Neither scratch
  // object's Euler rotation is ever read. Matrix4.compose is Object3D.updateMatrix's math.
  ['position(s,a,nTmp10.position);nTmp10.quaternion.setFromAxisAngle',
   'position(s,a,nTmp10.position);rotParticle222.setFromAxisAngle'],
  ['stretchedVelocity157.y**2>.000001)nTmp10.quaternion.setFromAxisAngle',
   'stretchedVelocity157.y**2>.000001)rotParticle222.setFromAxisAngle'],
  ['a.vel.length());}nTmp10.updateMatrix();if(r.mesh)nTmp10.matrix',
   'a.vel.length());}nTmp10.matrix.compose(nTmp10.position,rotParticle222,nTmp10.scale);if(r.mesh)nTmp10.matrix'],
  ['const point=new THREE.Object3D(),rot=new THREE.Euler(),axis=new THREE.Vector3(0,0,1);',
   'const point=new THREE.Object3D(),ewRot222=new THREE.Quaternion(),rot=new THREE.Euler(),axis=new THREE.Vector3(0,0,1);'],
  ['point.quaternion.setFromEuler(rot);let x=a.size','ewRot222.setFromEuler(rot);let x=a.size'],
  ['point.quaternion.setFromAxisAngle(axis,Math.atan2(a.vel.y,a.vel.x)','ewRot222.setFromAxisAngle(axis,Math.atan2(a.vel.y,a.vel.x)'],
  ['Math.max(.001,zsize));point.updateMatrix();point.matrix.premultiply(s.transform);',
   'Math.max(.001,zsize));point.matrix.compose(point.position,ewRot222,point.scale);point.matrix.premultiply(s.transform);'],
  // The tactical refresh discards the boolean. Actual overhead fallback still
  // measures the new layout synchronously, as does the phone positioning code.
  ['function update(rows){if(!ensure())return false;const normalizedRows=',
   'function update(rows,checkCoverage222=true){if(!ensure())return false;const normalizedRows='],
  ['return normalizedRows.length===0||visible(target)&&target.dataset.signature194===sig;',
   'return normalizedRows.length===0||(!checkCoverage222&&!mobile())||visible(target)&&target.dataset.signature194===sig;'],
  ['if(S.owner===owner())try{update(S.rows);}catch{}else{if(pc)',
   'if(S.owner===owner())try{update(S.rows,false);}catch{}else{if(pc)'],
  ['obBuff163.hidden=obClock163.hidden=!visible;if(!visible||!j)',
   'if(obClock163.hidden!==!visible)obClock163.hidden=!visible;if(obBuff163.hidden!==!visible)obBuff163.hidden=!visible;if(!visible||!j)'],
  ['objectiveBuffPosition163();obClock163.textContent=',
   'if(obBuff163.childElementCount||obTip163.textContent||MOBILE149O.enabled)objectiveBuffPosition163();obClock163.textContent='],
  ['async function draw(mesh,mapOwned214=false){',drawWarm222.toString()+'\n  async function draw(mesh,mapOwned214=false){'],
  ['scene.traverse?.(object=>{if(object.isLight&&object.layers)lights.push([object,object.layers.mask]);});',
   'let exclusive222=!mapOwned214&&!!scene.traverse;scene.traverse?.(object=>{if(object.isLight&&object.layers)lights.push([object,object.layers.mask]);else if(object.layers?.mask&(1<<30))exclusive222=false;});'],
  ['const renderWarm219=()=>{if(tag===\'main\')performanceRender167.call(output,scene,camera);else output.render(scene,camera);};renderWarm219();if(singleWarm219){',
   'const renderWarm219=()=>drawWarm222(mesh,lights,scene,output,()=>{if(tag===\'main\')performanceRender167.call(output,scene,camera);else output.render(scene,camera);},exclusive222);renderWarm219();if(singleWarm219&&current()){']
];
function transform(text,undo) {
  for(const item of undo?edits.slice().reverse():edits){
    const [from,to]=undo?[item[1],item[0]]:item;
    const at=text.indexOf(from);
    assert(at>=0&&at===text.lastIndexOf(from),'PERF-222 anchor missing or repeated '+from.slice(0,70));
    text=text.slice(0,at)+to+text.slice(at+from.length);
  }
  return text;
}
function strip(text) {
  if(!text.includes(prefix))return text;
  text=spine.strip(transform(text,true));
  if(text.includes(fromL7))text=prior.strip(text.replace(fromL7,''));
  return text;
}
function apply(text) {
  text=strip(text);
  // Start from the actual launcher. Only l7 needs the preceding reversible
  // particle patch. Never import another map's runtime or modify the parent.
  if(!text.includes('/* PERF-219 PARTICLE PASS */')){
    text=prior.apply(text).replace('/* PERF-219 PARTICLE PASS */',fromL7+'/* PERF-219 PARTICLE PASS */');
  }
  return transform(spine.apply(text),false);
}
module.exports={apply,strip,inputs:['art-source/fx222/patch.cjs','art-source/fx222/spine.cjs',...prior.inputs]};

