'use strict';

const assert = require('node:assert/strict');

// These probes only create presentation objects. No combat or projectile event is emitted.
function prepareOrdinaryLoop214(actor, slot, names) {
  const point = {x: actor.x, z: actor.z};
  const context = context30(actor.hero, slot, point, actor);
  const phase = 'loop';
  const key = RANGED_NATIVE194.ordinary.phaseKeys[actor.hero]?.[slot + ':' + phase];
  if (!key || !RANGED_NATIVE194.ordinary.nodes[key]?.length) {
    throw Error('missing ordinary buff prefab: ' + actor.hero + '/' + slot + '/' + phase);
  }
  const group = {root:new THREE.Group(), c:context, phase, point, anchor:null, systems:[], scale:1, stop:false};
  group.root.visible = false;
  let holder;
  // The factory registers its owner before building rows. Recover a partially
  // constructed owner too if a future asset fails validation.
  const dispose = () => {
    const owned = holder || [...rangedOrdinaryGroups194].find(entry => entry.g === group);
    if (owned) rangedOrdinaryRelease194(owned);
    holder = null;
  };
  try {
    holder = rangedOrdinaryAttach194(group, key, context, phase, point, null, 1);
    rangedOrdinaryGroups194.delete(holder);
    holder.root.visible = false;
    const meshes = names.map(name => holder.rows.find(row => row.source.name === name)?.mesh);
    if (meshes.some(mesh => !mesh)) throw Error('missing ordinary renderer: ' + key + '/' + names.join('+'));
    return {meshes, dispose};
  } catch (error) {
    dispose();
    throw error;
  }
}

function prepareSilence214() {
  const root = new THREE.Group();
  root.visible = false;
  scene.add(root);
  const dispose = () => { root.removeFromParent(); amiyaDestroyMesh1518(root); };
  try {
    for (const [i, row] of SILENCE_NATIVE1518.groups.attack.trails.entries()) {
      root.add(amiyaRibbon1518(row, 6, i).mesh);
    }
    return {meshes: root.children.slice(), dispose};
  } catch (error) {
    dispose();
    throw error;
  }
}

// Lexically installed alongside the native Talulah effect factory to share the
// production material adoption, sorting, native streams and release functions.
function prepareTalulahImpact214(actor) {
  const key = sourceMap.qImpact;
  const names = ['wall_02_add', 'center_star_01'];
  const source = rows(key);
  const selected = names.map(name => source.find(row => row.name === name));
  if (selected.some(row => !row)) throw Error('missing Talulah Q impact emitter');
  const point = {x: actor.x, z: actor.z};
  const c = context30(actor.hero, 0, point, actor);
  const root = new THREE.Group();
  const g = {root, c, phase:'cast', systems:[], scale:1, point, stop:false, anchor:null};
  const h = {g, key};
  root.visible = false;
  fxArena.add(root);
  try {
    for (const row of selected) {
      const sys = nNewSystem10(row, g, c, false);
      if (!sys) throw Error('Talulah Q impact allocation');
      adoptTalulahSystem214(sys);
      const index = NATIVE10.systems.indexOf(sys);
      if (index >= 0) NATIVE10.systems.splice(index, 1);
    }
    return {meshes:g.systems.map(sys => sys.mesh), dispose:() => disposeNative(h)};
  } catch (error) {
    disposeNative(h);
    throw error;
  }
}

async function prepareObserved214(participants, current, draw, timeout, state) {
  const byHero = new Map(participants.map(actor => [actor.hero, actor]));
  const ordinary = window.__RANGED_VFX194.preparePrograms214;
  const jobs = [
    ['exusiai','ordinary/exusiai/Q/flow_02+flow_04',ordinary.load,
      actor => ordinary.loop(actor, 0, ['flow_02','flow_04'])],
    ['logos','ordinary/logos/R/andi+qiliu_black (3)',ordinary.load,
      actor => ordinary.loop(actor, 2, ['andi','qiliu_black (3)'])],
    ['silence2','projectile/silence2/attack/trails',null,prepareSilence214],
    ['talulah','particle/talulah/Q/impact/wall_02_add+center_star_01',
      window.__TAL_NATIVE_PREPARE202, actor => window.__TAL_NATIVE_PREPARE202.impact214(actor)]
  ];
  for (const [heroId, label, load, create] of jobs) {
    const actor = byHero.get(heroId);
    if (!actor || !current()) continue;
    let probe;
    const close = () => {
      const owned = probe;
      probe = null;
      if (state.closeProbe214 === close) state.closeProbe214 = null;
      owned?.dispose();
    };
    try {
      if (load) await Promise.race([load(heroId), timeout]);
      if (!current()) return;
      probe = create(actor);
      state.closeProbe214 = close;
      let count = 0;
      for (const mesh of probe.meshes) {
        if (!current()) return;
        if (await draw(mesh)) count++;
      }
      if (current()) {
        if (count && count === probe.meshes.length) state.covered.push(label);
        else state.uncovered.push(label + ': ' + count + '/' + probe.meshes.length);
      }
    } catch (error) {
      if (current()) state.uncovered.push(label + ': ' + String(error));
    } finally {
      close();
    }
  }
}

