// CITY187_BOUNDARY_BEGIN
// The source wall is a facade, not a volume. A separate sealed stone support
// carries the original facades and continues below the exposed board edge.
function cityBoundaryArea187(ps) {
  return ps.reduce((n, a, i) => { const b = ps[(i + 1) % ps.length]; return n + a.x * b.z - b.x * a.z; }, 0) / 2;
}
function cityBoundaryClean187(points) {
  let ps = points.map(p => ({ x: p.x, z: p.z }));
  for (let pass = 0; pass < 5; pass++) {
    const next = ps.filter((b, i) => {
      const a = ps[(i + ps.length - 1) % ps.length], c = ps[(i + 1) % ps.length];
      return Math.hypot(b.x - a.x, b.z - a.z) > 1e-7 &&
        Math.abs((b.x - a.x) * (c.z - b.z) - (b.z - a.z) * (c.x - b.x)) > 1e-7;
    });
    if (next.length === ps.length || next.length < 3) break;
    ps = next;
  }
  if (cityBoundaryArea187(ps) < 0) ps.reverse();
  return ps;
}
function cityBoundaryCrossing187(a, b, c, d) {
  const dx = b.x - a.x, dz = b.z - a.z, ex = d.x - c.x, ez = d.z - c.z;
  const det = dx * ez - dz * ex;
  if (Math.abs(det) < 1e-10) return null;
  const ax = c.x - a.x, az = c.z - a.z, t = (ax * ez - az * ex) / det, u = (ax * dz - az * dx) / det;
  if (t <= 1e-8 || t >= 1 - 1e-8 || u <= 1e-8 || u >= 1 - 1e-8) return null;
  return { x: a.x + dx * t, z: a.z + dz * t };
}
function cityBoundaryOffset187(ps, width) {
  if (!width) return ps.map(p => ({ ...p }));
  let result = ps.map((b, i) => {
    const a = ps[(i + ps.length - 1) % ps.length], c = ps[(i + 1) % ps.length];
    const l0 = Math.hypot(b.x - a.x, b.z - a.z), l1 = Math.hypot(c.x - b.x, c.z - b.z);
    const n0 = { x: (b.z - a.z) / l0, z: -(b.x - a.x) / l0 }, n1 = { x: (c.z - b.z) / l1, z: -(c.x - b.x) / l1 };
    const divisor = 1 + n0.x * n1.x + n0.z * n1.z;
    if (divisor < .15) throw Error('City187 boundary contains an unsupported reversing corner');
    return { x: b.x + width * (n0.x + n1.x) / divisor, z: b.z + width * (n0.z + n1.z) / divisor };
  });
  // Outward offsets swallow the very short navgrid notches. Remove the small
  // closed offset loop, retaining the larger surrounding polygon, not the map.
  for (let pass = 0; pass < 40; pass++) {
    let repaired = false;
    for (let i = 0; i < result.length && !repaired; i++) for (let j = i + 2; j < result.length; j++) {
      if (i === 0 && j === result.length - 1) continue;
      const hit = cityBoundaryCrossing187(result[i], result[(i + 1) % result.length], result[j], result[(j + 1) % result.length]);
      if (!hit) continue;
      const a = result.slice(0, i + 1).concat([hit], result.slice(j + 1));
      const b = [hit].concat(result.slice(i + 1, j + 1));
      result = Math.abs(cityBoundaryArea187(a)) > Math.abs(cityBoundaryArea187(b)) ? a : b;
      repaired = true; break;
    }
    if (!repaired) return cityBoundaryClean187(result);
  }
  throw Error('City187 outward boundary offset did not converge');
}
function cityBoundaryPointInside187(p, ps) {
  let yes = false;
  for (let i = 0, j = ps.length - 1; i < ps.length; j = i++) {
    const a = ps[i], b = ps[j]; if ((a.z > p.z) !== (b.z > p.z) && p.x < (b.x - a.x) * (p.z - a.z) / (b.z - a.z) + a.x) yes = !yes;
  }
  return yes;
}
function cityBoundaryEdgeDistance187(p, ps) {
  let best = Infinity;
  for (let i = 0; i < ps.length; i++) {
    const a = ps[i], b = ps[(i + 1) % ps.length], dx = b.x - a.x, dz = b.z - a.z,
      t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.z - a.z) * dz) / (dx * dx + dz * dz || 1)));
    best = Math.min(best, Math.hypot(p.x - a.x - dx * t, p.z - a.z - dz * t));
  }
  return best;
}
function cityBoundarySegmentSafe187(a, b, source) {
  const cuts = [0, 1], dx = b.x - a.x, dz = b.z - a.z;
  for (let i = 0; i < source.length; i++) {
    const c = source[i], d = source[(i + 1) % source.length], ex = d.x - c.x, ez = d.z - c.z, det = dx * ez - dz * ex;
    if (Math.abs(det) < 1e-12) continue;
    const cx = c.x - a.x, cz = c.z - a.z, t = (cx * ez - cz * ex) / det, u = (cx * dz - cz * dx) / det;
    if (t > 0 && t < 1 && u >= -1e-8 && u <= 1 + 1e-8) cuts.push(t);
  }
  cuts.sort((a, b) => a - b);
  for (let i = 1; i < cuts.length; i++) {
    const t = (cuts[i - 1] + cuts[i]) / 2, p = { x: a.x + dx * t, z: a.z + dz * t };
    if (cityBoundaryPointInside187(p, source) && cityBoundaryEdgeDistance187(p, source) > 1e-6) return false;
  }
  return true;
}
function cityBoundarySmooth187(source) {
  let result = cityBoundaryOffset187(source, .24);
  for (let pass = 0; pass < 12; pass++) {
    let changed = false;
    for (let i = 0; i < result.length && result.length > 12; i++) {
      const a = result[(i + result.length - 1) % result.length], b = result[i], c = result[(i + 1) % result.length],
        dx = c.x - a.x, dz = c.z - a.z, len = Math.hypot(dx, dz),
        deviation = Math.abs(dx * (b.z - a.z) - dz * (b.x - a.x)) / Math.max(1e-8, len);
      if (len > 24 || deviation > 1.1 || !cityBoundarySegmentSafe187(a, c, source)) continue;
      let close = true;
      for (let k = 0, steps = Math.ceil(len / .6); k <= steps; k++) {
        const t = k / Math.max(1, steps), p = { x: a.x + dx * t, z: a.z + dz * t };
        if (cityBoundaryEdgeDistance187(p, source) > 1.12) { close = false; break; }
      }
      if (!close) continue;
      result.splice(i, 1); changed = true; i--;
    }
    if (!changed) break;
  }
  for (let i = 0; i < result.length; i++) if (!cityBoundarySegmentSafe187(result[i], result[(i + 1) % result.length], source))
    throw Error('City187 upper wall entered the original inner contour');
  return cityBoundaryClean187(result);
}
function cityBoundaryRay187(points, angle) {
  const ux = Math.cos(angle), uz = Math.sin(angle); let radius = -Infinity;
  for (let i = 0; i < points.length; i++) {
    const a = points[i], b = points[(i + 1) % points.length], dx = b.x - a.x, dz = b.z - a.z, det = ux * dz - uz * dx;
    if (Math.abs(det) < 1e-10) continue;
    const r = (a.x * dz - a.z * dx) / det, t = (a.x * uz - a.z * ux) / det;
    if (r > 0 && t >= -1e-8 && t <= 1 + 1e-8) radius = Math.max(radius, r);
  }
  if (!Number.isFinite(radius)) throw Error('City187 boundary ray missed its source contour');
  return { x: ux * radius, z: uz * radius };
}
function cityBoundaryArc187(points, from, to) {
  // An outward offset need not remain angularly monotone at a short notch.
  // Sorting its vertices by angle would cut off a corner and make a thin wall.
  const clip = (ps, angle, positive) => {
    const ux = Math.cos(angle), uz = Math.sin(angle), result = [];
    const value = p => (ux * p.z - uz * p.x) * (positive ? 1 : -1);
    for (let i = 0; i < ps.length; i++) {
      const a = ps[i], b = ps[(i + 1) % ps.length], da = value(a), db = value(b), ia = da >= -1e-8, ib = db >= -1e-8;
      if (ia) result.push(a);
      if (ia !== ib) { const t = da / (da - db); result.push({ x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t }); }
    }
    return result;
  };
  const clipped = clip(clip(points, from, true), to, false).filter(p => Math.hypot(p.x, p.z) > 1e-5);
  const first = cityBoundaryRay187(points, from), last = cityBoundaryRay187(points, to);
  let start = -1, end = -1;
  clipped.forEach((p, i) => { if (Math.hypot(p.x - first.x, p.z - first.z) < 1e-5) start = i; if (Math.hypot(p.x - last.x, p.z - last.z) < 1e-5) end = i; });
  if (start < 0 || end < 0) throw Error('City187 sample clipping lost an original contour endpoint');
  const arc = []; for (let i = start; ; i = (i + 1) % clipped.length) { arc.push(clipped[i]); if (i === end) break; if (arc.length > clipped.length) throw Error('City187 sample contour did not close'); }
  return arc;
}
function cityBoundaryPlan187(walls, hx, hz, mode = 'all') {
  const source = arenaBoundaryPlan182(walls, hx, hz);
  const inner = cityBoundaryClean187(source.ring.map(v => ({ x: v.inner[0], z: v.inner[1] })));
  const upper = cityBoundarySmooth187(inner), sample = mode === 'sample', interval = [-.91, .15], full = !sample;
  const widths = [0, .16, 2.04, 2.2, 2.4, 2.65], loops = new Map();
  for (const width of widths) {
    const loop = cityBoundaryOffset187(upper, width);
    loops.set(width, sample ? cityBoundaryArc187(loop, ...interval) : loop);
  }
  loops.set('baseInner', sample ? cityBoundaryArc187(inner, ...interval) : inner);
  return { source, inner, upper, loops, full, sampleInterval: interval, hx, hz,
    width: 2.2, coreWidth: 1.88, capWidth: 2.4, foundationWidth: 2.65, height: 4.0, bottom: -2.42,
    facadeSetback: .135, baseHeight: .30, capBase: 3.78, capBed: 3.98, waistBase: 1.98, waistTop: 2.10, pierHeight: 4.8 };
}

