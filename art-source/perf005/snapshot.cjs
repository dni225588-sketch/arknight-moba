'use strict';
// PERF-005 R2/R4. Bounded row lookups in five late snapshot decorators only.
// Each index is built AFTER its inherited snapshot returns and is discarded
// before that decorator returns. No whole-chain or cross-query cache is added.
const assert = require('node:assert/strict'), vm = require('node:vm');
const A = require('../../tools/add-theresis.cjs');
const BEGIN = '/* PERF005_SNAPSHOT_LOOKUP_BEGIN */', END = '/* PERF005_SNAPSHOT_LOOKUP_END */';

function snapshotLookup005(rows) {
  const original = id => rows.find(row => row.id === id);
  // Tiny player arrays do not justify an index. Match unit arrays are dense
  // ordinary data rows; unknown descriptors retain the exact original find.
  if (!Array.isArray(rows) || rows.length < 24) return original;
  const first = new Map();
  for (let i = 0; i < rows.length; i++) {
    const entry = Object.getOwnPropertyDescriptor(rows, i);
    if (!entry || !Object.hasOwn(entry, 'value')) return original;
    const row = entry.value;
    const descriptor = row != null && (typeof row === 'object' || typeof row === 'function') ?
      Object.getOwnPropertyDescriptor(row, 'id') : null;
    if (!descriptor || !Object.hasOwn(descriptor, 'value')) return original;
    const id = descriptor.value;
    if (!first.has(id)) first.set(id, row);
  }
  // Array.find uses ===; unlike Map.get, a NaN query must never match NaN.
  return id => id === id ? first.get(id) : undefined;
}

const transforms = [
  { id: 'EW', old: "P.snapshot=function(...args){const out=O.snapshot.apply(this,args),team=args[0],table=new Map(this.players.filter(is).map(p=>[p.id,p]));for(const row of[...out.units,...(out.roster||[])]){const p=table.get(row.id);if(p)row.ew195=serialize(this,p);const u=this.units.find(u=>u.id===row.id);",
    next: "P.snapshot=function(...args){const out=O.snapshot.apply(this,args),team=args[0],table=new Map(this.players.filter(is).map(p=>[p.id,p])),unitLookup005=snapshotLookup005(this.units);for(const row of[...out.units,...(out.roster||[])]){const p=table.get(row.id);if(p)row.ew195=serialize(this,p);const u=unitLookup005(row.id);" },
  { id: 'LOGOS', old: "P.snapshot=function(team,...a){const out=O.snapshot.call(this,team,...a);for(const u of out.units){const actual=this.units.find(p=>p.id===u.id);",
    next: "P.snapshot=function(team,...a){const out=O.snapshot.call(this,team,...a),unitLookup005=snapshotLookup005(this.units);for(const u of out.units){const actual=unitLookup005(u.id);" },
  { id: 'TALULAH_TABLE', old: "const out=O.snapshot.call(this,...args),visible=new Set((out.units||[]).map(row=>row.id)),visibleKeys=new Set((out.units||[]).map(row=>String(row.id)));",
    next: "const out=O.snapshot.call(this,...args),visible=new Set((out.units||[]).map(row=>row.id)),visibleKeys=new Set((out.units||[]).map(row=>String(row.id))),unitLookup005=snapshotLookup005(this.units);" },
  { id: 'TALULAH_ROW', old: "const u=this.units.find(v=>v.id===row.id);\n   if(u?.talulahMarks202)",
    next: "const u=unitLookup005(row.id);\n   if(u?.talulahMarks202)" },
  { id: 'KALTSIT', old: "P.snapshot=function(...a){const out=O.snapshot.apply(this,a),visible=new Set(out.units.map(u=>u.id)),team=a[0];for(const row of out.units){const u=this.units.find(v=>v.id===row.id);",
    next: "P.snapshot=function(...a){const out=O.snapshot.apply(this,a),visible=new Set(out.units.map(u=>u.id)),team=a[0],unitLookup005=snapshotLookup005(this.units);for(const row of out.units){const u=unitLookup005(row.id);" },
  { id: 'HEX', old: "for(const row of snap.units||[]){const p=this.players.find(x=>x.id===row.id);if(!p){const u=this.units.find(x=>x.id===row.id);if(u?.hexSection206)",
    next: "const unitLookup005=snapshotLookup005(this.units);for(const row of snap.units||[]){const p=this.players.find(x=>x.id===row.id);if(!p){const u=unitLookup005(row.id);if(u?.hexSection206)" }
].map(row => ({ ...row, begin: '/* PERF005_SNAPSHOT_' + row.id + '_BEGIN */',
  end: '/* PERF005_SNAPSHOT_' + row.id + '_END */' }));
for (const row of transforms) row.block = row.begin + row.next + row.end;
const HELPER = '\n' + BEGIN + '\n' + snapshotLookup005.toString() + '\n' + END + '\n';
function once(source, from, to, label) {
  assert.equal(source.split(from).length, 2, 'One exact ' + label + ' required'); return source.replace(from, to);
}
function stripCore(source) {
  let out = source;
  if (out.includes(BEGIN)) out = once(out, HELPER, '', 'snapshot helper');
  else assert(!out.includes(END), 'Orphan snapshot helper marker');
  for (const row of transforms) {
    if (out.includes(row.begin)) out = once(out, row.block, row.old, row.id + ' unchanged snapshot block');
    else assert(!out.includes(row.end), 'Orphan snapshot decorator marker');
  }
  return out;
}
function patchCore(source) {
  const base = stripCore(source); let out = base;
  for (const row of transforms) out = once(out, row.old, row.block, row.id + ' snapshot input');
  out += HELPER;
  new vm.Script(out, { filename: 'perf005-snapshot-core.js' });
  assert.equal(stripCore(out), base, 'Exact snapshot source inverse'); return out;
}
function inRuntime(source, fn) {
  const range = A.browserCoreRange(source), body = source.slice(range.bodyStart, range.bodyEnd);
  return source.slice(0, range.bodyStart) + fn(body) + source.slice(range.bodyEnd);
}
function stripRuntime(source) { return inRuntime(source, stripCore); }
function patchRuntime(source) {
  const out = inRuntime(source, patchCore); new vm.Script(out, { filename: 'perf005-snapshot-runtime.js' });
  assert.equal(stripRuntime(out), stripRuntime(source), 'Exact snapshot runtime inverse'); return out;
}
module.exports = { BEGIN, END, HELPER, transforms, snapshotLookup005, patchCore, stripCore, patchRuntime, stripRuntime };
