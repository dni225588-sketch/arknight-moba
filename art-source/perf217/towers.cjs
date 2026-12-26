'use strict';

const assert = require('node:assert/strict');

// Both teams use the same three atlas textures. Their actual surcoat materials
// have different faction-mask shaders. Each material is shared by all its LODs.
const original = "mesh.name === 'Sentinel183 / Ceremonial_Carbine/0') kind = 'tower';";
const prepared = original + `
    else if (tags?.heroFacilityMesh179 === 'tower' &&
      (material.name === 'Sentinel183 / surcoat/A' || material.name === 'Sentinel183 / surcoat/E')) kind = 'tower';`;

function replaceOnce(source, before, after) {
  const index = source.indexOf(before);
  assert(index >= 0 && source.indexOf(before, index + before.length) === -1, 'Unexpected tower preparation anchor');
  return source.slice(0, index) + after + source.slice(index + before.length);
}

function strip(runtime) {
  return runtime.includes(prepared) ? replaceOnce(runtime, prepared, original) : runtime;
}

function apply(runtime) {
  return replaceOnce(strip(runtime), original, prepared);
}

module.exports = {apply, strip};