// Material-only review: every changed triangle remains wholly within this
// 26 WU run by boundary-front. Do not tint a giant ring triangle by its centre:
// interpolation would otherwise carry a claimed "sample" around the map.
const CITY_BOUNDARY_SAMPLE188 = { x0: 133, x1: 140, z0: -43, z1: -17, site: 'boundary-front' };
function cityBoundaryTone188(data, plan, piers, mode) {
  const report = { revision: 'city188-static-stone-facets-v1', mode, group: 'stone',
    sampleBounds: { ...CITY_BOUNDARY_SAMPLE188 }, changedTriangles: 0, changedVertices: 0, contactVertices: 0,
    skippedPartialTriangles: 0, zones: {}, changedBounds: null, geometryChanged: false, nativeMaterialsChanged: false,
    textureChanged: false, newTextures: 0, newDrawCalls: 0, newLights: 0, castsNewShadows: false, noPerFrameWork: true };
  if (mode !== 'sample' && mode !== 'all') return report;
  const b = CITY_BOUNDARY_SAMPLE188, inside = p => p[0] >= b.x0 && p[0] <= b.x1 && p[2] >= b.z0 && p[2] <= b.z1;
  const pierGrid = new Map(), cell = 4;
  for (const p of piers) {
    const key = Math.floor(p.x / cell) + ',' + Math.floor(p.z / cell);
    if (!pierGrid.has(key)) pierGrid.set(key, []); pierGrid.get(key).push(p);
  }
  const contact = p => {
    if (p[1] < plan.capBase || p[1] > plan.height + .001) return 1;
    let weight = 0;
    const gx = Math.floor(p[0] / cell), gz = Math.floor(p[2] / cell);
    for (let x = gx - 1; x <= gx + 1; x++) for (let z = gz - 1; z <= gz + 1; z++)
      for (const pier of pierGrid.get(x + ',' + z) || []) {
        const r = Math.hypot(p[0] - pier.x, p[2] - pier.z);
        weight = Math.max(weight, Math.max(0, Math.min(1, (1.18 - r) / .68)));
      }
    // A restrained local contact term, not a projected fake directional shadow.
    // It is baked into existing colours once and works identically on phones.
    return 1 - weight * .14;
  };
  for (let i = 0; i < data.indices.length; i += 3) {
    const ids = data.indices.slice(i, i + 3), ps = ids.map(id => data.positions.slice(id * 3, id * 3 + 3));
    if (mode === 'sample' && !ps.every(inside)) {
      if (ps.some(inside)) report.skippedPartialTriangles++;
      continue;
    }
    const y = ps.reduce((n, p) => n + p[1] / 3, 0), maxY = Math.max(...ps.map(p => p[1]));
    const ny = data.normals[ids[0] * 3 + 1];
    let zone, tone;
    if (ny < -.55) { zone = 'recessed-soffit'; tone = [.53, .59, .65]; }
    else if (ny > .55) {
      if (y >= plan.height - .001) { zone = 'warm-white-capstone'; tone = [1.0, .975, .935]; }
      else if (y >= plan.capBed - .001) { zone = 'recessed-cap-joints'; tone = [.76, .80, .84]; }
      else if (y >= plan.waistTop - .001) { zone = 'waist-ledge'; tone = [.88, .89, .88]; }
      else { zone = 'foundation-ledge'; tone = [.74, .78, .81]; }
    } else if (maxY <= plan.baseHeight + .001) { zone = 'cool-grounded-foot'; tone = [.55, .61, .67]; }
    else if (y >= plan.capBase - .001) { zone = 'capstone-edge'; tone = [.88, .89, .87]; }
    else if (y >= plan.waistBase && y <= plan.waistTop) { zone = 'waist-edge'; tone = [.80, .82, .82]; }
    else if (y < plan.waistBase) { zone = 'lower-stone-body'; tone = [.73, .77, .80]; }
    else { zone = 'upper-stone-body'; tone = [.81, .84, .86]; }
    report.zones[zone] = (report.zones[zone] || 0) + 1;
    for (let k = 0; k < 3; k++) {
      const id = ids[k], p = ps[k], ao = ny > .55 ? contact(p) : 1;
      if (ao < .999999) report.contactVertices++;
      for (let channel = 0; channel < 3; channel++) data.colors[id * 3 + channel] *= tone[channel] * ao;
      if (!report.changedBounds) report.changedBounds = { min: p.slice(), max: p.slice() };
      else for (let axis = 0; axis < 3; axis++) {
        report.changedBounds.min[axis] = Math.min(report.changedBounds.min[axis], p[axis]);
        report.changedBounds.max[axis] = Math.max(report.changedBounds.max[axis], p[axis]);
      }
    }
    report.changedTriangles++; report.changedVertices += 3;
  }
  return report;
}