// Frozen runtime transforms are reversible. Retain the exact native adoption
// body in one shared function for both the live and preparation-only paths.
const adoptLoop = "for(const s of g.systems){const r=s.r,m=r.materialNative194;if(!m||!custom.adopt(s,{sourceKey:r.native.cab+':'+r.native.particlePathID,material:m,shaderProof:m.shaderSource.rawObjectSHA256,custom:r.nativeCustomData194,startColor:r.nativeStartColor194,colorOverLifetime:r.nativeColorOverLifetime194,meshVertexColors:r.mesh?db.meshes[r.mesh]?.color:undefined}))throw Error('original material unsupported '+r.path);window.__NATIVE_PARTICLE194.adopt(s,{hero:'talulah',sourceKey:r.native.cab+':'+r.native.particlePathID,simulation:{mode:'native',speed:r.sim||1},emission:{distanceMode:r.rateDist>0?'already-applied':'unimplemented'},noise:true,nativeMaterialState:m.state});if(r.space===1)worldSystems.add(s);s.mat.forceSinglePass=true;s.mesh.renderOrder=27+(r.rendererSorting194||0)*.01;if(m.state.zTest===0)fg()?.tag('talulah202-native',s.mesh);}";
const begin = '/* WARM214_OBSERVED */';
const anchors = [
  ['function cancel(resume=true){epoch++;if(state.active)',
    'function cancel(resume=true){epoch++;state.closeProbe214?.();if(state.active)'],
  ['const rangedOrdinaryStateBase194=window.__RANGED_VFX194.state;',
    prepareOrdinaryLoop214.toString() + '\nwindow.__RANGED_VFX194.preparePrograms214={load:rangedPreload194,loop:prepareOrdinaryLoop214};\nconst rangedOrdinaryStateBase194=window.__RANGED_VFX194.state;'],
  [adoptLoop, 'for(const s of g.systems)adoptTalulahSystem214(s);'],
  [' function play(key,e,{loop=false,selectedRows=null}={})',
    ' function adoptTalulahSystem214(s)' + adoptLoop.slice(adoptLoop.indexOf('{')) + '\n' +
    prepareTalulahImpact214.toString() + '\n function play(key,e,{loop=false,selectedRows=null}={})'],
  ['return{create,update,destroy,preload,flush,clear,dispose,ready:()=>loaded',
    'return{prepareTalulahImpact214,create,update,destroy,preload,flush,clear,dispose,ready:()=>loaded'],
  ['window.__TAL_NATIVE_PREPARE202=()=>prepareNative(true);',
    'window.__TAL_NATIVE_PREPARE202=()=>prepareNative(true);window.__TAL_NATIVE_PREPARE202.impact214=actor=>nativeRaw.prepareTalulahImpact214(actor);'],
  ['function installWarmup204(){', 'function installWarmup204(){\n' + begin + '\n' +
    [prepareSilence214, prepareObserved214].map(fn => fn.toString()).join('\n') + '\n'],
  ['   for(const key of owner?keys:[]){',
    '   await prepareObserved214(participants,current,draw,timeout,state);if(!current())return;\n   for(const key of owner?keys:[]){']
];

function replaceOnce(source, before, after) {
  const index = source.indexOf(before);
  assert(index >= 0 && source.indexOf(before, index + before.length) < 0, 'WARM-214 anchor: ' + before.slice(0,95));
  return source.slice(0,index) + after + source.slice(index + before.length);
}
function strip(runtime) {
  if (!runtime.includes(begin)) return runtime;
  for (const [before, after] of [...anchors].reverse()) runtime = replaceOnce(runtime, after, before);
  return runtime;
}
function patch(runtime) {
  runtime = strip(runtime);
  for (const [before, after] of anchors) runtime = replaceOnce(runtime, before, after);
  return runtime;
}
module.exports = {patch, strip};

