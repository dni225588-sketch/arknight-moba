'use strict';
// PERF-005 R3/R4: client/Spine preservation proof. No browser, cadence changes,
// library patching or asset rewriting. Dynamic gameplay remains a separate test.
const fs = require('node:fs'), path = require('node:path'), assert = require('node:assert/strict');
const W = require('./workflow.cjs'), A = require('./add-theresis.cjs');
const root = path.resolve(__dirname, '..'), BASE = 'docs/releases/PERF-004-b2-source.json';
const BASE_SHA = '1c91d52aa2ec68f559d804baf678d8a3fbc919cd9866f6ffbbe58db84f2fcede';
const args = {};
for (const x of process.argv.slice(2)) {
  const m = /^--(source|out)=(.+)$/.exec(x); assert(m && !Object.hasOwn(args, m[1])); args[m[1]] = m[2];
}
const sourceFile = args.source || BASE, output = args.out || 'reports/perf005/spine-audit.json';
const read = p => fs.readFileSync(path.join(root, p)), json = p => JSON.parse(read(p));
const hash = p => W.sha(read(p));
assert.equal(hash(BASE), BASE_SHA); assert(!fs.existsSync(path.join(root, output)), 'Fresh audit evidence required');
const base = json(BASE), target = json(sourceFile);
const inventoryFor = p => p.replace(/-source\.json$/, '-files.json');
const bi = json(inventoryFor(BASE)), ti = json(inventoryFor(sourceFile));
assert.equal(hash(inventoryFor(BASE)), base.fileInventorySHA256); assert.equal(hash(inventoryFor(sourceFile)), target.fileInventorySHA256);
const bs = read(base.game + '/assets/' + base.runtime).toString();
const ts = read(target.game + '/assets/' + target.runtime).toString();
assert.equal(W.sha(bs), base.runtimeSHA256); assert.equal(W.sha(ts), target.runtimeSHA256);
const outsideCore = (s, meta) => {
  const r = A.browserCoreRange(s);
  return (s.slice(0, r.bodyStart) + '\n<CORE23-BODY>\n' + s.slice(r.bodyEnd)).split(meta.capability).join('<CAPABILITY>');
};
assert.equal(outsideCore(ts, target), outsideCore(bs, base), 'All client code outside CORE23/capability must remain exact');
const blocks = [
  ['skeleton-step-prepare-clock-policy', '/* SKELETON_PERF1513:', 'function fxPPU'],
  ['projection-native-pose-and-main-overlay', 'function fxPPU', '/* KALTSIT201_CORPSE_DRAW_BEGIN */'],
  ['mirrored-native-world-transform', '/* Mirroring the complete posed skeleton', '/* Original acast_attack_01_trail'],
  ['foreground-native-layer-idle-policy', '/* PERF205_FOREGROUND_IDLE_BEGIN */', '/* PERF205_FOREGROUND_IDLE_END */'],
  ['player-hud-layout-visibility-policy', '/* PLAYERHUD194_BEGIN */', '/* PLAYERHUD194_END */']
];
const extract = (s, begin, end) => {
  assert.equal(s.split(begin).length, 2); assert.equal(s.split(end).length, 2);
  const at = s.indexOf(begin), stop = s.indexOf(end, at); assert(stop > at); return s.slice(at, stop + end.length);
};
const components = blocks.map(([name, begin, end]) => {
  const a = extract(bs, begin, end), b = extract(ts, begin, end); assert.equal(a, b, name + ' changed');
  return { name, sourceSHA256: W.sha(a), targetSHA256: W.sha(b), bytes: Buffer.byteLength(a), exact: true };
});
const inheritedAssets = Object.keys(bi.files).filter(p => p.startsWith('assets/') && ![base.runtime, base.bootstrap].includes(p.slice(7))).sort();
for (const p of inheritedAssets) assert.deepEqual(ti.files[p], bi.files[p], 'Inherited resource inventory differs: ' + p);
const scripts = [...read(base.game + '/moba_single.html').toString().matchAll(/\bsrc=["'](assets\/[^"']+\.js)["']/g)]
  .map(m => m[1]).filter(p => ![base.runtime, base.bootstrap].includes(p.slice(7)));
