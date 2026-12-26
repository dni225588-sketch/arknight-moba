'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const {patch, strip} = require('../art-source/warm214/patch.cjs');

const baseline = fs.readFileSync(path.resolve(__dirname,
  '../.local/wall213/game/assets/wall213-62f3763099f75b1b.js'), 'utf8');
const runtime = patch(baseline);
function section(start, stop) {
  const a = runtime.indexOf(start), b = runtime.indexOf(stop, a + start.length);
  assert(a >= 0 && b > a, start);
  return runtime.slice(a, b);
}
const ordinary = section('function prepareOrdinaryLoop214(', '\nwindow.__RANGED_VFX194.preparePrograms214');
const silence = section('function prepareSilence214(', '\nasync function prepareObserved214(');
const talulah = section('function prepareTalulahImpact214(', '\n function play(key,e,{loop=false');
const observed = section('async function prepareObserved214(', '\n const maxLeases=48');

function method(name, source, context) {
  return vm.runInNewContext(source + '\n;' + name, context);
}
class Group {
  constructor(){ this.children = []; this.visible = true; this.parent = null; }
  add(child){ this.children.push(child); child.parent = this; }
  removeFromParent(){
    if (!this.parent) return;
    this.parent.children = this.parent.children.filter(c => c !== this);
    this.parent = null;
  }
}
const actors = ['exusiai','silence2','talulah'].map((hero,i) => ({hero,id:i+1,x:i,z:2*i}));
test('transformed bundle is reversible; native material logic and bridge are in their original lexical scope', () => {
  new vm.Script(runtime);
  assert.equal(strip(runtime), baseline);
  assert.equal(patch(runtime), runtime);
  const nativeScope = section('(function installRangedNative194()', '/* RANGED_NATIVE194_END */');
  assert(nativeScope.includes(ordinary));
  const talScope = section('function createTalulahNativeBridge202({', 'module.exports={createTalulahNativeBridge202}');
  assert(talScope.includes('function adoptTalulahSystem214('));
  assert(talScope.includes('for(const s of g.systems)adoptTalulahSystem214(s);'));
  assert(talScope.includes(talulah));
  assert(runtime.includes('function cancel(resume=true){epoch++;state.closeProbe214?.();'));
});

test('Exusiai creates two production layer meshes and detaches their preparation-only owner across frame yields', () => {
  const owners = new Set(), meshes = [new Group(), new Group()], state = {released:0};
  const ctx = {THREE:{Group}, context30:(hero,slot)=>({hero,slot}), rangedOrdinaryGroups194:owners,
    RANGED_NATIVE194:{ordinary:{phaseKeys:{exusiai:{'0:loop':'source-prefab'}},nodes:{'source-prefab':[{}]}}},
    rangedOrdinaryAttach194(g,key,c,phase,p,anchor,scale){
      assert.equal(g.root.visible,false); assert.equal(key,'source-prefab'); assert.equal(c.slot,0);
      assert.equal(phase,'loop'); assert.equal(anchor,null); assert.equal(scale,1);
      const holder = {g,root:new Group(),rows:meshes.map((mesh,i)=>({source:{name:['flow_02','flow_04'][i]},mesh}))};
      owners.add(holder); return holder;
    }, rangedOrdinaryRelease194(holder){owners.delete(holder);state.released++;}};
  const create = method('prepareOrdinaryLoop214',ordinary,ctx);
  const names = ['flow_02','flow_04'];
  const probe = create(actors[0],0,names);
  assert.deepEqual(Array.from(probe.meshes),meshes);
  assert.equal(owners.size,0);
  probe.dispose(); probe.dispose();
  assert.equal(state.released,1);
  ctx.rangedOrdinaryAttach194 = g => { owners.add({g}); throw Error('asset failure'); };
  assert.throws(()=>create(actors[0],0,names),/asset failure/);
  assert.equal(owners.size,0); assert.equal(state.released,2);
});

