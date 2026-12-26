'use strict';

const assert = require('node:assert/strict');
const {createHash} = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');

const inputs = ['patch.cjs', 'partition.js', 'cull.js'].map(file => `art-source/perf217/${file}`);
const parts = [
  ['function performanceBatchMesh167(', 'function performanceMapAttached167(',
    '953e67ca6bfcc280a40d815eba686b9f157e19e8ee000ce223357743e32dbac7', 'partition.js'],
  ['function performanceCullMap167(', 'const performanceRender167=',
    '79dda5d30cb0b706ed106c82bf6c0f76d11e9fa771bf16aa1b564a2732dbddb7', 'cull.js']
];

function apply(runtime) {
  let result = runtime;
  for (const [begin, end, expected, file] of parts) {
    const first = result.indexOf(begin), last = result.indexOf(end, first);
    assert(first >= 0 && last > first && first === result.lastIndexOf(begin));
    const hash = createHash('sha256').update(result.slice(first, last)).digest('hex');
    assert.equal(hash, expected, `Unexpected parent implementation of ${begin}`);
    const replacement = fs.readFileSync(path.join(__dirname, file), 'utf8').trimEnd();
    result = result.slice(0, first) + replacement + '\n' + result.slice(last);
  }
  // These two static layers finish after the original map traversal. Gardens and
  // pit sanctuaries already request partitioning themselves when they are built.
  const builders = ["const mesh=batch.mesh(root,material,'云冠 / 高地拱廊墙与八角门灯');"];
  if (runtime.includes('function lateranoScene216(')) {
    builders.push("const mesh=batch.mesh(root,material,'拉特兰 / 双圣堂与泉水回廊');");
  }
  for (const anchor of builders) {
    assert.equal(result.split(anchor).length, 2, anchor);
    result = result.replace(anchor, () => anchor + '\n    performanceBatchMesh167(mesh);');
  }
  return result;
}

module.exports = {inputs, apply};