function cityBoundary187(root) {
  if (!cityActive187()) return null;
  const original = root.getObjectByName('Arena182 / low continuous perimeter wall');
  if (!original?.isMesh) throw Error('City187 authoritative low boundary render is missing');
  const required = ['S_Outworld_WallB_18', 'S_Outworld_WallC_1', 'S_Outworld_WallD_17', 'S_outworld_stonebase_5', 'S_outworld_pillar_18'];
  for (const id of required) if (!CITY187.models.has(id)) throw Error('City187 boundary native mesh is missing: ' + id);
  const plan = cityBoundaryPlan187(MAP.walls23 || [], MAP.halfX, MAP.halfZ, CITY187.mode);
  const batches = new Map(), mobile = typeof MOBILE_BOOT177 !== 'undefined' && MOBILE_BOOT177;
  const batch = group => {
    if (!batches.has(group)) batches.set(group, { positions: [], normals: [], uv: [], colors: [], indices: [] });
    return batches.get(group);
  };
  const report = { revision: 'native-city187-tall-two-storey-boundary-v3', mode: CITY187.mode, renderOnly: true,
    collisionChanged: false, innerContourUnchanged: true, sourceIds: ['sr-wall-044', 'sr-wall-045'],
    segments: plan.upper.length, originalFootSegments: plan.inner.length, sourceSegments: plan.source.ring.length, length: plan.source.length,
    widths: { nominal: 2.2, facadeSetback: .135, structuralCore: 1.88, cap: 2.4, foundation: 2.65 },
    heights: { wall: plan.height, pier: plan.pierHeight, base: .30, waistBase: plan.waistBase, waistTop: plan.waistTop, capBase: plan.capBase, capBed: plan.capBed, bottom: -2.42 },
    innerContour: plan.inner.map(p => ({ ...p })), upperInnerContour: plan.upper.map(p => ({ ...p })), upperNominalSetback: .24,
    upperContourSafety: 'each upper chord split at every original boundary intersection; every interval remains outside the playable inner polygon',
    loops: [...plan.loops].map(([width, points]) => ({ width, points })),
    sampleInterval: plan.full ? null : plan.sampleInterval, closedSurfaces: [], instances: [],
    nativeUV: true, drawCalls: 0, triangles: 0, noPerFrameWork: true, newLights: 0,
    innerContourSafety: 'original common 180-degree collision domain; unchanged low foot; smoothed upper wall only retreats outward',
    oldRenderHidden: original.name, supportedOutsideBoard: true, preservesThreeEntrances: true };
  function tri(group, a, b, c, ua, ub, uc, color = 1) {
    const data = batch(group), nx = (b[1] - a[1]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[1] - a[1]),
      ny = (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]),
      nz = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]), n = Math.hypot(nx, ny, nz);
    if (n < 1e-10) return;
    const start = data.positions.length / 3;
    data.positions.push(...a, ...b, ...c); data.normals.push(nx / n, ny / n, nz / n, nx / n, ny / n, nz / n, nx / n, ny / n, nz / n);
    data.uv.push(...ua, ...ub, ...uc); data.indices.push(start, start + 1, start + 2);
    data.colors.push(color, color, color, color, color, color, color, color, color);
  }
  function horizontal(outerWidth, innerWidth, y, upward, name) {
    const outer = plan.loops.get(outerWidth), inner = plan.loops.get(innerWidth);
    const contour = plan.full ? outer : [...outer, ...inner.slice().reverse()], holes = plan.full ? [inner] : [];
    const all = contour.concat(...holes), ids = THREE.ShapeUtils.triangulateShape(contour.map(p => new THREE.Vector2(p.x, p.z)), holes.map(h => h.map(p => new THREE.Vector2(p.x, p.z))));
    const start = batch('stone').indices.length;
    for (const indices of ids) {
      let points = indices.map(i => all[i]);
      if ((cityBoundaryArea187(points) > 0) === upward) points.reverse();
      // A dedicated original white-stone swatch repeats continuously. Never
      // take a modulo at the corners of a large triangulated ring.
      const uv = points.map(p => [p.x / 2.4, p.z / 2.4]);
      tri('stone', ...points.map(p => [p.x, y, p.z]), ...uv, name === 'sealed-wall-crown' ? .76 : 1);
    }
    report.closedSurfaces.push({ name, kind: 'horizontal', y, upward, outerWidth, innerWidth, start, count: batch('stone').indices.length - start });
  }
  function side(width, y0, y1, outward, name) {
    const points = plan.loops.get(width), count = plan.full ? points.length : points.length - 1, start = batch('stone').indices.length;
    let along = 0;
    for (let i = 0; i < count; i++) {
      const a = points[i], b = points[(i + 1) % points.length], length = Math.hypot(a.x - b.x, a.z - b.z), n = Math.max(1, Math.ceil(length / 2.6));
      for (let k = 0; k < n; k++) {
        const p = { x: a.x + (b.x - a.x) * k / n, z: a.z + (b.z - a.z) * k / n },
          q = { x: a.x + (b.x - a.x) * (k + 1) / n, z: a.z + (b.z - a.z) * (k + 1) / n };
        let vertices = [[p.x, y0, p.z], [q.x, y0, q.z], [q.x, y1, q.z], [p.x, y1, p.z]];
        const u0 = (along + length * k / n) / 2.4, u1 = (along + length * (k + 1) / n) / 2.4;
        const uv = [[u0, y0 / 2.4], [u1, y0 / 2.4], [u1, y1 / 2.4], [u0, y1 / 2.4]];
        if (outward) { vertices.reverse(); uv.reverse(); }
        tri('stone', vertices[0], vertices[1], vertices[2], uv[0], uv[1], uv[2]);
        tri('stone', vertices[0], vertices[2], vertices[3], uv[0], uv[2], uv[3]);
      }
      along += length;
    }
    report.closedSurfaces.push({ name, kind: 'vertical', width, y0, y1, outward, start, count: batch('stone').indices.length - start });
  }
  side('baseInner', plan.bottom, .30, false, 'inner-foundation');
  side(2.65, plan.bottom, .30, true, 'outer-foundation');
  horizontal(2.65, 'baseInner', plan.bottom, false, 'sealed-foundation-bottom');
  horizontal(.16, 'baseInner', .30, true, 'inner-base-ledge');
  horizontal(2.65, 2.04, .30, true, 'outer-base-ledge');
  side(.16, .30, plan.waistBase, false, 'inner-lower-structural-body');
  side(2.04, .30, plan.waistBase, true, 'outer-lower-structural-body');
  horizontal(.16, 0, plan.waistBase, false, 'inner-waist-soffit');
  horizontal(2.2, 2.04, plan.waistBase, false, 'outer-waist-soffit');
  side(0, plan.waistBase, plan.waistTop, false, 'inner-solid-waist');
  side(2.2, plan.waistBase, plan.waistTop, true, 'outer-solid-waist');
  horizontal(.16, 0, plan.waistTop, true, 'inner-waist-ledge');
  horizontal(2.2, 2.04, plan.waistTop, true, 'outer-waist-ledge');
  side(.16, plan.waistTop, plan.capBase, false, 'inner-upper-structural-body');
  side(2.04, plan.waistTop, plan.capBase, true, 'outer-upper-structural-body');
  horizontal(.16, 0, plan.capBase, false, 'inner-cap-soffit');
  horizontal(2.4, 2.04, plan.capBase, false, 'outer-cap-soffit');
  side(0, plan.capBase, plan.capBed, false, 'inner-solid-cap');
  side(2.4, plan.capBase, plan.capBed, true, 'outer-solid-cap');
  horizontal(2.4, 0, plan.capBed, true, 'sealed-wall-crown');
  if (!plan.full) {
    const crossSection = [['baseInner', plan.bottom], [2.65, plan.bottom], [2.65, .30], [2.04, .30], [2.04, plan.waistBase],
      [2.2, plan.waistBase], [2.2, plan.waistTop], [2.04, plan.waistTop], [2.04, plan.capBase], [2.4, plan.capBase], [2.4, plan.capBed],
      [0, plan.capBed], [0, plan.capBase], [.16, plan.capBase], [.16, plan.waistTop], [0, plan.waistTop], [0, plan.waistBase],
      [.16, plan.waistBase], [.16, .30], ['baseInner', .30]];
    for (let end = 0; end < 2; end++) {
      const angle = plan.sampleInterval[end], ux = Math.cos(angle), uz = Math.sin(angle);
      const section = crossSection.map(([w, y]) => { const p = plan.loops.get(w)[end ? plan.loops.get(w).length - 1 : 0]; return { x: Math.hypot(p.x, p.z), z: y }; });
      const start = batch('stone').indices.length;
      for (let ids of THREE.ShapeUtils.triangulateShape(section.map(p => new THREE.Vector2(p.x, p.z)), [])) {
        if (!end) ids = ids.slice().reverse();
        const ps = ids.map(i => section[i]);
        tri('stone', ...ps.map(p => [ux * p.x, p.z, uz * p.x]), ...ps.map(p => [p.x / 2.4, p.z / 2.4]));
      }
      report.closedSurfaces.push({ name: end ? 'sample-end-cap' : 'sample-start-cap', kind: 'end-cap', start, count: batch('stone').indices.length - start });
    }
  }
  report.supportSurfacesIndexEnd = batch('stone').indices.length;
  {
    // The continuous crown bed remains sealed. Individual original-stone
    // covers sit 0.02 higher with a narrow, real recessed joint between them.
    const outer = plan.loops.get(2.4), inner = plan.loops.get(0), contour = plan.full ? outer : [...outer, ...inner.slice().reverse()], holes = plan.full ? [inner] : [],
      points = contour.concat(...holes), triangles = THREE.ShapeUtils.triangulateShape(contour.map(p => new THREE.Vector2(p.x, p.z)), holes.map(ps => ps.map(p => new THREE.Vector2(p.x, p.z))));
    const pitch = 2.4, inset = .025, cells = new Set(), first = batch('stone').indices.length;
    const clip = (ps, axis, value, positive) => {
      const result = [];
      for (let i = 0; i < ps.length; i++) {
        const a = ps[i], b = ps[(i + 1) % ps.length], da = (a[axis] - value) * (positive ? 1 : -1), db = (b[axis] - value) * (positive ? 1 : -1), ia = da >= -1e-9, ib = db >= -1e-9;
        if (ia) result.push(a);
        if (ia !== ib) { const t = da / (da - db); result.push({ x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t }); }
      }
      return result;
    };
    for (const ids of triangles) {
      const source = ids.map(i => points[i]), xs = source.map(p => p.x), zs = source.map(p => p.z);
      for (let ix = Math.floor(Math.min(...xs) / pitch); ix <= Math.floor(Math.max(...xs) / pitch); ix++)
        for (let iz = Math.floor(Math.min(...zs) / pitch); iz <= Math.floor(Math.max(...zs) / pitch); iz++) {
          const x0 = ix * pitch + inset, x1 = (ix + 1) * pitch - inset, z0 = iz * pitch + inset, z1 = (iz + 1) * pitch - inset;
          let part = source;
          for (const [axis, value, positive] of [['x', x0, true], ['x', x1, false], ['z', z0, true], ['z', z1, false]]) part = clip(part, axis, value, positive);
          if (part.length < 3 || Math.abs(cityBoundaryArea187(part)) < 1e-8) continue;
          cells.add(ix + ',' + iz);
          if (cityBoundaryArea187(part) > 0) part = part.slice().reverse();
          for (let i = 1; i + 1 < part.length; i++) {
            const ps = [part[0], part[i], part[i + 1]];
            tri('stone', ...ps.map(p => [p.x, plan.height, p.z]), ...ps.map(p => [(p.x - ix * pitch) / pitch, (p.z - iz * pitch) / pitch]));
          }
          // The thin cover is a decorative surface over a completely closed
          // bed, rather than thousands of independently extruded seam boxes.
        }
    }
    report.capCovers = { pitch, seamWidth: inset * 2, recessedBed: plan.capBed, coverTop: plan.height, tiles: cells.size, group: 'stone',
      start: first, count: batch('stone').indices.length - first, originalStoneSwatch: true, perCoverUV: true, noModuloAcrossTriangles: true, sealedSupportUnderCovers: true };
  }

  function native(id, transform, role) {
    const model = CITY187.models.get(id), data = batch(model.group || (id.startsWith('S_Outworld') ? 'church' : 'unreal'));
    const { x, y, z, yaw, scale } = transform, scaleY = transform.scaleY ?? scale, co = Math.cos(yaw), si = Math.sin(yaw), start = data.positions.length / 3, indexStart = data.indices.length;
    for (let i = 0; i < model.positions.length; i += 3) {
      const px = model.positions[i] * scale, py = model.positions[i + 1] * scaleY, pz = model.positions[i + 2] * scale;
      data.positions.push(x + co * px - si * pz, y + py, z + si * px + co * pz);
      let nx = model.normals[i] / scale, ny = model.normals[i + 1] / scaleY, nz = model.normals[i + 2] / scale, nl = Math.hypot(nx, ny, nz) || 1;
      nx /= nl; ny /= nl; nz /= nl;
      data.normals.push(co * nx - si * nz, ny, si * nx + co * nz);
      data.colors.push(1, 1, 1);
    }
    data.uv.push(...model.uv); for (const index of model.indices) data.indices.push(start + index);
    report.instances.push({ id, role, group: model.group || (id.startsWith('S_Outworld') ? 'church' : 'unreal'), vertexStart: start,
      vertexCount: model.positions.length / 3, indexStart, indexCount: model.indices.length, transform: { ...transform }, originalUV: true });
  }
  // The old boundary is an origin-star-shaped ring. A binary angular lookup
  // and an 8 WU edge grid avoid thousands of full-polygon scans at boot.
  const tau = Math.PI * 2, angular = plan.inner.map(p => ({ p, a: (Math.atan2(p.z, p.x) + tau) % tau })).sort((a, b) => a.a - b.a);
  const edgeGrid = new Map();
  for (let i = 0; i < plan.inner.length; i++) {
    const a = plan.inner[i], b = plan.inner[(i + 1) % plan.inner.length];
    for (let x = Math.floor(Math.min(a.x, b.x) / 8); x <= Math.floor(Math.max(a.x, b.x) / 8); x++)
      for (let z = Math.floor(Math.min(a.z, b.z) / 8); z <= Math.floor(Math.max(a.z, b.z) / 8); z++) {
        const key = x + ',' + z; if (!edgeGrid.has(key)) edgeGrid.set(key, []); edgeGrid.get(key).push(i);
      }
  }
  const domain = p => {
    const angle = (Math.atan2(p.z, p.x) + tau) % tau;
    let low = 0, high = angular.length;
    while (low < high) { const mid = low + high >> 1; if (angular[mid].a <= angle) low = mid + 1; else high = mid; }
    const a = angular[(low + angular.length - 1) % angular.length].p, b = angular[low % angular.length].p,
      dx = b.x - a.x, dz = b.z - a.z, det = p.x * dz - p.z * dx;
    return Math.abs(det) > 1e-12 && (a.x * dz - a.z * dx) / det <= 1 + 1e-9;
  };
  function crossesInner(a, b) {
    const seen = new Set();
    for (let x = Math.floor(Math.min(a.x, b.x) / 8); x <= Math.floor(Math.max(a.x, b.x) / 8); x++)
      for (let z = Math.floor(Math.min(a.z, b.z) / 8); z <= Math.floor(Math.max(a.z, b.z) / 8); z++)
        for (const i of edgeGrid.get(x + ',' + z) || []) {
          if (seen.has(i)) continue; seen.add(i);
          if (cityBoundaryCrossing187(a, b, plan.inner[i], plan.inner[(i + 1) % plan.inner.length])) return true;
        }
    return false;
  }
  function fits(id, t) {
    const model = CITY187.models.get(id), co = Math.cos(t.yaw), si = Math.sin(t.yaw);
    const world = [];
    for (let i = 0; i < model.positions.length; i += 3) {
      const x = model.positions[i] * t.scale, z = model.positions[i + 2] * t.scale;
      const p = { x: t.x + co * x - si * z, z: t.z + si * x + co * z }; if (!domain(p)) return false; world.push(p);
    }
    for (let i = 0; i < model.indices.length; i += 3) {
      const triangle = model.indices.slice(i, i + 3).map(v => world[v]);
      for (let j = 0; j < 3; j++) {
        const a = triangle[j], b = triangle[(j + 1) % 3];
        if (!domain({ x: (a.x + b.x) / 2, z: (a.z + b.z) / 2 })) return false;
        if (crossesInner(a, b)) return false;
      }
      if (!domain({ x: triangle.reduce((n, p) => n + p.x, 0) / 3, z: triangle.reduce((n, p) => n + p.z, 0) / 3 })) return false;
    }
    return true;
  }
  const innerArc = plan.loops.get(0), count = plan.full ? innerArc.length : innerArc.length - 1;
  const wall = CITY187.models.get('S_Outworld_WallB_18'), scale = 1.68 / wall.bounds.size[1], pitch = wall.bounds.size[0] * scale;
  let length = 0, skipped = 0; const edges = [], piers = [];
  for (let i = 0; i < count; i++) {
    const a = innerArc[i], b = innerArc[(i + 1) % innerArc.length], len = Math.hypot(b.x - a.x, b.z - a.z), ux = (b.x - a.x) / len, uz = (b.z - a.z) / len;
    const ox = uz, oz = -ux, yaw = Math.atan2(uz, ux), moduleCount = Math.floor((len - .12) / pitch);
    for (let k = 0; k < moduleCount; k++) {
      const d = (len - moduleCount * pitch) / 2 + (k + .5) * pitch;
      for (const [depth, facing, role] of [[.135, yaw + Math.PI, 'original-inner-facade'], [2.065, yaw, 'original-outer-facade']]) {
        for (const [y, storey] of [[.30, 'lower'], [plan.waistTop, 'upper']]) {
          const t = { x: a.x + ux * d + ox * depth, z: a.z + uz * d + oz * depth, y, yaw: facing, scale };
          if (fits(wall.id, t)) native(wall.id, t, role + '-' + storey); else skipped++;
        }
      }
    }
    edges.push({ a, b, len, ux, uz, ox, oz, yaw, start: length });
    length += len;
  }
  const pedestalId = 'S_outworld_stonebase_5', pedestal = CITY187.models.get(pedestalId), pedestalScale = .42,
    pierId = 'S_outworld_pillar_18', pillar = CITY187.models.get(pierId), pierY = .015 + pedestal.bounds.size[1] * pedestalScale - .015,
    pierScale = (2.85 - pierY) / pillar.bounds.size[1], pierScaleY = (plan.pierHeight - pierY) / pillar.bounds.size[1];
  function pier(point, yaw, role) {
    const ox = Math.sin(yaw), oz = -Math.cos(yaw), x = point.x + ox * 1.25, z = point.z + oz * 1.25;
    if (piers.some(p => Math.hypot(p.x - x, p.z - z) < 3.4)) return;
    const base = { x, z, y: .015, yaw, scale: pedestalScale }, shaft = { x, z, y: pierY, yaw, scale: pierScale, scaleY: pierScaleY };
    if (!fits(pedestalId, base) || !fits(pierId, shaft)) { skipped++; return; }
    native(pedestalId, base, role + '-base'); native(pierId, shaft, role);
    piers.push({ x, z, yaw, role, top: plan.pierHeight, fullBaseAndShaft: true });
  }
  // Put complete architectural nodes on real bends before filling the regular
  // arc-length rhythm. A short edge no longer silently swallows an 8 WU pier.
  for (let i = plan.full ? 0 : 1; i < edges.length; i++) {
    const prev = edges[(i + edges.length - 1) % edges.length], next = edges[i],
      turn = Math.acos(Math.max(-1, Math.min(1, prev.ux * next.ux + prev.uz * next.uz)));
    if (turn < .24) continue;
    const yaw = Math.atan2(prev.uz + next.uz, prev.ux + next.ux);
    pier(next.a, yaw, 'original-corner-pier');
  }
  for (let d = 4; d < length - (plan.full ? 0 : 1); d += mobile ? 16 : 8) {
    const edge = edges.find(e => d >= e.start && d <= e.start + e.len);
    if (edge) pier({ x: edge.a.x + edge.ux * (d - edge.start), z: edge.a.z + edge.uz * (d - edge.start) }, edge.yaw, 'original-structural-pier');
  }
  report.piers = piers; report.pierPitch = mobile ? 16 : 8; report.upperArcLength = length;
  report.skippedUnsafeInstances = skipped;
  // Only stone already has vertexColors enabled. Leave the shared original
  // church/unreal materials and every native model's colour/UV/index untouched.
  report.material188 = cityBoundaryTone188(batch('stone'), plan, piers, typeof cityMode188 === 'function' ? cityMode188() : 'off');
  for (const [group, data] of batches) {
    if (!data.indices.length) continue;
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(data.positions, 3));
    geometry.setAttribute('normal', new THREE.Float32BufferAttribute(data.normals, 3));
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(data.colors, 3));
    geometry.setAttribute('uv', new THREE.Float32BufferAttribute(data.uv, 2)); geometry.setIndex(data.indices);
    geometry.computeBoundingBox(); geometry.computeBoundingSphere();
    const mesh = new THREE.Mesh(geometry, CITY187.material(group)); mesh.name = 'City187 / boundary / ' + group;
    mesh.userData.arkOwned = true; mesh.userData.city187Boundary = { group, decorativeOnly: true, collision: false, providesConcealment: false };
    mesh.castShadow = false; mesh.receiveShadow = true; root.add(mesh);
    report.drawCalls++; report.triangles += data.indices.length / 3;
  }
  // Sample mode retains the existing low wall everywhere outside the review arc.
  if (!plan.full) {
    const g = original.geometry, index = g.index, position = g.attributes.position, retained = [];
    for (let i = 0; i < (index?.count || position.count); i += 3) {
      const ids = [0, 1, 2].map(j => index ? index.getX(i + j) : i + j),
        x = ids.reduce((n, id) => n + position.getX(id), 0) / 3, z = ids.reduce((n, id) => n + position.getZ(id), 0) / 3;
      let angle = Math.atan2(z, x); while (angle < plan.sampleInterval[0]) angle += Math.PI * 2;
      if (angle > plan.sampleInterval[1]) retained.push(...ids);
    }
    const copy = g.clone(); copy.setIndex(retained); const mesh = new THREE.Mesh(copy, original.material);
    mesh.name = 'City187 / retained old boundary outside sample'; mesh.userData.arkOwned = true;
    mesh.castShadow = original.castShadow; mesh.receiveShadow = original.receiveShadow; root.add(mesh);
    report.drawCalls++; report.triangles += retained.length / 3; report.retainedLegacyTriangles = retained.length / 3;
  }
  original.visible = false;
  root.userData.city187Boundary = report;
  return report;
}
if (typeof module !== 'undefined' && module.exports) module.exports = {
  cityBoundaryArea187, cityBoundaryClean187, cityBoundaryCrossing187, cityBoundaryOffset187, cityBoundaryRay187, cityBoundaryArc187, cityBoundaryPlan187, cityBoundaryTone188, CITY_BOUNDARY_SAMPLE188
};
// CITY187_BOUNDARY_END
