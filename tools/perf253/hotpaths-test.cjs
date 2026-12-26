'use strict';

// Run extracted production functions without rendering, both before and after
// the transform. Allocation counts below are synthetic, not frame timings.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const crypto = require('node:crypto');
const patch = require('./hotpaths.cjs');
const src = require('../../docs/releases/2.5.2-source.json');
const before = fs.readFileSync(path.resolve(__dirname, '../..', src.game, 'assets', src.runtime), 'utf8');
assert.equal(crypto.createHash('sha256').update(before).digest('hex'), src.runtimeSHA256);
const after = patch(before);
assert.throws(() => patch(after), /expected one match/);
assert.throws(() => patch(before + before), /expected one match/);
assert.ok(after.includes('window.__THERESIS_CLIENT=Object.freeze({state:()=>THERESIS_VISUAL.debug()})'));

function test(rt) {
  function section(marker, from, until) {
    const base = rt.indexOf(marker);
    const i = rt.indexOf(from, base);
    const j = rt.indexOf(until, i + from.length);
    assert.ok(base >= 0 && i >= base && j > i && j - i < 10000, from);
    return rt.slice(i, j);
  }

  const counts = { maps: 0, sort: 0, diagnostics: 0 };
  class CountMap extends Map { constructor(entries) { super(entries); counts.maps++; } }
  const LAN = { active: true };
  const run = (code, env) => vm.runInNewContext(code, { LAN, Map: CountMap, ...env });
  const output = [];
  const states = new Map(), marks = new Map();
  const logs = 'const LOGOS_FX195=';
  const logo = run(section(logs, rt.includes('let logosRows253=') ? 'let logosRows253=' : 'function events(snapshot)', 'const syncBase=lanSync;') + '({sync,clear})', {
    states, marks, seen: new Set(), bursts: new Set(), field: { clear() {} },
    point: u => u, play: (u, i, kind, pos) => { output.push([kind, pos.x]); return {g:{}}; },
    body() {}, marker: () => ({ root: { position: { set() {} } }, rows: Array.from({length: 5}, () => ({material:{color:{set(){}}}})) }),
    disposeMark() { output.push('mark-end'); },
    create: () => ({ accent: { root: { position:{set(){}}, scale:{setScalar(){}} }, rows: Array.from({length: 3}, () => ({material:{}})) } }),
    release: h => { for (const [k, v] of states) if (h === v) states.delete(k); output.push('loop-end'); }
  });

  const tal = run(section('function audioFrame(snap)', 'function audioFrame(snap)', 'const comparisonFxPromise=') + 'audioFrame',
    { soundSeen: new Set(), soundMap: {}, playSound: (key, e, pos, delay) => { output.push([key, e.id, delay]); return true; } });
  const render = { time: 0 };
  const clock = rt.includes('clock253:()=>S.time') ? run('({'+section('return{clear,loadFx,clock253:', 'clock253:', ',debug:')+'})', {S:render}) : {};
  function makeAttack(marker, label) {
    const attacks = new Map();
    const fn = run(section(marker, 'function attackFrame()', 'function observe(snap)') + 'attackFrame', {
      document: {hidden:false}, muted: () => false, S: {attacks}, THERESIS_VISUAL: clock,
      window: {__THERESIS_CLIENT: {state: () => { counts.diagnostics++; return { animation191: {clock: render.time} }; }}},
      swing: a => output.push([label, 'swing', a.event.from]),
      cancelAttack: key => { attacks.get(key).cancelled = true; output.push([label, 'cancel', key]); }
    });
    return { fn, attacks };
  }
  const shared = makeAttack('/* HERO_AUDIO194_BEGIN */', 'shared');
  const ther = makeAttack('function body(u){return u?.hero===\'theresis\'', 'ther');
  const defs = new Map([['none', {}]]);
  const hook = run(section('/* HERO_AUDIO194_BEGIN */', 'const frame=lanFrame;', '// Suppress only') + 'lanFrame',
    { lanFrame(){}, S:{engaged:false}, attackFrame:shared.fn, defs, api:(hero,units)=>units });

  // One second of 60 render calls, 20 sync calls, no relevant casters.
  function snapshot() {
    const events = Array.from({length:40}, (_, id) => ({type:'hit', id, time:10, from:0, to:1}));
    events.map = function(...args) {
      const next = Array.prototype.map.apply(this, args);
      next.sort = function(...rest) { counts.sort++; return Array.prototype.sort.apply(this, rest); };
      return next;
    };
    return {time:10, events, units:Array.from({length:60}, (_,id)=>({id, alive:true, hero:id===0?'duke234':null}))};
  }
  for (let frame=0; frame<60; frame++) {
    if (frame%3===0) { LAN.snapshot=snapshot(); logo.sync(); shared.fn(); ther.fn(); }
    logo.sync(); logo.sync(); logo.sync(); tal(LAN.snapshot); hook(); ther.fn();
  }
  assert.deepEqual(output, []);
  const idle = {...counts};

  // A late burst is valid even with an absent actor. Exercise replacement of
  // a row inside the same array, replay clearing, and last-state cleanup.
  const target = {id:2, x:3, alive:true};
  const snap = LAN.snapshot = {time:10, units:[target], events:[{type:'logos195decay', id:1, from:99, target:2, burst:true}]};
  logo.sync(); logo.sync();
  snap.units[0]={...target,x:6,logosDecay195:[{owner:99,stacks:3,remaining:1}]};
  snap.events[0].id=2; logo.sync(); assert.equal(marks.size,1);
  const actor={id:1,x:4,hero:'logos',alive:true,logos195:{Qactive:true,evolved:[]}};
  snap.units=[actor]; snap.events=[]; const start=counts.maps;
  logo.sync(); logo.sync(); logo.sync();
  const activeMaps=counts.maps-start;
  assert.equal(marks.size,0); assert.equal(states.size,1);
  snap.units=[]; logo.sync(); assert.equal(states.size,0);
  logo.clear(); snap.units=[target];snap.events=[{type:'logos195decay',id:1,from:99,target:2,burst:true}];logo.sync();
  assert.deepEqual(output, [['hit',3],['hit',6],['loop',4],'mark-end','loop-end',['hit',3]]);

  actor.hero='talulah'; actor.visible=false; snap.units=[actor,target];
  snap.events=['attack','hit'].map((type,i)=>({type,id:i+1,from:1,to:2,n:20,time:10,attackLaunched188:true,attack188Id:8}));
  tal(snap); actor.visible=true; target.visible=false;tal(snap);
  assert.equal(output.length,6);target.visible=true;tal(snap);tal(snap);
  assert.deepEqual(output.slice(6),[['basicSwing',1,0],['basicHit',2,0]]);
  let seenUnits;
  defs.set('a',{frame(s,units){assert.equal(s,snap);seenUnits=units;}});
  defs.set('b',{frame(s,units){assert.equal(units,seenUnits);assert.equal(units.get(2),target);}});
  hook(); assert.ok(seenUnits);

  for (const {attacks,fn} of [ther,shared]) {
    snap.time=render.time=9;
    for (const id of [1,99]) attacks.set(id,{event:{from:id,attack188Id:42},swingAt:9.9,launchAt:10});
    fn(); assert.ok(attacks.get(99).cancelled); attacks.delete(99);
    snap.time=10; render.time=9.9;
    if (attacks===ther.attacks) snap.time=12.5; // only the rendered clock is in the swing window
    fn(); render.time=snap.time=13; fn(); assert.equal(attacks.size,0);
  }
  assert.deepEqual(output.slice(-4),[['ther','cancel',99],['ther','swing',1],['shared','cancel',99],['shared','swing',1]]);
  return {idle, activeMaps, output};
}
const a=test(before), b=test(after);
assert.deepEqual(b.output,a.output);
assert.deepEqual(a.idle,{maps:680,sort:60,diagnostics:80});
assert.deepEqual(b.idle,{maps:0,sort:0,diagnostics:0});
assert.equal(a.activeMaps,6); assert.equal(b.activeMaps,1);
console.log('PERF253-02 passed. Synthetic idle calls:',a.idle,'=>',b.idle,'active Logos map builds:',a.activeMaps,'=>',b.activeMaps);
