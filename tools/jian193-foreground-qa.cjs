'use strict';
const assert=require('node:assert/strict');
function live(f,dom){
 assert(f&&f.active,'Jian native foreground renderer must be active');
 assert.equal(f.canvasCount,1);assert(f.memory.geometries>0&&f.memory.textures>0,'Foreground must upload actual native geometry and textures');
 assert(f.render.calls>0&&f.render.triangles>0,'Foreground must make actual native draw calls');
 assert(dom?.exists&&dom.afterActors&&dom.beforeUI,'Foreground canvas must be between actor and UI canvases');
 assert.equal(dom.pointerEvents,'none');assert.equal(f.width,dom.mainWidth);assert.equal(f.height,dom.mainHeight);assert.equal(f.pixelRatio,dom.mainPixelRatio);
 assert.equal(dom.foreWidth,dom.mainWidth);assert.equal(dom.foreHeight,dom.mainHeight);assert.equal(dom.mainMaskHasForeground,false,'Main camera layer mask must be restored after foreground rendering');
}
function expired(f){assert(f,'Foreground diagnostics required');assert.equal(f.memory.geometries,0,'Expired native blades must release real foreground GPU geometry');assert.equal(f.trackedGeometryCount,0,'Expired native blades must not retain disposed geometry in a JS Set');}
function cleared(f){
 assert(f,'Foreground diagnostics required');assert.equal(f.active,false);assert.equal(f.canvasCount,0);assert.deepEqual(f.memory,{geometries:0,textures:0});
 assert.deepEqual(f.lastDisposedMemory,{geometries:0,textures:0},'Actual foreground GPU counts must be zero before renderer disposal');
 assert.equal(f.created,f.disposed);assert.equal(f.contextLost,f.disposed,'Removed foreground contexts must be explicitly lost');assert.equal(f.trackedGeometryCount,0);
}
module.exports={live,expired,cleared};