test('frozen ranged prefab registry and original attach/animate/release create both battle layers', () => {
  const assets = path.resolve(__dirname, '../.local/wall213/game/assets');
  const db = JSON.parse(fs.readFileSync(path.join(assets,
    'android-data1954-c301b79d8b8051d601cae2afadbacb663dc1c7b50c1f7ae9f721c65c40a304bc.json')));
  const THREE = require(path.join(assets,'72c8a8302444fb39cb8e04be1f556b2fdca798e606a99b4b37c8cfe3e3ee3272.js'));
  const owners = new Set(), scene = new THREE.Scene(), tagged = new Set();
  const ctx = {THREE, scene, RANGED_NATIVE194:db, NATIVE10:{clock:0}, rangedOrdinaryGroups194:owners,
    rangedOrdinaryGeometries194:new Map(), rangedBodySpaces194:new Map(), HEROES:{}, hero:{key:''},
    models:{exusiai:{scale:1},logos:{scale:1}}, CHAR_SCALE:1, camera:new THREE.PerspectiveCamera(),
    rangedMaterials194:{make(){return new THREE.ShaderMaterial();},properties:()=>({}),bind(){}},
    rangedCustomEnsure194:()=>({supports:()=>false}),rangedOrdinaryStats194:{created:0,released:0},
    nAllowed10:()=>false,context30:(hero,slot,p,ownerRef)=>({hero,slot,ownerRef}),
    window:{__NATIVE_FOREGROUND193:{tag(owner,mesh){mesh.layers.set(31);tagged.add(mesh);},release(mesh){tagged.delete(mesh);}}},
    rangedScene194:{curve:()=>0}
  };
  // Use the shipped Three transforms, source nodes, sorting, geometry, original
  // attachment and animation path. The independent GPU test covers actual pixels.
  const code = section('function rangedBodySpace194(', '// Private Ceobe') +
    section('function rangedOrdinaryGeometry194(', 'const rangedOrdinaryPlayBase194=') + ordinary;
  const create = method('prepareOrdinaryLoop214',code,ctx);
  const cases = [
    ['exusiai',0,'exusiai:angel2_skill_1_buff_01',['flow_02','flow_04']],
    ['logos',2,'logos:logos_skill3_buff_01',['andi','qiliu_black (3)']]
  ];
  for (const [heroId,slot,key,names] of cases) {
    assert.equal(db.ordinary.phaseKeys[heroId][slot+':loop'],key);
    const probe = create({hero:heroId,id:4,x:0,z:0},slot,names);
    assert.deepEqual(Array.from(probe.meshes,m=>m.name),names);
    assert.deepEqual(Array.from(probe.meshes,m=>m.layers.mask >>> 0),[1,2**31]);
    assert.equal(scene.children.length,1);assert.equal(scene.children[0].visible,false);
    assert.equal(owners.size,0);assert(tagged.size>0);probe.dispose();assert.equal(tagged.size,0);
    assert.equal(scene.children.length,0);
  }
  assert.equal(db.ordinary.phaseKeys.exusiai['0:cast'],undefined);
  assert.equal(ctx.rangedOrdinaryStats194.created,2);
  assert.equal(ctx.rangedOrdinaryStats194.released,2);
});

test('Silence builds native attack ribbons without registering a shot or triggering hit sound', () => {
  const scene = new Group(), rows = [{i:0},{i:1}];
  let released = 0;
  const ctx = {THREE:{Group},scene,SILENCE_NATIVE1518:{groups:{attack:{trails:rows}}},
    amiyaRibbon1518:(row,scale,i)=>{assert.equal(row,rows[i]);assert.equal(scale,6);return {mesh:new Group()};},
    amiyaDestroyMesh1518(root){assert.equal(root.children.length,2); released++;}};
  const probe = method('prepareSilence214',silence,ctx)();
  assert.equal(probe.meshes.length,2);
  assert.equal(scene.children.length,1); assert.equal(scene.children[0].visible,false);
  probe.dispose();
  assert.equal(scene.children.length,0); assert.equal(released,1);
});

