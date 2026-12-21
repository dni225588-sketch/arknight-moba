'use strict';

// Keep the published runtime immutable. Refuse a changed or ambiguous anchor.
module.exports = function hotpaths(rt) {
  function once(before, after) {
    const at = rt.indexOf(before);
    if (at < 0 || rt.indexOf(before, at + 1) !== -1) {
      throw Error('PERF253-02 expected one match for ' + before);
    }
    rt = rt.slice(0, at) + after + rt.slice(at + before.length);
  }

  // Logos synchronizes on receipt, before and after native ticks, and before
  // rendering. Always retain those calls for live positions, cleanup and events
  // from a caster outside vision. Share only the read-only unit lookup.
  once('function events(snapshot){const units=new Map((snapshot.units||[]).map(u=>[u.id,u]));for(const e of snapshot.events||[])',
    `let logosRows253=null,logosIndex253=null;
 function logosUnits253(rows){
  if(rows===logosRows253&&rows.length===logosIndex253.size&&rows.every(u=>logosIndex253.get(u.id)===u))return logosIndex253;
  const index=new Map();
  for(const u of rows)index.set(u.id,u);
  logosRows253=rows;logosIndex253=index;
  return index;
 }
 function events(snapshot,units){for(const e of snapshot.events||[])`);
  once('const snap=LAN.snapshot,units=new Map(snap.units.map(u=>[u.id,u])),active=new Set();events(snap);',
    `const snap=LAN.snapshot;
  if(!states.size&&!marks.size&&!snap.units.some(u=>u.alive&&(u.logos195||u.logosDecay195?.length))&&
     !snap.events?.some(e=>e.type?.startsWith('logos195')&&!seen.has(e.id)))return;
  const units=logosUnits253(snap.units),active=new Set();events(snap,units);`);
  once('function clear(){for(const h of [...states.values()])release(h);',
    'function clear(){logosRows253=logosIndex253=null;for(const h of [...states.values()])release(h);');

  // Avoid indexing the whole battlefield for empty attack queues or absent
  // per-frame hooks. Preserve every tick of a pending swing, including cancel.
  once('function attackFrame(){const snap=LAN.snapshot;if(!snap||!LAN.active||muted())return;',
    'function attackFrame(){const snap=LAN.snapshot;if(!S.attacks.size||!snap||!LAN.active||muted())return;');
  once('const units=new Map((snap.units||[]).map(u=>[u.id,u]));for(const d of defs.values())d.frame?.(snap,api(d.hero,units));',
    'let units;for(const d of defs.values())d.frame?.(snap,api(d.hero,units??=new Map((snap.units||[]).map(u=>[u.id,u]))));');
  once('if(!snap||!LAN.active||document.hidden)return;',
    'if(!S.attacks.size||!snap||!LAN.active||document.hidden)return;');

  // Read the same interpolated clock without materializing the diagnostic
  // snapshot. Leave window.__THERESIS_CLIENT.state() intact for inspection.
  once('return{clear,loadFx,debug:()=>({animation191:',
    'return{clear,loadFx,clock253:()=>S.time,debug:()=>({animation191:');
  once('const rendered=window.__THERESIS_CLIENT?.state?.().animation191?.clock;',
    'const rendered=THERESIS_VISUAL.clock253();');
  once('renderClock:window.__THERESIS_CLIENT?.state?.().animation191?.clock??LAN.snapshot?.time,',
    'renderClock:THERESIS_VISUAL.clock253()??LAN.snapshot?.time,');

  // Every playable Talulah sound requires a visible source in this snapshot.
  // Keep the original event ordering and de-duplication when one is present.
  once('function audioFrame(snap){if(!snap)return;const units=new Map((snap.units||[]).map(u=>[String(u.id),u])),',
    "function audioFrame(snap){if(!snap?.events?.length||!snap.units?.some(u=>u.hero==='talulah'&&u.visible!==false))return;const units=new Map((snap.units||[]).map(u=>[String(u.id),u])),");
  return rt;
};
