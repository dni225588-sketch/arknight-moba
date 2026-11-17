'use strict';
// Apply and strip in opposite order; never rewrite the frozen R1 layer.
const assert=require('node:assert/strict'),layout=require('./hud-layout.cjs'),safearea=require('./hud-safearea.cjs'),pips=require('./hud-rank-pips.cjs');
function stripRuntime(source){return layout.stripRuntime(safearea.stripRuntime(pips.stripRuntime(source)));}
function patchRuntime(source){const base=stripRuntime(source),out=pips.patchRuntime(safearea.patchRuntime(layout.patchRuntime(base)));assert.equal(stripRuntime(out),base,'Combined HUD layout must reverse every input byte');return out;}
module.exports={patchRuntime,stripRuntime,layout,safearea,pips};
