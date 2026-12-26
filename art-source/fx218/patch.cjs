'use strict';
const assert = require('node:assert/strict');

// Injected next to the live EW factory. The projection of this isolated probe
// is immaterial, but each layer, sampler, sorting flag and material is real.
function prepareEW218(actor, effect) {
  if (!ready()) throw Error('EW resources not ready');
  let part, ribbon;
  const dispose = () => {
    const line = ribbon, body = part;
    ribbon = part = null;
    try { if (line) ribbons.release(line); }
    finally { if (body) native.release(body); }
  };
  try {
    const p = {x:actor.x, z:actor.z};
    const c = {...vfxContextFor('wisdel', -1, p, null), local:false, ownerRef:null};
    part = native.play(effect, {c, owner:actor.id, place(item) {
      item.g.root.position.set(actor.x, .18, actor.z);
      item.g.root.updateMatrixWorld(true);
    }});
    // No test entity in the live simulation, even across a frame yield.
    native.live.delete(part);
    const detach = (list, item) => {
      const i = list.indexOf(item);
      if (i >= 0) list.splice(i, 1);
    };
    detach(NATIVE10.groups, part.g);
    for (const sys of part.parts) detach(NATIVE10.systems, sys);
    part.g.root.visible = false;
    const meshes = [];
    part.g.root.traverse(mesh => { if (mesh.isMesh && mesh.material) meshes.push(mesh); });
    // LineRenderer meshes are attached directly to the scene. A zero-length
    // ribbon does not acquire a program. Give it two distinct endpoints.
    if (db.lines[effect]?.length) {
      ribbon = ribbons.attach(part, {
        lineStart:() => new THREE.Vector3(p.x, 3, p.z),
        lineEnd:() => new THREE.Vector3(p.x + 3, 3, p.z)
      });
      ribbons.update();
      if (ribbon.rows.some(row => row.geometry.drawRange.count === 0)) {
        part.g.root.position.x += 3;
        part.g.root.updateMatrixWorld(true);
        ribbons.update();
      }
      for (const row of ribbon.rows) {
        row.mesh.visible = false;
        meshes.push(row.mesh);
      }
    }
    return {meshes, dispose};
  } catch (error) {
    dispose();
    throw error;
  }
}

function prepareBoundary218(actor) {
  const root = field.boundary({x:actor.x, z:actor.z, dir:0, rad:18, arc:240}, true);
  root.visible = false;
  scene.add(root);
  // Six bands differ only by color and opacity. The upright wall is a
  // different shader. Lease one representative for each through draw().
  return {meshes:[root.children[0], root.children.at(-1)], dispose() {
    root.removeFromParent();
    for (const mesh of root.children) {
      mesh.geometry.dispose();
      mesh.material.dispose();
    }
  }};
}

function prepareVariant218(item, sys) {
  if (item.actor.hero === 'logos' && item.slot === 2 && item.phase === 'loop') {
    window.__LOGOS_FX195.clipParticle218(sys.mesh, item.actor);
  } else if (item.label === 'silence2/droneLoop' || item.label === 'silence2/eCast') {
    droneClipMaterial1515(sys.mat, {x:item.actor.x, z:item.actor.z, radius:9});
  }
}

function prepareShield218(actor) {
  const root = new THREE.Group();
  root.visible = false;
  const point = {x:actor.x, z:actor.z};
  const g = {root, c:context30(actor.hero, 1, point, actor), phase:'loop', systems:[], scale:1, point, stop:false, anchor:null};
  const h = {g};
  fxArena.add(root);
  try {
    h.ordinary = shieldScene.attach(g, 'talulah|oxi_skill_02_buff_01', {born:NATIVE10.clock, factor:1});
    const ring = h.ordinary?.rows.find(row => row.source.name === 'ring_02');
    if (!ring) throw Error('missing Talulah shield ring');
    return {meshes:[ring.mesh], dispose:() => disposeNative(h)};
  } catch (error) {
    disposeNative(h);
    throw error;
  }
}

