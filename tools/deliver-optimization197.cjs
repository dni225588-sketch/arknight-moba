'use strict';
throw new Error("RETIRED_HISTORICAL_PUBLISHER: This version-specific historical entry is disabled. It must not promote game, deliver files, or rewrite published release records. Use the current isolated candidate and docs/workflow.md; historical source remains for audit.");
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const assert = require('node:assert/strict');

const author = 'D:/CodexBuild/ark-moba-pr190-ci';
const stage = 'D:/CodexBuild/ark-moba-art197';
const destination = 'C:/Users/20769/Desktop/项目/Arknight MOBA';
const read = p => JSON.parse(fs.readFileSync(p, 'utf8').replace(/^\uFEFF/, ''));
const sha = p => crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
assert(fs.statSync(destination).isDirectory());
const proofPaths = [
  `${stage}/verification/final-ready197.json`,
  `${stage}/verification/distribution197.json`,
  `${stage}/verification/pc-host197.json`,
  `${stage}/android/verification/apk-integrity197.json`,
  `${author}/reports/optimization197/fixed-benchmark-summary.json`,
];
const proofs = proofPaths.map(p => {
  const data = read(p);
  assert.equal(data.passed, true, p);
  return { path: p, sha256: sha(p) };
});
const host = read(proofPaths[2]);
assert.equal(host.ownedServerStopped, true);
assert.equal(host.ownedPortReleased, true);
const pc = read(proofPaths[1]);
const apk = read(proofPaths[3]);
const files = [
  { source: pc.file, name: '灰烬交汇_v1.9.7_资源优化版_PC.zip', bytes: pc.bytes, sha256: pc.sha256 },
  { source: apk.apk, name: 'Arknight-MOBA-v1.9.7-android.1.apk', bytes: apk.bytes, sha256: apk.sha256 },
];
function copyVerified(source, target, expected) {
  assert.equal(sha(source), expected, `Source hash: ${source}`);
  if (fs.existsSync(target)) assert.equal(sha(target), expected, `Existing destination differs: ${target}`);
  else fs.copyFileSync(source, target, fs.constants.COPYFILE_EXCL);
  assert.equal(sha(target), expected, `Copied hash: ${target}`);
}
for (const item of files) {
  assert.equal(fs.statSync(item.source).size, item.bytes);
  item.destination = path.join(destination, item.name);
  copyVerified(item.source, item.destination, item.sha256);
}
const docSource = `${author}/art-source/optimization197/README.md`;
const docTarget = path.join(destination, '灰烬交汇_v1.9.7_优化交接.md');
copyVerified(docSource, docTarget, sha(docSource));
const checksumTarget = path.join(destination, '灰烬交汇_v1.9.7_SHA256.txt');
const checksums = files.map(x => `${x.sha256}  ${x.name}`).join('\r\n') + '\r\n';
if (fs.existsSync(checksumTarget)) assert.equal(fs.readFileSync(checksumTarget, 'utf8'), checksums);
else fs.writeFileSync(checksumTarget, checksums, { flag: 'wx' });
const benchmark = read(proofPaths[4]);
const report = {
  passed: true,
  version: '1.9.7',
  build: 'ark-moba-release-197',
  deliveredAt: new Date().toISOString(),
  authorRoot: author,
  game: `${stage}/game`,
  runtimeSHA256: benchmark.candidateRuntime,
  freezeSHA256: sha(`${stage}/verification/game-freeze197.json`),
  files,
  handoff: { source: docSource, destination: docTarget, sha256: sha(docSource) },
  checksums: checksumTarget,
  proofs,
  measurements: {
    scope: 'Same PC, fixed ten-hero roster, fixed camera; single sample. JavaScript heap, not total process memory.',
    jsHeapBeforeBytes: benchmark.pc.before.heapBefore,
    jsHeapAfterBytes: benchmark.pc.after.heapBefore,
    jsHeapReductionPercent: (1 - benchmark.pc.after.heapBefore / benchmark.pc.before.heapBefore) * 100,
    domMutationsBefore2s: benchmark.pc.before.domMutations2s,
    domMutationsAfter2s: benchmark.pc.after.domMutations2s,
    playableStartupBeforeMs: benchmark.pc.before.playableStartupMs,
    playableStartupAfterMs: benchmark.pc.after.playableStartupMs,
  },
  androidPhysicalDeviceTested: false,
  limitations: ['Android signing, resources, native unit tests and desktop touch/WebAudio checks passed; physical-device long-match performance, thermals and crash behavior remain unverified.'],
};
const output = `${author}/reports/optimization197/delivery.json`;
fs.writeFileSync(output, JSON.stringify(report, null, 2) + '\n');
console.log(JSON.stringify({ passed: true, report: output, files, handoff: docTarget }, null, 2));
