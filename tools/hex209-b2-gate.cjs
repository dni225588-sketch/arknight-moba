'use strict';
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const W = require('./workflow.cjs');

const root = path.resolve(__dirname, '..');
const source = 'docs/releases/HEX-009-b2-source.json';
const inventory = 'docs/releases/HEX-009-b2-files.json';
const base = 'docs/releases/HEX-008-b1-source.json';
const hash = file => W.fileHash(path.resolve(root, file));
const read = file => JSON.parse(fs.readFileSync(path.resolve(root,file),'utf8').replace(/^\uFEFF/,''));

function frozenContext() {
  const candidate = {version:'2.0.7',source,inventory,sourceSHA256:hash(source),inventorySHA256:hash(inventory)};
  const ctx = W.context(root, candidate);
  const meta = ctx.meta;
  assert.equal(meta.version, '2.0.7');
  assert(meta.preview && meta.formalRelease === false && meta.mutableDevelopment === false);
  assert.equal(meta.baseSource, base);
  assert.equal(meta.baseSourceSHA256, hash(base));
  W.verifyGame(path.join(root, meta.game), ctx, {full:true});
  for (const [input, digest] of Object.entries(meta.sourceBuildInputs)) {
    assert.equal(hash(input), digest, input);
  }
  return ctx;
}

function check() {
  const state = read('docs/project-state.json');
  const candidate = state.candidate;
  assert.equal(state.task.id, 'HEX-009');
  assert.equal(state.task.authorized, true);
  assert.equal(candidate.status, 'frozen');
  assert.equal(candidate.source, source);
  assert.equal(candidate.inventory, inventory);
  const ctx = frozenContext(), meta = ctx.meta;
  assert.equal(ctx.entry.sourceSHA256,candidate.sourceSHA256);
  assert.equal(ctx.entry.inventorySHA256,candidate.inventorySHA256);
  const receipt = read(candidate.acceptance);
  const templates = read(state.rules.templates);
  W.receiptShape(receipt, ctx, {templates});
  assert.deepEqual(receipt.rules,W.rulesFP(root,state),'Acceptance rules changed');
  assert.equal(receipt.status, 'draft');
  const required = new Map(W.requiredCases(state.task.affected,templates).map(entry => [entry.id,entry]));
  assert.deepEqual(new Set(receipt.cases.map(row => row.id)),new Set(required.keys()), 'Missing required acceptance cases');
  for (const row of receipt.cases) {
    // The PC/APK integrity receipts bind the resulting binaries immediately before delivery.
    const spec = required.get(row.id);
    if (spec.phase === 'deliver' && spec.category === 'platform' && spec.surface === 'package-integrity' && row.status === 'not_run') continue;
    assert.equal(row.status, 'passed', row.id);
    assert(row.evidence.length > 0, row.id);
    for (const evidence of row.evidence) {
      assert.equal(hash(evidence.path), evidence.sha256, evidence.path);
      if (evidence.kind === 'report') {
        const report = read(evidence.path);
        assert(report.passed, evidence.path);
        assert.equal(report.runtimeSHA256, meta.runtimeSHA256, evidence.path);
      }
    }
  }
  return {schema:1, passed:true, previewOnly:true, formalRelease:false, releaseApproval:false,
    version:meta.version, game:meta.game, source, sourceSHA256:candidate.sourceSHA256,
    inventory, inventorySHA256:candidate.inventorySHA256, testedSourceFingerprint:W.fingerprint(meta),
    acceptance:{path:candidate.acceptance, sha256:hash(candidate.acceptance), status:receipt.status},
    files:Object.keys(ctx.inventory.files).length, limitations:receipt.limitations};
}

module.exports = {check,frozenContext};
if (require.main === module) console.log(JSON.stringify(check()).replace(/[^\x00-\x7f]/g,c=>'\u005c'+'u'+c.charCodeAt(0).toString(16).padStart(4,'0')));
