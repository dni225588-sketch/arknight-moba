'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const read = name => fs.readFileSync(path.join(__dirname, name), 'utf8');
const ids = ['ray', 'magallan', 'lee'];
const anchors = {
  REGISTER: 'const MAP_CATALOG17=',
  SUMMON_DRAW: '/* HEX206_NATIVE_DRAW */',
  CLIENT: 'window.__EXPANSION.ready=true;scoreInit();'
};

function unique(source, needle) {
  const at = source.indexOf(needle);
  assert(at >= 0 && source.indexOf(needle, at + needle.length) < 0, 'Unexpected trio client anchor ' + needle);
  return at;
}

function stripRuntime(source) {
  for (const key of Object.keys(anchors)) {
    const start = '\n/* TRIO209_' + key + '_BEGIN */\n';
    const end = '\n/* TRIO209_' + key + '_END */\n';
    if (!source.includes(start)) {
      assert(!source.includes(end), 'Orphan trio client boundary ' + key);
      continue;
    }
    const a = unique(source, start), b = unique(source, end);
    assert(b > a, 'Corrupt trio client block ' + key);
    source = source.slice(0, a) + source.slice(b + end.length);
  }
  return source;
}

function patchRuntime(source, config) {
  if (!config?.heroes?.lee) {
    const original = JSON.parse(read('../../.local/name208/game/lan-config.json'));
    config = require('./battle.cjs').patchConfig(original) || original;
  }
  const specs = {};
  for (const id of ids) {
    const h = config.heroes[id];
    assert(h?.base && h.skills?.length === 3 && h.talents?.length, 'Missing authoritative ' + id + ' configuration');
    specs[id] = h;
  }
  const code = {
    REGISTER: 'const TRIO209_SPECS=' + JSON.stringify(specs) + ';\n' + read('client-register.js'),
    SUMMON_DRAW: 'window.__TRIO209_CLIENT?.drawSummons();',
    CLIENT: '(function installTrio209(){\n' + ['client-ui.js', 'client-render.js','client-audio.js'].map(read).join('\n') + '\n})();'
  };
  const clean = stripRuntime(source);
  let out = clean;
  for (const [key, anchor] of Object.entries(anchors)) {
    const at = unique(out, anchor);
    const block = '\n/* TRIO209_' + key + '_BEGIN */\n' + code[key] + '\n/* TRIO209_' + key + '_END */\n';
    out = out.slice(0, at) + block + out.slice(at);
  }
  new vm.Script(out, {filename:'trio209-client.js'});
  assert.equal(stripRuntime(out), clean);
  return out;
}

module.exports = {patchRuntime, stripRuntime};
