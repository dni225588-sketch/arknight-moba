'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const arg=k=>process.argv.find(s=>s.startsWith('--'+k+'='))?.slice(k.length+3),root=path.resolve(arg('root')||path.join(__dirname,'..'));
const game=path.resolve(arg('game')||path.join(root,'game')),installed=process.argv.includes('--installed');
const Proof199=require(path.join(root,'tools/client199-proof-layers.cjs'));
const file=path.resolve(arg('module')||path.join(root,'art-source/ai-retreat198/vision.cjs'));
const mod={exports:{}};new Function('module','exports','require',fs.readFileSync(file,'utf8'))(mod,mod.exports,require);const V=mod.exports;
const sha=v=>crypto.createHash('sha256').update(v).digest('hex'),html=fs.readFileSync(path.join(game,'moba_single.html'),'utf8');
const runtime=html.match(/data-runtime-05=["']assets\/(runtime-05-[a-f\d]+\.js)["']/)?.[1];assert(runtime);
const original=fs.readFileSync(path.join(game,'assets',runtime),'utf8'),proof=Proof199.peel199Runtime(original),proofPatched=installed?proof.bare:V.patchRuntime(proof.bare),plain=installed?V.stripRuntime(proof.bare):proof.bare,patched=installed?original:proof.restore(proofPatched),checks=[];
function test(name,f){const evidence=f();checks.push({name,passed:true,evidence});}
function defaults(s){const a=s.indexOf('const DEFAULT_KEYS21='),b=s.indexOf(';const KEYBINDS21=',a);assert(a>=0&&b>a);return new Function('return ('+s.slice(a+'const DEFAULT_KEYS21='.length,b)+')')();}
function actualKeyHandler(s){const marker='window.addEventListener("keydown",function(e){',a=s.indexOf(marker),b=s.indexOf('});window.addEventListener("keyup",function(e){keys[e.code]=false});',a);assert(a>=0&&b>a);return s.slice(a+'window.addEventListener("keydown",'.length,b+1);}
function press(s,code,bindings={}){
 const keys={...defaults(s),...bindings},context={inputGuardEditable155:()=>false,inputGuardComposing155:()=>false,window:{__LOAD_UI:{blocking:false}},
  document:{getElementById:()=>({style:{display:'none'}})},ensureAudio:()=>{},keys:{},LAN:{active:false},actionKey21:k=>keys[k]||'',
  e:{code,key:code==='KeyV'?'v':'',shiftKey:false,preventDefault(){}},mapView:false,follow:true,camZoom:2.2,resizeCount:0,skills:[],
  resize(){context.resizeCount++},skillKey14(i){context.skills.push(i)},toggleShop(){},castSummon(){},practiceLevel6(){},consoleOpen:false,talents:[]};
 vm.runInNewContext('('+actualKeyHandler(s)+')(e);',context,{timeout:1000});return{mapView:context.mapView,follow:context.follow,zoom:context.camZoom,resizeCount:context.resizeCount,skills:context.skills};
}
test('Exact reversible and idempotent removal retains all later installed 199 layers',()=>{assert.equal(V.stripRuntime(proofPatched),plain);assert.equal(V.patchRuntime(proofPatched),proofPatched);assert.equal(proof.restore(proofPatched),patched);if(installed)assert.equal(patched,original);new vm.Script(patched);return{anchors:V.edits.length,inverse:true,idempotent:true,proofOnly199LayerPeel:proof.changed,actualProductSHA256:sha(patched)};});
test('Actual legacy key handler: V and previously rebound overview key cannot change camera',()=>{
 const before=press(plain,'KeyV');assert.equal(before.mapView,true,'Diagnostic must reproduce original shortcut');
 const after=press(patched,'KeyV'),rebound=press(patched,'KeyP',{mapView:'KeyP'});
 for(const r of[after,rebound]){assert.equal(r.mapView,false);assert.equal(r.follow,true);assert.equal(r.zoom,2.2);assert.equal(r.resizeCount,0);}return{before,after,rebound};
});
test('V remains available to ordinary skill rebinding',()=>{const r=press(patched,'KeyV',{skill0:'KeyV'});assert.deepEqual(r.skills,[0]);assert.equal(r.mapView,false);return r;});
test('Default map key and its settings row are absent; saved map binding is ignored',()=>{const d=defaults(patched);assert(!Object.hasOwn(d,'mapView'));assert(!patched.includes('{k:"mapView",n:"全图视角"}'));const saved={mapView:'KeyP',skill0:'KeyQ'},loaded={...d};for(const k in d)if(typeof saved[k]==='string')loaded[k]=saved[k];assert(!Object.hasOwn(loaded,'mapView'));return{mapKeyRemoved:true,savedKeyIgnored:true,skill0:loaded.skill0};});
test('PC terminal entry and action removed',()=>{assert(!patched.includes('<button data-tool="map">'));const after=V.edits.find(([s])=>s.startsWith('else if(k==='))[1];assert(patched.includes(after));return{selector:'[data-tool="map"]',entryAbsent:true,actionNoOp:true};});
test('Mobile whole-map camera button removed, normal minimap retained',()=>{assert(!patched.includes("['Camera','视角',()=>{mapView=!mapView"));assert(patched.includes("mini.id='mobileMinimap149o'"));assert(patched.includes("mini.setAttribute('aria-label','小地图');mini.onclick=()=>{};"));return{cameraToolAbsent:true,minimapPresent:true,oldOverviewClickRemoved:true};});
test('Current battle end instruction no longer advertises V',()=>{assert(!patched.includes('按 T 重置 · 按 V 切换全图视角'));return{hintRemoved:true};});
test('Minimap label keeps team shared vision and removes retired V prompt',()=>{assert(!patched.includes("uctx.fillText('共享视野 / V'"));assert(patched.includes("uctx.fillText('共享视野',l.x+5,l.y+11);"));return{teamSharedVisionLabelPreserved:true,retiredShortcutRemoved:true};});
function unchanged(from,to,label){const a=plain.indexOf(from),b=plain.indexOf(to,a);assert(a>=0&&b>a,label);const aa=proofPatched.indexOf(from),bb=proofPatched.indexOf(to,aa);assert.equal(proofPatched.slice(aa,bb),plain.slice(a,b),label);return true;}
test('Removal proof preserves shared team vision and fog calculation byte-for-byte',()=>unchanged('function isVisible(e){','function systemsTick(dt){','Vision/fog untouched'));
test('Removal proof preserves normal 181 minimap dragging and movement byte-for-byte',()=>unchanged('function minimapMoveIssue181(p){','window.addEventListener(\'keydown\',e=>{','Normal minimap controls untouched'));
test('Author-only overview inspections remain opt-in and unchanged',()=>{for(const s of['overview(){follow=false;mapView=true;camZoom=.56;resize();FOG.mesh.visible=false}',"button('全图验收',()=>{follow=false;mapView=true;camZoom=.56;resize();FOG.mesh.visible=false;});"]){assert(plain.includes(s)&&patched.includes(s));}return{inspectionHooksPreserved:true};});
test('Actual installed 199 fog rejects hidden enemy roster entries even if camera state is changed',()=>{
 const a=patched.indexOf('function isVisible(e){'),b=patched.indexOf('function fogTick(){',a),c=patched.indexOf('function visionKnownClient171(id){'),d=patched.indexOf('function visionRenderQueryClient171(',c);assert(a>=0&&b>a&&c>=0&&d>c);
 let localCalls=0;const context={LAN:{active:true,snapshot:{units:[],roster:[{id:'hidden-enemy'}]}},VISION_CLIENT171:{scope:null,measure:false},brushSeen9:()=>{localCalls++;return false;},mapView:false};vm.createContext(context);vm.runInContext(patched.slice(c,d)+'\n'+patched.slice(a,b),context);
 const hidden={team:'E',alive:true,net:{id:'hidden-enemy'}};assert.equal(context.isVisible(hidden),false);context.mapView=true;assert.equal(context.isVisible(hidden),false,'Camera state cannot grant team vision');assert.equal(context.isVisible({team:'A',alive:true}),true);
 context.LAN.snapshot.units=[{id:'hidden-enemy'}];assert.equal(context.isVisible(hidden),true);assert.equal(context.isVisible({...hidden,alive:false}),false);
 context.VISION_CLIENT171.scope={};assert.equal(context.isVisible(hidden),true);context.LAN.snapshot={units:[],roster:[{id:'hidden-enemy'}]};assert.equal(context.isVisible(hidden),false,'Cached render scope must rebuild for a new authoritative snapshot');
 context.LAN.active=false;assert.equal(context.isVisible(hidden),false);assert.equal(localCalls,1);
 return{actualRuntimeSHA256:sha(patched),rosterDoesNotGrantVision:true,cameraDoesNotGrantVision:true,snapshotUnitRequired:true,snapshotCacheRefreshes:true,localBrushAuthorityUsed:true};
});
test('Server-simulated browser CORE23 is unaffected by camera removal',()=>{
 const A=require(path.join(root,'tools/add-theresis.cjs')),a=A.browserCoreRange(plain),b=A.browserCoreRange(proofPatched),actual=A.browserCoreRange(patched);assert.equal(plain.slice(a.bodyStart,a.bodyEnd),proofPatched.slice(b.bodyStart,b.bodyEnd));return{proofCoreSHA256:sha(plain.slice(a.bodyStart,a.bodyEnd)),actualInstalledCoreSHA256:sha(patched.slice(actual.bodyStart,actual.bodyEnd))};
});
assert.equal(fs.readFileSync(path.join(game,'assets',runtime),'utf8'),original,'Product source must remain unmodified');
const report={passed:true,installed,game,runtime,sourceSHA256:sha(original),patchedSHA256:sha(patched),sourceUnchanged:true,checks};
if(arg('out')){const out=path.resolve(arg('out'));fs.mkdirSync(path.dirname(out),{recursive:true});fs.writeFileSync(out,JSON.stringify(report,null,2)+'\n');}
console.log(JSON.stringify(report));
