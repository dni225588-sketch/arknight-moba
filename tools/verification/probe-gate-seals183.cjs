'use strict';
// Browser-only expression helper for the existing actual-game headless verifier.
// It checks the real MAP, rendered seal metadata and local23 Navigator, without
// altering production objects or opening a second browser.

function probeGateSeals183(options) {
  const must = (ok, text) => { if (!ok) throw Error('Sanctuary gate seals183: ' + text); };
  const ids = [
    'sanctuary-gate-seal183-a-east',
    'sanctuary-gate-seal183-a-north',
    'sanctuary-gate-seal183-e-west',
    'sanctuary-gate-seal183-e-south'
  ];
  const cases = [
    { id: ids[0], a: { x: -60, z: -81.5 }, b: { x: -36, z: -81.5 }, axis: 'z', from: -84.05945142, to: -78.88773424 },
    { id: ids[1], a: { x: -79, z: -60 }, b: { x: -79, z: -36 }, axis: 'x', from: -81.75181923, to: -76.58010206 },
    { id: ids[2], a: { x: 60, z: 80.5 }, b: { x: 36, z: 80.5 }, axis: 'z', from: 77.98768663, to: 83.1594038 },
    { id: ids[3], a: { x: 81.2, z: 60 }, b: { x: 81.2, z: 36 }, axis: 'x', from: 78.57141309, to: 83.74313026 }
  ];
  // 185 translates the complete highground rigidly; keep the independent old
  // gap fixtures and move them by the authoritative translation supplied by Node.
  for (const test of cases) {
    const team=test.id.includes('-a-')?'A':'E',d=options.baseTranslations?.[team];
    if(d){test.a={x:test.a.x+d.x,z:test.a.z+d.z};test.b={x:test.b.x+d.x,z:test.b.z+d.z};test.from+=d[test.axis];test.to+=d[test.axis];}
  }
  const root = mapDecor.getObjectByName('卡西米尔竞技场 / stadium');
  const meta = root?.userData.sanctuaryColumns183;
  const nav = local23?.nav;
  const walls = (MAP.walls23 || []).filter(w => w.sanctuarySeal183);
  const finitePoint = p => Number.isFinite(p?.x) && Number.isFinite(p?.z);
  const distance = (p, a, b) => {
    const x = b.x - a.x, z = b.z - a.z;
    const t = Math.max(0, Math.min(1, ((p.x - a.x) * x + (p.z - a.z) * z) / (x * x + z * z || 1)));
    return Math.hypot(p.x - a.x - x * t, p.z - a.z - z * t);
  };
  const edgeDistance = (p, ps) => Math.min(...ps.map((a, i) => distance(p, a, ps[(i + 1) % ps.length])));
  const inside = (p, ps) => edgeDistance(p, ps) <= 1e-6 || Arena160.inside(p, ps);
  const samePoints = (a, b) => a?.length === b?.length && a.every((p, i) =>
    finitePoint(p) && finitePoint(b[i]) && Math.hypot(p.x - b[i].x, p.z - b[i].z) < 1e-7);
  must(MAP.id === (options.expectedMapId||'summoners-rift-14-1') && nav?.arenaWalls160, 'actual selected arena Navigator is missing');
  must(walls.length === 4 && new Set(walls.map(w => w.id)).size === 4 && ids.every(id => walls.some(w => w.id === id)), 'expected exactly the four authored side-gap seals');
  must(meta?.seals?.length === 4 && meta.sealCount === 4, 'rendered seal count differs from authored map');
  must(meta.footprints?.length === 18, 'old highground islands unexpectedly changed count');
  if (options.expectedSeals) {
    must(options.expectedSeals.length === 4, 'invalid expected authoritative seal fixture');
    for (const expected of options.expectedSeals) {
      const actual = walls.find(w => w.id === expected.id);
      must(actual && samePoints(actual.points, expected.points), 'client/server map seal mismatch: ' + expected.id);
    }
  }
  const before = JSON.stringify({ map: MAP, solids: SOLIDS });
  const geometry = [];
  for (const wall of walls) {
    must(wall.collision !== false && wall.blocking28 !== false, 'seal collision disabled: ' + wall.id);
    const rendered = meta.seals.find(s => s.wallId === wall.id);
    const navWall = nav.arenaWalls160.find(w => w.id === wall.id);
    must(rendered && samePoints(rendered.points, wall.points), 'rendered seal does not use the collision footprint: ' + wall.id);
    must(navWall && samePoints(navWall.points, wall.points), 'navigation does not use the rendered seal polygon: ' + wall.id);
    must(Number.isFinite(rendered.height) && rendered.height >= 1.5, 'seal is not a visible wall: ' + wall.id);
    const upper = rendered.upperPoints;
    must(Array.isArray(upper) && upper.length >= 3 && upper.every(finitePoint), 'missing upper seal contour: ' + wall.id);
    let samples = 0, minInset = Infinity;
    for (let i = 0; i < upper.length; i++) {
      const a = upper[i], b = upper[(i + 1) % upper.length], count = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / .05));
      for (let j = 0; j <= count; j++) {
        const t = j / count, p = { x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t };
        must(inside(p, wall.points), 'upper seal overhangs walkable space: ' + wall.id);
        minInset = Math.min(minInset, edgeDistance(p, wall.points)); samples++;
      }
    }
    const midpoint = wall.points.reduce((p, q) => ({ x: p.x + q.x / wall.points.length, z: p.z + q.z / wall.points.length }), { x: 0, z: 0 });
    must(!nav.walkClear24(midpoint.x, midpoint.z), 'seal centre remains walkable: ' + wall.id);
    geometry.push({ wallId: wall.id, height: rendered.height, upperEdgeSamples: samples, minUpperInset: minInset });
  }
  const routeChecks = [];
  const checkRoute = (a, route, label) => {
    must(route.length > 0, 'no route around the seal: ' + label);
    let p = a;
    for (const q of route) {
      must(finitePoint(q) && nav.walkLine24(p, q), 'path segment crosses a wall: ' + label);
      p = q;
    }
  };
  for (const test of cases) {
    must(nav.walkClear24(test.a.x, test.a.z) && nav.walkClear24(test.b.x, test.b.z), 'test endpoints no longer walkable: ' + test.id);
    must(!nav.walkLine24(test.a, test.b) && !nav.walkLine24(test.b, test.a), 'side gap still directly traversable: ' + test.id);
    let slices = 0;
    const count = Math.ceil((test.to - test.from) / .125);
    for (let i = 0; i <= count; i++) {
      const coordinate = test.from + (test.to - test.from) * i / count;
      const a = { ...test.a, [test.axis]: coordinate }, b = { ...test.b, [test.axis]: coordinate };
      must(!nav.walkLine24(a, b), 'a narrow residual seam remains at ' + test.id + ' ' + coordinate);
      slices++;
    }
    const forward = nav.path(test.a, test.b), reverse = nav.path(test.b, test.a);
    must(forward.length > 1 && reverse.length > 1, 'path does not detour around seal: ' + test.id);
    checkRoute(test.a, forward, test.id + ' forward'); checkRoute(test.b, reverse, test.id + ' reverse');
    routeChecks.push({ id: test.id, bothDirectionsBlocked: true, sweptSlices: slices, forwardWaypoints: forward.length, reverseWaypoints: reverse.length });
  }
  const lanes = [];
  for (const lane of MAP.lanes) {
    must(['top', 'mid', 'bot'].includes(lane.id), 'unexpected lane fixture');
    for (const team of ['A', 'E']) {
      const points = lane.points;
      const a = team === 'A' ? points[0] : points[points.length - 1];
      const b = team === 'A' ? points[2] : points[points.length - 3];
      must(nav.walkClear24(a.x, a.z) && nav.walkClear24(b.x, b.z), 'lane gate endpoint blocked: ' + team + '/' + lane.id);
      must(nav.walkLine24(a, b) && nav.walkLine24(b, a), 'original three-lane gate is narrowed or blocked: ' + team + '/' + lane.id);
      const route = nav.path(a, b);
      must(route.length === 1, 'lane gate now needs a detour: ' + team + '/' + lane.id);
      lanes.push({ team, lane: lane.id, forwardAndReverseOpen: true, directPath: true });
    }
  }
  must(lanes.length === 6, 'missing one of the six main gate checks');
  must(before === JSON.stringify({ map: MAP, solids: SOLIDS }), 'read-only collision probes mutated map data');
  return { passed: true, authoredSideGapSeals: 4, geometry, routeChecks, mainGates: lanes, readOnly: true };
}

function expression(options = {}) {
  return '(' + probeGateSeals183.toString() + ')(' + JSON.stringify(options) + ')';
}

module.exports = { expression };
