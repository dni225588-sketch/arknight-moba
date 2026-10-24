'use strict';
// Temporary selection ban only. Retain Jian's assets, tuning and installers.
const fs = require('node:fs'), path = require('node:path');
const U = require('./jian186-patch-utils.cjs');
const ROOT = path.resolve(__dirname, '..');
const flags = { disabled: true, previewOnly: true, excludeFromAIPool: true, unavailableReason: '暂时禁用 · 适配维护' };
function replace(source, before, after, label) {
  if (source.includes(after)) return source;
  U.uniqueIndex(source, before, label);
  return source.replace(before, after);
}
function lists(source) {
  return source.replaceAll("['weedy','texas2','amiya']", "['weedy','texas2','amiya','jian']")
    .replaceAll('["weedy","texas2","amiya"]', '["weedy","texas2","amiya","jian"]');
}
function buildConfig(source) {
  const heroes = U.jsonProperty(source, 0, 'heroes'), jian = heroes && U.jsonProperty(source, heroes.start, 'jian');
  if (!jian) throw Error('Jian config is not installed');
  const old = JSON.parse(source.slice(jian.start, jian.end));
  const next = { ...old, ...flags };
  return JSON.stringify(old) === JSON.stringify(next) ? source : source.slice(0, jian.start) + JSON.stringify(next) + source.slice(jian.end);
}
function buildCore(source) { return U.syntax(lists(source), 'jian-disabled189 core'); }
function buildServer(source) { return U.syntax(lists(source), 'jian-disabled189 server'); }
function buildRuntime(source) {
  let out = lists(source);
  const registration = 'HEROES.jian=ASSETS_JIAN186.heroes.jian.config;';
  out = replace(out, registration, registration + '/* JIAN_DISABLED189 */Object.assign(HEROES.jian,' + JSON.stringify(flags) + ');', 'Jian registration');
  out = replace(out, 'if(key==="amiya"&&!window.__REPLAY165?.active)', 'if((key==="amiya"||key==="jian")&&!window.__REPLAY165?.active)', 'Direct select guard');
  out = out.replace('tacticalNotice("阿米娅暂时禁用，请选择其他干员")', 'tacticalNotice("该干员暂时禁用，请选择其他干员")');
  out = replace(out, 'if(selHeroKey==="amiya"&&!window.__REPLAY165?.active)', 'if((selHeroKey==="amiya"||selHeroKey==="jian")&&!window.__REPLAY165?.active)', 'Offline start guard');
  out = out.replace('tacticalNotice("阿米娅暂时禁用，请选择其他干员")', 'tacticalNotice("该干员暂时禁用，请选择其他干员")');
  // The base selector/room dropdown do not inspect disabled metadata. Their
  // downstream BP lists already use the shared bans; exclude the temporary
  // maintenance entry before ordinary selection can retain a stale key.
  out = replace(out, 'const h=HEROES[k];const card=document.createElement("div");', 'const h=HEROES[k];if(k==="jian")continue;const card=document.createElement("div");', 'Main selector');
  out = replace(out, 'return Object.values(HEROES).map(h=>{const taken=roomTaken8', 'return Object.values(HEROES).filter(h=>h.key!=="jian").map(h=>{const taken=roomTaken8', 'Room selector');
  out = replace(out, 'label=key===\'amiya\'?\'暂时禁用 · 适配维护\'', 'label=[\'amiya\',\'jian\'].includes(key)?\'暂时禁用 · 适配维护\'', 'BP maintenance label');
  // Ensure offline CORE23 receives the same availability as the host config.
  out = replace(out, 'key:k,name:h.name,range:h.range,base:h.base,skills:h.skills}])),items:',
    'key:k,name:h.name,range:h.range,base:h.base,skills:h.skills,disabled:h.disabled,previewOnly:h.previewOnly,excludeFromAIPool:h.excludeFromAIPool,unavailableReason:h.unavailableReason}])),items:', 'Offline config flags');
  out = replace(out, "requested&&HEROES[requested]&&requested!=='amiya'?requested:'ulpian'", "requested&&HEROES[requested]&&requested!=='amiya'&&requested!=='jian'?requested:'ulpian'", 'Mobile URL preparation');
  out = replace(out, "HEROES[key]&&key!=='amiya'?key:'ulpian',serial=++MOBILE177.selectSerial", "HEROES[key]&&key!=='amiya'&&key!=='jian'?key:'ulpian',serial=++MOBILE177.selectSerial", 'Mobile selection');
  return U.syntax(out, 'jian-disabled189 runtime');
}
function prepare(root = ROOT) {
  const game = path.join(root, 'game'), hp = path.join(game, 'moba_single.html'), mp = path.join(game, 'assets-manifest.json');
  const html = fs.readFileSync(hp, 'utf8'), oldName = U.linkedRuntime(html), oldPath = path.join(game, 'assets', oldName);
  const old = fs.readFileSync(oldPath, 'utf8'), runtime = buildRuntime(old);
  const hash = U.sha256(runtime), name = 'runtime-05-' + hash.slice(0, 20) + '.js';
  const manifest = JSON.parse(fs.readFileSync(mp, 'utf8')), entry = manifest[oldName];
  if (!entry) throw Error('Linked runtime is absent from the manifest');
  delete manifest[oldName]; manifest[name] = { ...entry, bytes: Buffer.byteLength(runtime), mime: 'text/javascript' };
  const file = f => path.join(game, f), changes = [
    [file('lan-config.json'), buildConfig(fs.readFileSync(file('lan-config.json'), 'utf8'))],
    [file('lan-core.cjs'), buildCore(fs.readFileSync(file('lan-core.cjs'), 'utf8'))],
    [file('lan-server.cjs'), buildServer(fs.readFileSync(file('lan-server.cjs'), 'utf8'))],
    [path.join(game, 'assets', name), runtime], [hp, html.replaceAll(oldName, name)], [mp, JSON.stringify(manifest) + '\n']
  ];
  return { oldName, name, hash, bytes: Buffer.byteLength(runtime), changes, removals: name === oldName ? [] : [oldPath] };
}
if (require.main === module) {
  const plan = prepare(); console.log(JSON.stringify({ changed: U.commitFiles(plan.changes, plan.removals), runtime: plan.name, sha256: plan.hash, bytes: plan.bytes }));
}
module.exports = { flags, lists, buildConfig, buildCore, buildServer, buildRuntime, prepare };
