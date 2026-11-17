'use strict';

// Source-only authoring transform. Callers own the result; never edits a game.
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const A = require('../../tools/add-theresis.cjs');
const { installTalulah202 } = require('./core.js');
const spec = JSON.parse(fs.readFileSync(path.join(__dirname, 'spec.json'), 'utf8'));

const BEGIN = '/* TALULAH202_CORE_BEGIN */';
const END = '/* TALULAH202_CORE_END */';
const ANCHOR = 'absorbed171+=theresisAbsorbed;';
const HOOK = 'const talulahAbsorbed202=this.fountainPulseTarget199===u.id?0:this.talulahAbsorb202?.(p,u,dmg)||0;dmg-=talulahAbsorbed202;absorbed171+=talulahAbsorbed202;';
const PHASING = 'const phasing=(m,u)=>u?.forcedMoveUntil153>m.t';
const DASH_PHASING = "const phasing=(m,u)=>(u?.hero==='talulah'&&!!u?.talulah202?.dash)||u?.forcedMoveUntil153>m.t";
const block = () => `${BEGIN}\n(${installTalulah202.toString()})(Match,${JSON.stringify(spec)});\n${END}`;
function once(s, a, b) {
  assert.equal(s.split(a).length, 2, `Expected one Talulah core anchor: ${a.slice(0, 70)}`);
  return s.replace(a, b);
}
function stripCore(source) {
  let s = source;
  if (s.includes(BEGIN) || s.includes(END)) {
    s = once(s, `\n${block()}\n`, '');
    s = once(s, ANCHOR + HOOK, ANCHOR);
    s = once(s, DASH_PHASING, PHASING);
  } else {
    assert(!s.includes(HOOK), 'Found hook without the Talulah module');
  }
  return s;
}
function patchCore(source) {
  const base = stripCore(source);
  const result = once(once(base, ANCHOR, ANCHOR + HOOK), PHASING, DASH_PHASING) + `\n${block()}\n`;
  new vm.Script(result, { filename: 'talulah202-isolated-core.js' });
  assert.equal(stripCore(result), base, 'Talulah core transform must be reversible');
  return result;
}
function mapBody(source, transform) {
  const range = A.browserCoreRange(source);
  return source.slice(0, range.bodyStart) + transform(source.slice(range.bodyStart, range.bodyEnd)) + source.slice(range.bodyEnd);
}
const patchRuntime = s => mapBody(s, patchCore);
const stripRuntime = s => mapBody(s, stripCore);
module.exports = { BEGIN, END, ANCHOR, HOOK, block, patchCore, stripCore, patchRuntime, stripRuntime };
