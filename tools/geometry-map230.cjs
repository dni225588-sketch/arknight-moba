'use strict';
// MAP-230-01. Independent geometry checks for the stand-alone design preview.
const assert = require('node:assert/strict');
const fs = require('node:fs'), crypto = require('node:crypto');
const file = require.resolve('../art-source/map230/geometry.js'), G = require(file);
const sha = path => crypto.createHash('sha256').update(fs.readFileSync(path)).digest('hex');
const P = (x,y) => ({x,y}), norm = p => Math.hypot(p.x,p.y);
const distance = (a,b) => Math.hypot(a.x-b.x,a.y-b.y);
const close = (p,q) => assert(distance(p,q)<1e-8, JSON.stringify({p,q}));
const radial = (r,a) => P(r*Math.cos(a),r*Math.sin(a));
const limit = 21.3, reaction = .25, margin = .15, half = 24*Math.PI/180;
const b = P(0,-10), point = (r,a) => P(r*Math.cos(a),r*Math.sin(a)-10);
assert.deepEqual([G.R,G.foot,G.speed,G.boss,G.spawn,G.reach],[22,.7,11.13,b,P(0,10),33]);
for (const [x,y,u,v] of [[0,0,627,590],[0,-22,627,185],[0,22,627,1022],[-22,0,202,590],[22,0,1052,590]]) {
  close(G.project(P(x,y)),P(u,v));
  close(G.unproject(P(u,v)),P(x,y));
}
for (const a of [0,1,Math.PI/2,-3.1,Math.PI]) {
  for (const sign of [-1,1]) {
    for (const d of [half-.001,half,half+.001])
      assert.equal(G.inside(1,0,a,point(10,a+sign*d)),d<=half);
    for (const w of [2.999,3,3.001])
      assert.equal(G.inside(2,0,a,P(10,sign*(10-w*Math.SQRT2))),w<=3);
  }
  for (const r of [9.399,9.4,9.401]) {
    assert.equal(G.inside(3,0,a,radial(r,a)),r>=9.4);
    assert.equal(G.inside(3,1,a,radial(r,a)),r<=9.4);
  }
  for (const [id,step] of [[1,0],[2,0],[3,0],[3,1]])
    assert(!G.inside(id,step,Math.PI/2,P(0,22.001)));
}

// A straight escape is legal because the walkable disc is convex.
// Project onto the fan side facing the centre, then step past the edge.
// The nearer projection's squared radius <= |p|² cos²(half) + |boss|² sin²(half).
function fan(p,a) {
  const side = Math.cos(a)>=0 ? 1 : -1;
  const r = distance(b,p)*Math.cos(half), t = a+side*half;
  const q = point(r,t);
  return P(q.x-side*margin*Math.sin(t),q.y+side*margin*Math.cos(t));
}
// Orthogonal coordinates along the two beams. Nearest-disc projection
// cannot increase travel and keeps both components above the danger width.
function beams(p) {
  const push = d => (d<0?-1:1)*Math.max(Math.abs(d),3+margin);
  const u = push((p.x+p.y)/Math.SQRT2), v = push((p.x-p.y)/Math.SQRT2);
  return G.clamp(P((u+v)/Math.SQRT2,(u-v)/Math.SQRT2));
}
assert(Math.hypot(limit*Math.cos(half),10*Math.sin(half))+margin<limit);
assert((3+margin)*limit/Math.hypot(limit,3+margin)>3);
const ring = r => p => radial(r,Math.atan2(p.y,p.x));
const cases = [
  [1,0,1.65,(limit+10)*Math.sin(half)+margin,fan],
  [2,0,1.10,(3+margin)*Math.SQRT2,beams],
  [3,0,1.65,limit-9.4+margin,ring(9.4-margin)],
  [3,1,1.45,9.4+margin,ring(9.4+margin)]
].map(([id,step,time,bound,escape])=>{
  const budget = (time-reaction)*G.speed;
  assert.equal(G.duration(id,step),time);
  assert(bound<budget);
  return {id,step,time,bound,budget,escape,tested:0};
});
let samples = 0;
function check(p) {
  samples++;
  close(G.unproject(G.project(p)),p);
  close(G.clamp(p),p);
  const a = G.lock(p);
  if (distance(p,b)>1e-8) close(point(distance(p,b),a),p);
  assert(G.inside(1,0,a,p));
  for (const c of cases) {
    if (!G.inside(c.id,c.step,a,p)) continue;
    const q = c.escape(p,a);
    assert(norm(q)<=limit+1e-8 && distance(p,q)<=c.bound+1e-8);
    assert(!G.inside(c.id,c.step,a,q));
    c.tested++;
  }
}
check(b); check(G.spawn); check(P(0,0));
for (let i=0;i<360;i++) {
  const a = i*Math.PI/180;
  close(G.clamp(radial(50,a)),radial(limit,a));
  for (let j=1;j<=213;j++) check(radial(j/10,a));
}
assert(cases.every(c=>c.tested>0));
console.log(JSON.stringify({passed:true,task:'MAP-230-01',scope:'preview-plane only',samples,reaction,
  speed:G.speed,geometrySHA256:sha(file),harnessSHA256:sha(__filename),cases}));
