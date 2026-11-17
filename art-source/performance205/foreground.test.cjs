'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),vm=require('node:vm');
const mod=require('./foreground.cjs'),root=path.resolve(__dirname,'../..'),sha=b=>crypto.createHash('sha256').update(b).digest('hex');
const THREE=require(path.join(root,'game/assets/72c8a8302444fb39cb8e04be1f556b2fdca798e606a99b4b37c8cfe3e3ee3272.js'));
test('frozen B6 reconstructs from maintained layers and foreground patch reverses exactly',()=>{
 const meta=JSON.parse(fs.readFileSync(path.join(root,'docs/releases/2.0.4-preview-source.json'))),baseline=JSON.parse(fs.readFileSync(path.join(root,'docs/releases/2.0.3-source.json')));
 assert.equal(meta.runtimeSHA256,'4a70df0da856e8fcc43fd581b82db24525f55a2843734b381b24f68109b42f55');
 let source=fs.readFileSync(path.join(root,'game/assets',baseline.runtime),'utf8');
 for(const row of meta.layers){const file=path.join(root,row.name);assert.equal(sha(fs.readFileSync(file)),row.sha256);source=require(file).patchRuntime(source);}
 assert.equal(sha(source),meta.runtimeSHA256);
 const patched=mod.patchRuntime(source);assert.equal(mod.stripRuntime(patched),source);assert.equal(mod.patchRuntime(patched),patched);
 assert.throws(()=>mod.patchRuntime(source.replace('function renderForeground(){','function missingForeground(){')));assert.throws(()=>mod.stripRuntime(patched.replace('foregroundDirty205=false;','foregroundDirty205=true;')));
});
function fixture(patched=true){
 const calls=[],state={rect:{width:320,height:180},ratio:1,size:new THREE.Vector2(320,180),outputRatio:1,fail:false},mesh={parent:{},visible:true,geometry:{attributes:{position:{count:4}},drawRange:{count:6}}};
 const foreground={entries:new Map,geometries:new Set,renderer:null,canvas:{remove(){calls.push(['removeCanvas']);}},disposed:0,contextLost:0},camera={layers:{mask:5,set(n){this.mask=1<<n;}}},scene={background:{original:true}};
 const output={getSize(v){assert(v instanceof THREE.Vector2);calls.push(['getSize']);return v.copy(state.size);},getPixelRatio(){calls.push(['getOutputRatio']);return state.outputRatio;},setPixelRatio(n){calls.push(['setPixelRatio',n]);state.outputRatio=n;},setSize(w,h,style){calls.push(['setSize',w,h,style]);state.size.set(w,h);},setRenderTarget(v){calls.push(['setRenderTarget',v]);},clear(){calls.push(['clear']);},render(s,c){assert.equal(s,scene);assert.equal(c,camera);assert.equal(scene.background,null);assert.equal(camera.layers.mask,1<<31);calls.push(['render']);if(state.fail)throw Error('actual-render-failure');},renderLists:{dispose(){calls.push(['renderListsDispose']);}},info:{memory:{geometries:0,textures:0}},dispose(){calls.push(['dispose']);},forceContextLoss(){calls.push(['forceContextLoss']);}};
 const ctx={THREE,foreground,camera,scene,foregroundLayer:31,renderer:{domElement:{getBoundingClientRect(){calls.push(['getRect']);return state.rect;}},getPixelRatio(){calls.push(['getMainRatio']);return state.ratio;}},ensureForeground(){if(!foreground.renderer)foreground.renderer=output;return foreground.renderer;},releaseForeground(mesh){foreground.entries.delete(mesh);}};
 vm.runInNewContext((patched?mod.NEW_RENDER:mod.OLD_RENDER)+(patched?mod.NEW_CLEAR:mod.OLD_CLEAR)+'\nthis.run=renderForeground;this.clear=clearForeground;',ctx);
 return{ctx,calls,state,mesh,foreground,camera,scene,output,live(owner='jian193'){foreground.entries.set(mesh,{owner});},empty(){foreground.entries.clear();}};
}
test('a prewarmed empty renderer has no layout, size allocation, clear or render work across idle frames',()=>{
 const f=fixture();f.foreground.renderer=f.output;
 for(let i=0;i<100;i++)f.ctx.run();
 assert.deepEqual(f.calls,[]);
});
test('live native draw calls match B6, final image clears once, and next live frame reads changed size and DPR',()=>{
 const a=fixture(false),b=fixture();for(const f of[a,b]){f.live();f.ctx.run();assert.equal(f.camera.layers.mask,5);assert.equal(f.scene.background.original,true);}
 assert.deepEqual(b.calls,a.calls);b.calls.length=0;b.empty();b.ctx.run();assert.deepEqual(b.calls,[['setRenderTarget',null],['clear']]);b.calls.length=0;
 b.state.rect={width:512,height:256};b.state.ratio=2;for(let i=0;i<20;i++)b.ctx.run();assert.deepEqual(b.calls,[]);
 b.live();b.ctx.run();assert(b.calls.some(c=>c[0]==='getRect'));assert(b.calls.some(c=>c[0]==='setPixelRatio'&&c[1]===2));assert(b.calls.some(c=>c[0]==='setSize'&&c[1]===512&&c[2]===256&&c[3]===false));assert(b.calls.some(c=>c[0]==='render'));
});
test('render failure restores camera and scene and still clears a possibly partial image when empty',()=>{
 const f=fixture();f.live();f.state.fail=true;assert.throws(()=>f.ctx.run(),/actual-render-failure/);assert.equal(f.camera.layers.mask,5);assert.equal(f.scene.background.original,true);
 f.calls.length=0;f.empty();f.ctx.run();f.ctx.run();assert.deepEqual(f.calls,[['setRenderTarget',null],['clear']]);
});
test('owner retirement preserves other owners, full disposal resets idle state for a fresh renderer',()=>{
 const f=fixture();f.live('other');f.ctx.run();f.calls.length=0;f.ctx.clear('jian193');assert.equal(f.foreground.renderer,f.output);assert.deepEqual(f.calls,[]);
 f.ctx.clear('other');assert.equal(f.foreground.renderer,null);assert.equal(f.foreground.disposed,1);assert.equal(f.foreground.contextLost,1);assert(f.calls.some(c=>c[0]==='forceContextLoss'));
 f.calls.length=0;f.foreground.renderer=f.output;f.ctx.run();assert.deepEqual(f.calls,[]);
});
