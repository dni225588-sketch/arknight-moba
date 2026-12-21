'use strict';
// FX-237 is a local presentation layer on the delivered b21 tree. Its build and
// capability stay identical to 2.1.2 because neither config nor server changes.
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const W = require('./workflow.cjs');
const {browserCoreRange} = require('./add-theresis.cjs');
const root = path.resolve(__dirname, '..');
process.chdir(root);

const read = file => fs.readFileSync(file, 'utf8');
const json = file => JSON.parse(read(file));
const format = value => JSON.stringify(value, null, 2) + '\n';
const fresh = (file, content) => fs.writeFileSync(file, content, {flag:'wx'});
const stateFile = 'docs/project-state.json';
const initialState = read(stateFile);
const state = JSON.parse(initialState);
const {task, latestNativeDelivery: prior} = state;
const tag = process.argv[2];
assert(/^b[1-9]\d*$/.test(tag) && +tag.slice(1) >= 22, 'Use a new tag starting at b22');
assert.equal(task.id, 'FX-237');
assert.equal(task.status, 'in_progress');
assert.equal(task.authorized, true);
if (state.candidate) {
  assert(state.candidate.preview && state.candidate.source.startsWith('docs/releases/FX-237-'));
}
const id = task.id + '-' + tag;
const base = '.local/duke234/';
const game = base + tag + '/game';
const local = base + tag + '.json';
const source = 'docs/releases/' + id + '-source.json';
const inventory = 'docs/releases/' + id + '-files.json';
const acceptance = 'docs/acceptance/' + id + '.json';
for (const file of [base + tag, local, source, inventory, acceptance]) {
  assert(!fs.existsSync(file), 'Existing output: ' + file);
}

// Check both the published receipt and the specific local tree it certified.
assert.equal(prior.version, '2.1.2');
assert.equal(prior.receiptSHA256, 'fb6bf40cc8f38f7139e731e095ae0572ede49d3c8f35d0998450d5e99b27d3c7');
for (const key of ['receipt', 'source', 'inventory']) {
  assert.equal(W.fileHash(prior[key]), prior[key + 'SHA256'], key);
}
const delivery = json(prior.receipt);
assert(delivery.passed && delivery.formalRelease && !delivery.preview);
assert.equal(delivery.sourceReceipt, prior.source);
assert.equal(delivery.sourceSHA256, prior.sourceSHA256);
assert.equal(delivery.inventorySHA256, prior.inventorySHA256);
assert.equal(task.sourceBaseline, prior.source);
assert.equal(task.sourceSHA256, prior.sourceSHA256);
const ctx = W.context(root, prior);
const {meta: m} = ctx;
const {version} = m;
const b21 = json(base + 'b21.json');
assert.equal(b21.game, base + 'b21/game');
assert.equal(b21.game, m.game);
assert.equal(b21.source, m.testedCandidate);
assert.equal(b21.sourceSHA256, m.testedSHA256);
assert.deepEqual(W.context(root, b21).fp, delivery.fingerprint);
assert.deepEqual(ctx.fp, delivery.fingerprint);
W.verifyGame(path.resolve(m.game), ctx, {full:true});
const sourceBuildInputs = {...m.sourceBuildInputs};
for (const [file, hash] of Object.entries(sourceBuildInputs)) assert.equal(W.fileHash(file), hash, file);
for (const file of ['tools/build-fx237.cjs', 'tools/fx237.cjs', 'art-source/duke237/court.js']) {
  sourceBuildInputs[file] = W.fileHash(file);
}

const original = name => read(m.game + '/' + name);
const raw = original('assets/' + m.runtime);
const rt = require('./fx237.cjs').patch(raw);
const runtimeSHA256 = W.sha(rt);
assert.notEqual(runtimeSHA256, m.runtimeSHA256, 'Missing FX-237 patch');
for (const code of [raw, rt]) {
  const {bodyStart, bodyEnd} = browserCoreRange(code);
  assert.equal(W.sha(code.slice(bodyStart, bodyEnd)), m.embeddedCoreSHA256, 'Browser core changed');
}
const runtime = 'fx237-' + runtimeSHA256.slice(0, 16) + '.js';
const bs = original('assets/' + m.bootstrap).replaceAll(m.runtime, runtime);
const bootstrap = 'fx237-bootstrap-' + W.sha(bs).slice(0, 16) + '.js';
for (const [filename, body] of [[runtime, rt], [bootstrap, bs]]) new vm.Script(body, {filename});
const html = original('moba_single.html').replaceAll(m.runtime, runtime).replaceAll(m.bootstrap, bootstrap)
  .replace('血魔大君 · 开发模式</title>', '血魔大君特效 · 审核预览 · 未正式发布</title>')
  .replace('2.1.2 integrated cloud client', '2.1.2 preview').replace(m.releaseId, id);