test('Talulah uses production particle adoption without leaving simulation systems or a scene root after success or failure', () => {
  const fxArena = new Group(), systems = [], rows = ['wall_02_add','center_star_01'].map(name=>({name}));
  let release = 0, fail = false;
  const ctx = {THREE:{Group},fxArena,NATIVE10:{systems},context30:()=>({}),sourceMap:{qImpact:'native impact'},
    rows:key => {assert.equal(key,'native impact');return rows;},
    nNewSystem10(row,g){ const sys={r:row,mesh:new Group()}; g.root.add(sys.mesh);g.systems.push(sys);systems.push(sys);return sys;},
    adoptTalulahSystem214(s){if(fail && s.r === rows[1])throw Error('invalid material');s.mesh.native=s.r.name;},
    disposeNative({g}){ g.root.removeFromParent();for(const s of g.systems){const i=systems.indexOf(s);if(i>=0)systems.splice(i,1);}release++; }};
  const create = method('prepareTalulahImpact214',talulah,ctx);
  const p = create(actors[2]);assert.deepEqual(Array.from(p.meshes,m=>m.native),rows.map(x=>x.name));
  assert.equal(systems.length,0);assert.equal(fxArena.children.length,1);p.dispose();
  assert.equal(fxArena.children.length,0);fail=true;assert.throws(()=>create(actors[2]),/invalid material/);
  assert.equal(fxArena.children.length,0);assert.equal(systems.length,0);assert.equal(release,2);
});

function workflowFixture() {
  const state = {covered:[], uncovered:[]}, log = [];
  const make = hero => {
    log.push('create/'+hero);
    return {meshes:[{hero},{hero}], dispose(){log.push('release/'+hero);}};
  };
  const prepare = async () => {log.push('load/talulah');};
  prepare.impact214 = actor => make(actor.hero);
  const api = {load:async hero=>log.push('load/'+hero),loop:actor=>make(actor.hero)};
  const ctx = {window:{__RANGED_VFX194:{preparePrograms214:api},__TAL_NATIVE_PREPARE202:prepare},
    prepareSilence214:()=>make('silence2')};
  return {run:method('prepareObserved214',observed,ctx),state,api,log};
}
test('probes are roster scoped; failure of one effect preserves other preparations',async()=>{
  const f=workflowFixture(),never=new Promise(()=>{});let draws=0;
  await f.run(actors,()=>true,async mesh=>{draws++;if(mesh.hero==='exusiai')throw Error('GPU error');return true;},never,f.state);
  assert.equal(draws,5);assert.equal(f.state.covered.length,2);
  assert(f.state.uncovered[0].includes('GPU error'));assert.equal(f.state.closeProbe214,null);
  assert.deepEqual(f.log.filter(x=>x.startsWith('release/')),['release/exusiai','release/silence2','release/talulah']);
  const other=workflowFixture();await other.run([{hero:'other'}],()=>true,()=>assert.fail(),never,other.state);
  assert.equal(other.log.length,0);
});
test('cancellation during a draw releases exactly once before clearing the scene',async()=>{
  const f=workflowFixture(),never=new Promise(()=>{});let alive=true;
  await f.run(actors,()=>alive,async()=>{alive=false;f.state.closeProbe214();assert.equal(f.log.at(-1),'release/exusiai');return false;},never,f.state);
  assert.deepEqual(f.log,['load/exusiai','create/exusiai','release/exusiai']);
  assert.equal(f.state.covered.length,0);assert.equal(f.state.closeProbe214,null);
});
test('a timed out texture preload cannot create a late effect after deployment continues',async()=>{
  const f=workflowFixture();let finish;
  f.api.load=()=>new Promise(resolve=>{finish=resolve;});
  await f.run([actors[0]],()=>true,()=>assert.fail(),Promise.reject(Error('expired')),f.state);
  finish();await new Promise(resolve=>setImmediate(resolve));assert.equal(f.log.length,0);
  assert.equal(f.state.covered.length,0);assert(f.state.uncovered[0].includes('expired'));
});

