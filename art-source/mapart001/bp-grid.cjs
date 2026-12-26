'use strict';
const assert = require('node:assert/strict');

const selector = '#draftPanel149s.bpBroadcast1516.bpBroadcast1516.bpBroadcast1516 .draftGrid149s';
const before = selector + '{padding:6px 12px 10px!important;display:grid!important;grid-template-columns:';
// Size each implicit row to its portrait button. Phone layouts retain their own !important row rules.
const after = before.replace('grid-template-columns:', 'grid-auto-rows:max-content;grid-template-columns:');

function replaceOnce(runtime, from, to) {
  assert.equal(runtime.split(from).length, 2, 'Expected one draft roster grid layout');
  assert(!runtime.includes(to), 'Draft roster row layout already changed');
  return runtime.replace(from, () => to);
}

module.exports = {
  transform: runtime => replaceOnce(runtime, before, after),
  strip: runtime => replaceOnce(runtime, after, before)
};