assert(bs.includes(runtime) && html.includes(runtime) && html.includes(bootstrap));
assert(html.includes(id) && html.includes('审核预览 · 未正式发布') && html.includes('2.1.2 preview'));

const templates = json(state.rules.templates);
const scope = task.affected.map(row => ({
  ...row, requirements: task.requirements.filter(r => r.category === row.category).map(r => r.id)
}));
const cases = W.requiredCases(scope, templates).map(({review, ...row}) => ({
  ...row, status:'not_run', environment:{device:row.device}, evidence:[]
}));
assert.equal(cases.length, 12);
const files = {...ctx.inventory.files};
const manifest = json(m.game + '/assets-manifest.json');
for (const old of [m.runtime, m.bootstrap]) {
  delete files['assets/' + old];
  delete manifest[old];
}
// Never write through a shared link. Only the two scripts, HTML and the
// manifest are new. Unchanged asset files stay immutable as in DEV-236.
fs.mkdirSync(base + tag);
fs.mkdirSync(game + '/assets', {recursive:true});
function add(name, body) {
  const row = {bytes:Buffer.byteLength(body), sha256:W.sha(body)};
  fresh(game + '/' + name, body);
  files[name] = row;
  if (name.startsWith('assets/')) manifest[name.slice(7)] = {mime:'text/javascript', ...row};
}
add('assets/' + runtime, rt);
add('assets/' + bootstrap, bs);
add('moba_single.html', html);
add('assets-manifest.json', JSON.stringify(manifest) + '\n');
for (const [name, row] of Object.entries(files)) {
  if (row !== ctx.inventory.files[name]) continue;
  const src = m.game + '/' + name, dst = game + '/' + name;
  if (name.startsWith('assets/')) fs.linkSync(src, dst);
  else fs.copyFileSync(src, dst, fs.constants.COPYFILE_EXCL);
}
assert.equal(Object.keys(manifest).length, m.assets);
fresh(inventory, format({...ctx.inventory, runtimeSHA256, files}));
const inventorySHA256 = W.fileHash(inventory);
const {testedCandidate, testedSHA256, ...parent} = m;
const meta = {
  ...parent, game, createdAt:new Date().toISOString(), runtime, bootstrap, runtimeSHA256, sourceBuildInputs,
  releaseId:null, previewId:id, preview:true, formalRelease:false, mutableDevelopment:false,
  previousFormal:prior.source,
  releaseInput:{source:prior.source, sourceSHA256:prior.sourceSHA256, inventory:prior.inventory, inventorySHA256:prior.inventorySHA256},
  roots:Object.fromEntries(Object.keys(m.roots).map(k => [k, files[k]])),
  assetBytes:Object.values(manifest).reduce((n, item) => n + item.bytes, 0),
  fileInventorySHA256:inventorySHA256
};
fresh(source, format(meta));
const criticalNames = [...Object.keys(m.roots), 'assets/' + runtime, 'assets/' + bootstrap];
const candidate = {
  version, baseVersion:state.baseline.version, tag, game, previousFormal:prior.source,
  source, sourceSHA256:W.fileHash(source), inventory, inventorySHA256, acceptance,
  preview:true, formalRelease:false, status:'draft', targets:[], reviewRequired:false, userReviewed:false,
  mapArtId:b21.mapArtId, fingerprint:W.fingerprint(meta),
  critical:Object.fromEntries(criticalNames.map(k => [k, files[k].sha256]))
};
const built = W.context(root, candidate);
W.verifyGame(path.resolve(game), built, {full:true});
const receipt = {
  schema:1, id, version, status:'draft', scope, rules:W.rulesFP(root, state),
  fingerprint:built.fp, cases, limitations:['本机审核预览，未正式发布。']
};
W.receiptShape(receipt, built, {templates});
fresh(acceptance, format(receipt));
fresh(local, format(candidate));
if (state.candidate) state.localPreviewHistory.push(state.candidate);
state.candidate = candidate;
state.updatedAt = new Date().toISOString();
task.stage = 'verification';
state.nextAction = task.nextAction = '复核血魔大君特效在电脑和模拟触屏上的时序、范围、音效与消散。';
assert(read(stateFile) === initialState, 'Project state changed while building. Reconcile the verified candidate manually.');
fs.writeFileSync(stateFile, format(state));
console.log(id, runtimeSHA256, cases.length);