const marker = '/* PERF-218 COMBAT PROGRAMS */';
const ew = 'return{clear,preload,status:()=>({...state.status(),ready:ready()';
const logos = 'return{prepareSectorMeshes217,clear,status:()=>({active:states.size,marks:marks.size,field:field.status()';
const jobs = "    ['silence2','projectile/silence2/attack/trails',null,prepareSilence214],";
const extra = [
  'token_wisdel_attack_01_line', 'token_wisdel_attack_01_start', 'token_wisdel_buff_01',
  'wisdel_attack_a_start_sale#14', 'wisdel_attack_01_trail_sale#14', 'wisdel_bomb_buff_01'
];
const registry = '   state.queue+=sources.length;';
const variants = [
  // Keep partial EW lines reachable by release() on an invalid later row.
  ['function attach(part,{lineStart,lineEnd}={}){const rows=[];for(const r of db.lines[part.effect]||[]){',
   'function attach(part,{lineStart,lineEnd}={}){const rows=[],h={part,rows,lineStart,lineEnd,born:clock()};live.add(h);try{for(const r of db.lines[part.effect]||[]){'],
  ['const h={part,rows,lineStart,lineEnd,born:clock()};live.add(h);stats.created+=rows.length;return h;',
   '}catch(error){stats.created+=rows.length;release(h);throw error;}stats.created+=rows.length;return h;'],
  ['function prepareTalulahImpact214(actor) {', prepareShield218.toString() + '\nfunction prepareTalulahImpact214(actor, shield218=false) {\n  if (shield218) return prepareShield218(actor);'],
  ['impact214=actor=>nativeRaw.prepareTalulahImpact214(actor);','impact214=(actor,shield218)=>nativeRaw.prepareTalulahImpact214(actor,shield218);'],
  [ew, marker + '\n' + prepareEW218.toString() + '\n' + ew.replace('return{clear,', 'return{prepareEW218,clear,')],
  ['function boundary(f){const root=new THREE.Group(),arc=f.arc*Math.PI/180;',
   'function boundary(f,probe218=false){const root=new THREE.Group(),arc=f.arc*Math.PI/180;'],
  ['root.add(wall);scene.add(root);const h={root,rad:f.rad,arc:f.arc,',
   'root.add(wall);if(probe218)return root;scene.add(root);const h={root,rad:f.rad,arc:f.arc,'],
  [logos, prepareBoundary218.toString() + '\n' + logos.replace('return{prepareSectorMeshes217,',
    'return{prepareBoundary218,clipParticle218:(mesh,actor)=>field.clip(mesh,{x:actor.x,z:actor.z,dir:0,rad:18,arc:240}),prepareSectorMeshes217,')],
  ['function prepareOrdinaryLoop214(actor, slot, names) {',
   "function prepareOrdinaryLoop214(actor, slot, names, phase='loop') {"],
  ["  const phase = 'loop';\n  const key = RANGED_NATIVE194.ordinary.phaseKeys", '  const key = RANGED_NATIVE194.ordinary.phaseKeys'],
  [jobs, [
    "    ['logos','ordinary/logos/Q/dg (2)',ordinary.load,actor => ordinary.loop(actor, 0, ['dg (2)'], 'cast')],",
    "    ['logos','field/logos/R/boundary',null,actor => window.__LOGOS_FX195.prepareBoundary218(actor)],",
    jobs,
    "    ['talulah','ordinary/talulah/shield/ring_02',window.__TAL_NATIVE_PREPARE202,actor => window.__TAL_NATIVE_PREPARE202.impact214(actor,true)],",
    ...extra.map(key => "    ['wisdel','ew/" + key + "',() => window.__EW_FX195.preload(),actor => window.__EW_FX195.prepareEW218(actor,'" + key + "')],")
  ].join('\n')],
  ['async function prepareObserved214(', prepareVariant218.toString() + '\nasync function prepareObserved214('],
  ['prepareObserved214(participants, current, draw, timeout, state) {',
   'prepareObserved214(participants, current, draw, timeout, state, deadline, expired, maxLeases) {'],
  ['await prepareObserved214(participants,current,draw,timeout,state);',
   'await prepareObserved214(participants,current,draw,timeout,state,deadline,expired,maxLeases);'],
  ['if (!actor || !current()) continue;\n    let probe;', [
    'if (!current()) return;',
    '    if (!actor) continue;',
    '    if (performance.now() >= deadline) throw expired;',
    "    if (state.leases.size >= maxLeases) { state.uncovered.push(label + ': lease limit'); continue; }",
    '    let probe;'
  ].join('\n')],
  ['probe = create(actor);\n      state.closeProbe214 = close;',
   'if (performance.now() >= deadline) throw expired;\n      probe = create(actor);\n      state.closeProbe214 = close;'],
  ['for (const mesh of probe.meshes) {\n        if (!current()) return;',
   'for (const mesh of probe.meshes) {\n        if (!current()) return;\n        if (state.leases.size >= maxLeases) break;'],
  ["if (current()) state.uncovered.push(label + ': ' + String(error));",
   "if (error === expired) throw error;\n      if (current()) state.uncovered.push(label + ': ' + String(error));"],
  [registry, [
    "   const medic218=participants.find(u=>u.hero==='silence2');",
    "   if(medic218) for(const key of ['droneLoop','eCast']) add(medic218,1,key==='droneLoop'?'loop':'cast',silenceAsset1512.fx.extra[key],'silence2/'+key);",
    "   if(participants.length && typeof ASSETS147==='object') add(participants[0],-1,'hit',ASSETS147.fx.recovery,'shared/recovery');",
    registry
  ].join('\n')],
  ['total++;if(await draw(sys.mesh))count++;','total++;prepareVariant218(item,sys);if(await draw(sys.mesh))count++;']
];
function once(text, from, to) {
  const i = text.indexOf(from);
  assert(i >= 0 && i === text.lastIndexOf(from), 'Unexpected PERF-218 source: ' + from.slice(0,80));
  return text.slice(0,i) + to + text.slice(i+from.length);
}
function strip(text) {
  if (text.includes(marker)) for (const [from,to] of variants.slice().reverse()) text = once(text,to,from);
  return text;
}
function apply(text) {
  text = strip(text);
  for (const [from,to] of variants) text = once(text,from,to);
  return text;
}
module.exports = {apply, strip, inputs:['art-source/fx218/patch.cjs']};

