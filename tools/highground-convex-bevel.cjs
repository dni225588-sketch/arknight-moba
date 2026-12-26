'use strict';
// Pure geometry helper for experimental inward corner cuts; does not touch maps.
const assert = require('assert/strict');
function cutConvexCorners(points, upper, indices, distance) {
  assert(points.length >= 3 && upper.length === points.length && distance > 0);
  const signed = points.reduce((s, p, i) => { const q = points[(i + 1) % points.length]; return s + p.x * q.z - q.x * p.z; }, 0);
  assert(Math.abs(signed) > 1e-8);
  const selected = new Set(indices), result = [], mappedUpper = [];
  assert.equal(selected.size, indices.length);
  assert(indices.every(i => Number.isInteger(i) && i >= 0 && i < points.length));
  function toward(a, b) {
    const len = Math.hypot(b.x - a.x, b.z - a.z);
    assert(len > 2 * distance, 'cut too large for adjacent segment');
    return { x: a.x + (b.x - a.x) * distance / len, z: a.z + (b.z - a.z) * distance / len };
  }
  points.forEach((p, i) => {
    const u = upper[i];
    if (!selected.has(i)) { result.push(p); mappedUpper.push(u); return; }
    const prev = points[(i + points.length - 1) % points.length], next = points[(i + 1) % points.length];
    const cross = (p.x - prev.x) * (next.z - p.z) - (p.z - prev.z) * (next.x - p.x);
    assert(cross * signed > 1e-8, 'only convex vertices may be cut');
    result.push(toward(p, prev), toward(p, next));
    mappedUpper.push(u, { ...u });
  });
  return { points: result, upper: mappedUpper };
}
module.exports = { cutConvexCorners };
