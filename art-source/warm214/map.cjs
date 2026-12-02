'use strict';

const assert = require('node:assert/strict');

// Work on the final live materials. Geometry, texture bindings, onBeforeCompile,
// shadows and forceSinglePass are identical to the first time the camera sees them.
async function prepareMapMaterials214(scene, current, draw, state) {
  const representatives = new Map();
  scene.traverse(mesh => {
    const material = mesh.material;
    if (!mesh.isMesh || !(mesh.layers.mask & 1) || !material?.isMeshStandardMaterial ||
        representatives.has(material)) return;
    const tags = mesh.userData;
    let kind;
    if (tags?.verdantWater184 && mesh.name === 'River / painted depth and slow current') kind = 'river';
    else if (tags?.city187?.role === 'surfaces-native-decoration' &&
      material.name === 'City187 / original MT_Latelan / sanctuary arcade') kind = 'architecture';
    else if (tags?.heroFacilityMesh179 === 'tower' && tags.sentinelLOD183 === 'high' &&
      mesh.name === 'Sentinel183 / Ceremonial_Carbine/0') kind = 'tower';
    if (kind) representatives.set(material,{mesh,kind});
  });
  for (const [material,{mesh,kind}] of representatives) {
    if (!current()) return;
    const label = 'map/' + kind + '/' + material.name;
    if (!material.visible) { state.uncovered.push(label + ': hidden material'); continue; }
    const warmed = await draw(mesh,true);
    if (!current()) return;
    (warmed ? state.covered : state.uncovered).push(label);
  }
}

const marker = '/* WARM214_MAP_MATERIALS */';
const targetSetup = 'if(bloomOn){mainTarget=new THREE.WebGLRenderTarget(4,4);mainTarget.texture.encoding=THREE.LinearEncoding;}';
const edits = [
  ['async function draw(mesh){', marker + '\n' + prepareMapMaterials214.toString() + '\n  async function draw(mesh,mapOwned214=false){'],
  ['if(oldMask&(1<<31)){front=front||j.ensureForeground();', 'if(!mapOwned214&&(oldMask&(1<<31))){front=front||j.ensureForeground();'],
  ['if(output===renderer){const visited=new Set(),visit=value=>', 'if(!mapOwned214&&output===renderer){const visited=new Set(),visit=value=>'],
  ['if(warmed&&!state.programKeys.has(signature)){', 'if(!mapOwned214&&warmed&&!state.programKeys.has(signature)){'],
  [targetSetup, targetSetup + '\n   await prepareMapMaterials214(scene,current,draw,state);if(!current())return;']
];
function replaceOnce(text, before, after) {
  const i = text.indexOf(before);
  assert(i >= 0 && text.indexOf(before,i+before.length) < 0,'WARM-214 map anchor: '+before.slice(0,100));
  return text.slice(0,i)+after+text.slice(i+before.length);
}
function strip(runtime) {
  if (!runtime.includes(marker)) return runtime;
  for (const [original,replacement] of [...edits].reverse()) runtime=replaceOnce(runtime,replacement,original);
  return runtime;
}
function patch(runtime) {
  runtime = strip(runtime);
  for (const [original,replacement] of edits) runtime=replaceOnce(runtime,original,replacement);
  return runtime;
}
module.exports = {patch,strip};
