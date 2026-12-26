'use strict';
// PERF-003: retain the live native foreground path; clear the final image once
// when it becomes empty instead of reading layout and clearing every idle RAF.
const assert=require('node:assert/strict'),vm=require('node:vm');
const BEGIN='/* PERF205_FOREGROUND_IDLE_BEGIN */',END='/* PERF205_FOREGROUND_IDLE_END */';
const OLD_RENDER="function renderForeground(){\n  const live=[...foreground.entries.keys()].some(mesh=>mesh.parent&&mesh.visible&&mesh.geometry?.attributes.position?.count>0&&(!mesh.geometry.index||mesh.geometry.index.count>0)&&mesh.geometry.drawRange.count!==0&&(!mesh.isInstancedMesh||mesh.count>0));if(!live&&!foreground.renderer)return;\n  const output=live?ensureForeground():foreground.renderer,rect=renderer.domElement.getBoundingClientRect(),ratio=renderer.getPixelRatio(),size=output.getSize(new THREE.Vector2());\n  if(output.getPixelRatio()!==ratio)output.setPixelRatio(ratio);if(size.x!==rect.width||size.y!==rect.height)output.setSize(rect.width,rect.height,false);\n  output.setRenderTarget(null);output.clear();if(!live)return;\n  const layer=camera.layers.mask,background=scene.background;try{camera.layers.set(foregroundLayer);scene.background=null;output.render(scene,camera);}finally{camera.layers.mask=layer;scene.background=background;}\n }\n";
const OLD_CLEAR=" function clearForeground(owner='jian193'){\n  for(const[mesh,row]of [...foreground.entries])if(row.owner===owner)releaseForeground(mesh);if(foreground.entries.size)return;\n  const output=foreground.renderer;\n  // Geometry can remain in the shared CPU pool. dispose invalidates buffers in\n  // both contexts; Three uploads them again if that cached CPU geometry recurs.\n  for(const geometry of [...foreground.geometries])geometry.dispose();foreground.geometries.clear();if(!output)return;output.renderLists.dispose();foreground.lastDisposedMemory={...output.info.memory};output.dispose();output.forceContextLoss();foreground.disposed++;foreground.contextLost++;foreground.canvas.remove();foreground.canvas=foreground.renderer=null;\n }\n";
function renderForeground205(){
 const live=[...foreground.entries.keys()].some(mesh=>mesh.parent&&mesh.visible&&mesh.geometry?.attributes.position?.count>0&&(!mesh.geometry.index||mesh.geometry.index.count>0)&&mesh.geometry.drawRange.count!==0&&(!mesh.isInstancedMesh||mesh.count>0));
 if(!live){
  const output=foreground.renderer;if(!output||!foregroundDirty205)return;
  // A canvas can retain the last particle image after all entries expire.
  output.setRenderTarget(null);output.clear();foregroundDirty205=false;return;
 }
 const output=ensureForeground(),rect=renderer.domElement.getBoundingClientRect(),ratio=renderer.getPixelRatio(),size=output.getSize(new THREE.Vector2());
 if(output.getPixelRatio()!==ratio)output.setPixelRatio(ratio);if(size.x!==rect.width||size.y!==rect.height)output.setSize(rect.width,rect.height,false);
 output.setRenderTarget(null);foregroundDirty205=true;output.clear();
 const layer=camera.layers.mask,background=scene.background;try{camera.layers.set(foregroundLayer);scene.background=null;output.render(scene,camera);}finally{camera.layers.mask=layer;scene.background=background;}
}
const NEW_RENDER=BEGIN+'\nlet foregroundDirty205=false;\n'+renderForeground205.toString().replace('function renderForeground205()','function renderForeground()')+'\n'+END+'\n';
const NEW_CLEAR=OLD_CLEAR.replace('  const output=foreground.renderer;\n','  /* PERF205_FOREGROUND_CLEAR_RESET */ foregroundDirty205=false;\n  const output=foreground.renderer;\n');
function once(source,from,to,label){assert.equal(source.split(from).length,2,'Expected one '+label);return source.replace(from,to);}
function stripRuntime(source){
 assert.equal(typeof source,'string');
 if(!source.includes(BEGIN)){assert(!source.includes(END)&&!source.includes('/* PERF205_FOREGROUND_CLEAR_RESET */'),'Orphan foreground patch');return source;}
 let out=once(source,NEW_RENDER,OLD_RENDER,'intact foreground idle block');
 out=once(out,NEW_CLEAR,OLD_CLEAR,'intact foreground clear reset');return out;
}
function patchRuntime(source){
 const base=stripRuntime(source);
 let out=once(base,OLD_RENDER,NEW_RENDER,'installed native foreground renderer');
 out=once(out,OLD_CLEAR,NEW_CLEAR,'installed native foreground lifecycle');
 new vm.Script(out,{filename:'foreground205-runtime.js'});
 assert.equal(stripRuntime(out),base,'Foreground layer must reverse every inherited byte');return out;
}
module.exports={BEGIN,END,OLD_RENDER,NEW_RENDER,OLD_CLEAR,NEW_CLEAR,renderForeground205,patchRuntime,stripRuntime};
