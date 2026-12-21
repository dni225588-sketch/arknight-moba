'use strict';

const assert = require('node:assert/strict');

// Installed in LOGOS_FX195, where the live field owns the clipping shader.
// Only the existing two preparation meshes are touched. No field is spawned.
function prepareSectorMeshes217(actor, ordinary) {
  const probe = ordinary.loop(actor, 2, ['andi', 'qiliu_black (3)']);
  const sector = {x: actor.x, z: actor.z, dir: 0, rad: 18, arc: 240};
  try {
    for (const mesh of probe.meshes) {
      if (!field.clip(mesh, sector)) throw Error('Unexpected Logos R material: ' + mesh.name);
    }
    return probe;
  } catch (error) {
    probe.dispose();
    throw error;
  }
}

const api = 'return{clear,status:()=>({active:states.size,marks:marks.size,field:field.status(),projectiles:LOGOS_FLIGHT_BRIDGE195.status()';
const oldJob = "actor => ordinary.loop(actor, 2, ['andi','qiliu_black (3)'])";
const edits = [
  [api, prepareSectorMeshes217.toString() + '\n ' + api.replace('return{clear,', 'return{prepareSectorMeshes217,clear,')],
  [oldJob, 'actor => window.__LOGOS_FX195.prepareSectorMeshes217(actor, ordinary)']
];

function replaceOnce(input, source, replacement) {
  const index = input.indexOf(source);
  assert(index >= 0 && input.indexOf(source, index + source.length) === -1, 'Unexpected Logos R preparation anchor');
  return input.slice(0, index) + replacement + input.slice(index + source.length);
}

function strip(input) {
  if (!input.includes('function prepareSectorMeshes217(')) return input;
  for (const [before, after] of edits.slice().reverse()) input = replaceOnce(input, after, before);
  return input;
}

function apply(input) {
  let output = strip(input);
  for (const [before, after] of edits) output = replaceOnce(output, before, after);
  return output;
}

module.exports = {apply, strip};