const libraries = scripts.map(p => {
  const bytes = read(base.game + '/' + p), targetBytes = read(target.game + '/' + p);
  assert.equal(W.sha(bytes), bi.files[p].sha256); assert.equal(W.sha(targetBytes), bi.files[p].sha256);
  return { file: p, sha256: W.sha(bytes), bytes: bytes.length,
    spineParser: bytes.includes(Buffer.from('SkeletonBinary.prototype.readSkeletonData')),
    animationState: bytes.includes(Buffer.from('AnimationState.prototype.apply')), exact: true };
});
assert(libraries.some(x => x.spineParser && x.animationState), 'Original Spine parser/AnimationState library missing');
const nativeLiterals = [...new Set([...bs.matchAll(/["']?(?:skel|atlas|png)["']?\s*:\s*["'](assets\/[^"']+)["']/g)].map(m => m[1]))].sort();
// An authored dynamic prefix (e.g. 'assets/enemy_raw/' + id) is not a complete
// filename. Its expression is bound by outsideCore equality and all frozen
// resource declarations by the inherited inventory comparison, not a fake read.
const nativeInputs = nativeLiterals.filter(p => /\.(?:bin|txt|atlas|skel|png)$/i.test(p));
const dynamicNativePrefixes = nativeLiterals.filter(p => !nativeInputs.includes(p));
assert(nativeInputs.length > 10, 'Native source input extraction unexpectedly empty');
for (const p of nativeInputs) {
  assert(bi.files[p] && ti.files[p], 'Native input not inventoried: ' + p);
  assert.equal(hash(base.game + '/' + p), bi.files[p].sha256);
  assert.equal(hash(target.game + '/' + p), bi.files[p].sha256);
}
assert.equal(target.mapSHA256, base.mapSHA256); assert.equal(target.solidsSHA256, base.solidsSHA256);
const report = {
  schema: 1, id: 'PERF-005-client-spine-preservation', taskId: 'PERF-005', requirements: ['PERF-005-R3', 'PERF-005-R4'],
  kind: sourceFile === BASE ? 'Read-only source/historical hotspot audit' : 'Actual candidate client/Spine byte preservation',
  passed: true, createdAt: new Date().toISOString(), sourceReceipt: { path: BASE, sha256: BASE_SHA },
  targetReceipt: { path: sourceFile, sha256: hash(sourceFile) }, sourceRuntimeSHA256: base.runtimeSHA256,
  runtimeSHA256: target.runtimeSHA256, fingerprint: W.fingerprint(target), harnessSHA256: hash('tools/test-perf005-spine-integrity.cjs'),
  decisions: { spinePatchCreated: false, originalSpineLibraryChanged: false, frameCadenceChanged: false,
    activeAnimationApplySkipped: false, modelScaleOrLayerChanged: false, DOMCacheIntroduced: false },
  observedExistingPolicy: [
    'skeletonStep1513 keeps state.update and callbacks; visible rigs apply once and defer world transform to poseSkeleton.',
    'Only inactive stable loops without listeners/queue/mixing take the inherited fast-forward path; draw prepares their current pose immediately.',
    'Local battle/walk aliases and remote walk aliases already have duplicate-state guards.',
    'Small death-rig pre-pose world transforms exist, but no material broad-frame benefit is established; this round leaves them exact.'
  ],
  DOMAndProjectionScope: [
    'fxPPU/projectNorm are camera projections, not DOM reads. Orthographic replacement/cache would need an explicit floating-point/resize contract and is not added.',
    'Historical getBoundingClientRect samples primarily descend from live renderForeground and PLAYERHUD194.visible, plus objectiveBuffPosition163.',
    'Foreground reads one rectangle per live invocation; PC HUD repeated reads cross overhead/tactical DOM phases. No blind whole-frame cache is justified.',
    'Mobile placePhone has some same-read-phase duplicate rectangles, but it is outside this round PC hotspot. No mobile patch is added.'
  ],
  checks: { outsideCoreAndCapabilityExact: true, clientComponentsExact: true,
    originalScriptLibrariesActualBytesExact: true, nativeInputActualBytesExact: true,
    inheritedAssetInventoryExact: true, mapAndSolidsExact: true }, components, libraries,
  resources: { inheritedAssetFiles: inheritedAssets.length,
    inheritedInventorySHA256: W.sha(JSON.stringify(inheritedAssets.map(p => [p, bi.files[p]]))),
    nativeInputsActualBytesChecked: nativeInputs.length,
    dynamicNativePrefixesBoundByClientAndInventory: dynamicNativePrefixes,
    nativeInputManifestSHA256: W.sha(JSON.stringify(nativeInputs.map(p => [p, bi.files[p]]))) },
  limitations: [
    'Historical CPU attribution is a direction clue, not a new B2/candidate GPU measurement or improvement claim.',
    'Exact client/library/resource equivalence proves no new Spine clock/event/scale/layer implementation changes. It does not execute every animation or certify skill/event timing in changed gameplay.',
    'No browser, standalone rig test, frame skipping, client patch, package, deployment, cleanup or push is performed by this helper.'
  ]
};
fs.mkdirSync(path.dirname(path.join(root, output)), { recursive: true });
fs.writeFileSync(path.join(root, output), JSON.stringify(report, null, 2) + '\n', { flag: 'wx' });
console.log(JSON.stringify({ passed: true, output, runtimeSHA256: target.runtimeSHA256,
  libraries: libraries.length, actualNativeInputs: nativeInputs.length, inheritedAssets: inheritedAssets.length,
  noSpineOrClientPatch: true }));
