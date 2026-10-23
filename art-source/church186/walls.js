// CHURCH186_WALLS_BEGIN
// Original church stage meshes, reassembled inside existing collision islands.
// Model positions are already canonical Y-up. Never reapply the Unity transform.
function churchEnabled186() {
  return !!CHURCH186.ready && CHURCH186.mode !== 'off' && !!MAP.layout185 &&
    typeof MAP_ART184 !== 'undefined' && MAP_ART184.isNew();
}

function churchCovers186(w) {
  if (!churchEnabled186() || !w?.points?.length || w.sanctuarySeal183 ||
    ['highground', 'perimeter'].includes(w.layout185?.kind) ||
    ['sr-wall-044', 'sr-wall-045'].includes(w.id) ||
    typeof buildingFootprint167 === 'function' && buildingFootprint167(w)) return false;
  return CHURCH186.mode === 'all' || ['sr-wall-035', 'sr-wall-036'].includes(w.id);
}

function churchBoundary186(points, container = points) {
  const ps = forestClean185(points.map(p => ({ x: p.x, z: p.z })));
  // Shallow diagonal chamfers remove the navgrid stair-step from the decoration.
  // The low sealed footing retains the exact unsimplified collision outline.
  const contained = p => Arena160.inside(p, container) || container.some((a, i) => Arena160.segment(p, a, container[(i + 1) % container.length]) < 1e-5);
  for (let pass = 0; pass < 5; pass++) {
    let changed = false;
    for (let i = 0; i < ps.length && ps.length > 3; i++) {
      const a = ps[(i + ps.length - 1) % ps.length], b = ps[i], c = ps[(i + 1) % ps.length];
      if (Arena160.segment(b, a, c) > 1.1 || Math.hypot(c.x - a.x, c.z - a.z) > 16.8) continue;
      if (![.15, .35, .5, .65, .85].every(t => contained({ x: a.x + (c.x - a.x) * t, z: a.z + (c.z - a.z) * t }))) continue;
      ps.splice(i, 1); changed = true; i--;
    }
    if (!changed) break;
  }
  return ps;
}

function churchWalls186(root) {
  if (!churchEnabled186()) return null;
  const models = new Map(CHURCH186.modelData.models.map(m => [m.id, m]));
  const native = { p: [], n: [], uv: [], tangent: [], index: [] }, footing = { p: [], n: [], uv: [], index: [] };
  const report = { revision: 'native-church186-v4', mode: CHURCH186.mode, walls: [], instances: [],
    triangles: 0, drawCalls: 0, nativeUV: true, originalNormals: true, collisionChanged: false,
    noPerFrameWork: true, decorativeOnly: true, grantsConcealment: false, maxHeight: 0 };
  const mobile = typeof forestMobile185 === 'function' && forestMobile185();
  const model = suffix => models.get('S_Outworld_' + suffix);
  const WALL_B = model('WallB_18');
  const PILLAR_A = model('pillartypeA_26');
  if ([WALL_B, PILLAR_A].some(m => !m)) throw Error('Church186 original model set is incomplete');

  function pushTri(batch, a, b, c, ua, ub, uc) {
    const v1 = new THREE.Vector3().fromArray(b).sub(new THREE.Vector3().fromArray(a));
    const v2 = new THREE.Vector3().fromArray(c).sub(new THREE.Vector3().fromArray(a));
    const normal = v1.cross(v2); if (normal.lengthSq() < 1e-12) return;
    normal.normalize(); const start = batch.p.length / 3;
    batch.p.push(...a, ...b, ...c); batch.n.push(...normal.toArray(), ...normal.toArray(), ...normal.toArray());
    batch.uv.push(...ua, ...ub, ...uc); batch.index.push(start, start + 1, start + 2);
  }

  function top(ps, height, uvFor) {
    for (const ids of THREE.ShapeUtils.triangulateShape(ps.map(p => new THREE.Vector2(p.x, p.z)), [])) {
      const [a, b, c] = ids.map(i => ps[i]);
      pushTri(footing, [a.x, height, a.z], [c.x, height, c.z], [b.x, height, b.z], uvFor(a), uvFor(c), uvFor(b));
    }
  }

  function sides(ps, y0, y1) {
    for (let i = 0; i < ps.length; i++) {
      const a = ps[i], b = ps[(i + 1) % ps.length], len = Math.hypot(a.x - b.x, a.z - b.z);
      // Native ashlar patch at the atlas lower right. Repeat by short spans so
      // the original brick joints remain proportionate around long foundations.
      const pieces = Math.max(1, Math.ceil(len / 4.2)), courses = Math.max(1, Math.ceil((y1 - y0) / 1.0));
      for (let k = 0; k < pieces; k++) for (let course = 0; course < courses; course++) {
        const l = { x: a.x + (b.x - a.x) * k / pieces, z: a.z + (b.z - a.z) * k / pieces };
        const r = { x: a.x + (b.x - a.x) * (k + 1) / pieces, z: a.z + (b.z - a.z) * (k + 1) / pieces };
        const uv = [[.684, .078], [.992, .078], [.992, .176], [.684, .176]];
        const low = y0 + (y1 - y0) * course / courses, high = y0 + (y1 - y0) * (course + 1) / courses;
        pushTri(footing, [l.x, low, l.z], [r.x, high, r.z], [r.x, low, r.z], uv[0], uv[2], uv[1]);
        pushTri(footing, [l.x, low, l.z], [l.x, high, l.z], [r.x, high, r.z], uv[0], uv[3], uv[2]);
      }
    }
  }

  for (const w of MAP.walls23 || []) {
    if (!churchCovers186(w)) continue;
    const ps = forestClean185(w.points.map(p => ({ x: p.x, z: p.z })));
    if (ps.length < 3 || forestArea185(ps) < .1) continue;
    const edge = churchBoundary186(forestInset185(ps, .35), ps), seed = arenaWallSeed163(w) >>> 0;
    const contained = p => Arena160.inside(p, ps) || ps.some((a, i) => Arena160.segment(p, a, ps[(i + 1) % ps.length]) < 2e-5);
    const foundation = .31;
    sides(ps, .035, foundation);
    for (const cell of forestCells185(ps, 2.4, 2.4, seed)) {
      // Sample the quiet native grey cap-stone patch, not the strongly cracked
      // mossy floor tile. Small, subdued stone grain preserves wall readability.
      top(cell.points, foundation, p => [.022 + (p.x - (cell.ix * 2.4 + (cell.iz & 1) * 1.2)) / 2.4 * .073,
        .903 + (p.z - cell.iz * 2.4) / 2.4 * .073]);
    }
    arenaWallHeight163(w, ps[0].x, ps[0].z);
    const legacy = arenaWallHeight163.cache179?.get(w), flip = legacy?.flip || 1;
    const pads = (legacy?.pads || []).map(p => ({ ...p, x: p.x * flip, z: p.z * flip }));
    const awayPads = p => !pads.some(q => Math.hypot(p.x - q.x, p.z - q.z) < Math.max(q.rx, q.rz) + .9);
    // An opaque structural mass, rather than an inaccessible empty terrace.
    // Real source facades wrap this closed church masonry body from the foot.
    let core = forestInset185(edge, .68); const bodyHeight = 3.04;
    const validCore = poly => poly.every((p, i) => contained(p) && [.2, .4, .6, .8].every(t =>
      contained({ x: p.x + (poly[(i + 1) % poly.length].x - p.x) * t, z: p.z + (poly[(i + 1) % poly.length].z - p.z) * t }))) &&
      THREE.ShapeUtils.triangulateShape(poly.map(p => new THREE.Vector2(p.x, p.z)), []).every(ids =>
        contained({ x: ids.reduce((n, i) => n + poly[i].x, 0) / 3, z: ids.reduce((n, i) => n + poly[i].z, 0) / 3 }));
    if (!validCore(core)) core = forestInset185(ps, .85);
    const cutouts = pads.filter(p => p.h < bodyHeight).map(p => ({ x0: p.x - p.rx - .20, x1: p.x + p.rx + .20,
      z0: p.z - p.rz - .20, z1: p.z + p.rz + .20, pad: p }));
    const cellCapUV = cell => p => [.022 + (p.x - (cell.ix * 2.4 + (cell.iz & 1) * 1.2)) / 2.4 * .073,
      .903 + (p.z - cell.iz * 2.4) / 2.4 * .073];
    const intersectRect = (poly, r) => {
      let result = poly;
      for (const [axis, value, positive] of [['x', r.x0, true], ['x', r.x1, false], ['z', r.z0, true], ['z', r.z1, false]]) result = forestClip185(result, axis, value, positive);
      return result;
    };
    const outsideRect = (poly, r) => {
      const left = forestClip185(poly, 'x', r.x0, false), right = forestClip185(poly, 'x', r.x1, true);
      const middle = forestClip185(forestClip185(poly, 'x', r.x0, true), 'x', r.x1, false);
      return [left, right, forestClip185(middle, 'z', r.z0, false), forestClip185(middle, 'z', r.z1, true)]
        .filter(p => p.length >= 3 && Math.abs(forestArea185(p)) > 1e-7);
    };
    const bodyIndexStart = footing.index.length;
    sides(core, foundation - .02, bodyHeight);
    const bodyCells = forestCells185(core, 2.4, 2.4, seed);
    for (const cell of bodyCells) {
      let pieces = [cell.points];
      for (const r of cutouts) pieces = pieces.flatMap(piece => outsideRect(piece, r));
      for (const piece of pieces) top(piece, bodyHeight, cellCapUV(cell));
    }
    for (const r of cutouts) {
      // Remove the roof above each low legacy facility, retaining its exact
      // old seat height. The recess has a real floor and sealed stone jambs.
      for (const cell of bodyCells) {
        const part = intersectRect(cell.points, r);
        if (part.length >= 3 && Math.abs(forestArea185(part)) > 1e-7) top(part, r.pad.h, cellCapUV(cell));
      }
      const rim = [{ x: r.x0, z: r.z0 }, { x: r.x0, z: r.z1 }, { x: r.x1, z: r.z1 }, { x: r.x1, z: r.z0 }];
      for (let i = 0; i < rim.length; i++) {
        const a = rim[i], b = rim[(i + 1) % rim.length], dx = b.x - a.x, dz = b.z - a.z, ts = [0, 1];
        for (let j = 0; j < core.length; j++) {
          const c = core[j], d = core[(j + 1) % core.length], ex = d.x - c.x, ez = d.z - c.z;
          const cross = dx * ez - dz * ex; if (Math.abs(cross) < 1e-9) continue;
          const cx = c.x - a.x, cz = c.z - a.z, t = (cx * ez - cz * ex) / cross, u = (cx * dz - cz * dx) / cross;
          if (t > 0 && t < 1 && u >= 0 && u <= 1) ts.push(t);
        }
        ts.sort((x, y) => x - y);
        for (let j = 0; j + 1 < ts.length; j++) {
          const t0 = ts[j], t1 = ts[j + 1], mid = { x: a.x + dx * (t0 + t1) / 2, z: a.z + dz * (t0 + t1) / 2 };
          if (t1 - t0 < 1e-7 || !Arena160.inside(mid, core)) continue;
          const p = { x: a.x + dx * t0, z: a.z + dz * t0 }, q = { x: a.x + dx * t1, z: a.z + dz * t1 };
          const uv = [[.684, .078], [.992, .078], [.992, .176], [.684, .176]];
          pushTri(footing, [p.x, r.pad.h, p.z], [q.x, bodyHeight, q.z], [q.x, r.pad.h, q.z], uv[0], uv[2], uv[1]);
          pushTri(footing, [p.x, r.pad.h, p.z], [p.x, bodyHeight, p.z], [q.x, bodyHeight, q.z], uv[0], uv[3], uv[2]);
        }
      }
    }
    const bodyIndexCount = footing.index.length - bodyIndexStart;
    report.maxHeight = Math.max(report.maxHeight, bodyHeight);
    for (const pad of pads) {
      if (cutouts.some(r => r.pad === pad)) continue;
      const rect = [{ x: pad.x - pad.rx, z: pad.z - pad.rz }, { x: pad.x + pad.rx, z: pad.z - pad.rz },
        { x: pad.x + pad.rx, z: pad.z + pad.rz }, { x: pad.x - pad.rx, z: pad.z + pad.rz }];
      if (!rect.every(contained)) continue;
      sides(rect, foundation - .01, pad.h);
      top(rect, pad.h, p => [.598 + (p.x - pad.x) / (pad.rx * 2) * .073, .543 + (p.z - pad.z) / (pad.rz * 2) * .075]);
      report.maxHeight = Math.max(report.maxHeight, pad.h);
    }

    const localInstances = [];
    function fitBounds(m, t) {
      const co = Math.cos(t.yaw), si = Math.sin(t.yaw), b = m.bounds;
      for (let ix = 0; ix <= 4; ix++) for (let iz = 0; iz <= 2; iz++) {
        const x = (b.min[0] + b.size[0] * ix / 4) * t.sx, z = (b.min[2] + b.size[2] * iz / 2) * t.sz;
        const p = { x: t.x + co * x - si * z, z: t.z + si * x + co * z };
        if (!contained(p) || !awayPads(p)) return false;
      }
      for (let i = 0; i < m.positions.length; i += 3) {
        const x = m.positions[i] * t.sx, z = m.positions[i + 2] * t.sz;
        if (!contained({ x: t.x + co * x - si * z, z: t.z + si * x + co * z })) return false;
      }
      return true;
    }
    function place(m, t, role) {
      if (!fitBounds(m, t)) return false;
      const co = Math.cos(t.yaw), si = Math.sin(t.yaw), start = native.p.length / 3;
      const indexStart = native.index.length;
      for (let i = 0; i < m.positions.length; i += 3) {
        const x = m.positions[i] * t.sx, y = m.positions[i + 1] * t.sy, z = m.positions[i + 2] * t.sz;
        native.p.push(t.x + co * x - si * z, t.y + y, t.z + si * x + co * z);
        let nx = m.normals[i] / t.sx, ny = m.normals[i + 1] / t.sy, nz = m.normals[i + 2] / t.sz;
        const len = Math.hypot(nx, ny, nz) || 1; nx /= len; ny /= len; nz /= len;
        native.n.push(co * nx - si * nz, ny, si * nx + co * nz);
        if (m.tangents) {
          const j = i / 3 * 4;
          let tx = co * m.tangents[j] * t.sx - si * m.tangents[j + 2] * t.sz,
            ty = m.tangents[j + 1] * t.sy, tz = si * m.tangents[j] * t.sx + co * m.tangents[j + 2] * t.sz;
          const n = [co * nx - si * nz, ny, si * nx + co * nz], dot = tx * n[0] + ty * n[1] + tz * n[2];
          tx -= dot * n[0]; ty -= dot * n[1]; tz -= dot * n[2]; const tl = Math.hypot(tx, ty, tz) || 1;
          native.tangent.push(tx / tl, ty / tl, tz / tl, m.tangents[j + 3]);
        } else native.tangent.push(co, 0, si, 1);
      }
      // Keep the full source vertex order. This makes the original UV identity
      // independently testable, including negative/repeating atlas U values.
      native.uv.push(...m.uv); for (const index of m.indices) native.index.push(start + index);
      const instance = { modelId: m.id, wallId: w.id, vertexStart: start, vertexCount: m.positions.length / 3,
        indexStart, indexCount: m.indices.length, transform: { ...t }, role };
      report.instances.push(instance); localInstances.push(instance);
      report.maxHeight = Math.max(report.maxHeight, t.y + m.bounds.size[1] * t.sy);
      return true;
    }

    // Thin real wall panels follow the major footprint edges. Small navgrid
    // notches remain part of the terrace rather than becoming clumsy crenels.
    let panelSerial = 0;
    for (let i = 0; i < edge.length; i++) {
      const a = edge[i], b = edge[(i + 1) % edge.length], len = Math.hypot(b.x - a.x, b.z - a.z);
      if (len < 2.15) continue;
      const ux = (b.x - a.x) / len, uz = (b.z - a.z) / len, nx = -uz, nz = ux, yaw = Math.atan2(uz, ux);
      const count = Math.max(1, Math.round((len - .18) / 3.8)), step = (len - .16) / count;
      for (let k = 0; k < count; k++) {
        // High ornamental panel accents form a measured bay among lower walls.
        const focal = step > 3 && len > 7 && (seed + panelSerial) % 5 === 0;
        const m = WALL_B, tall = focal ? 3.08 : 2.86;
        const sy = tall / m.bounds.size[1], sx = Math.max(1.2, step + .025) / m.bounds.size[0], sz = .94 / m.bounds.size[2];
        const offset = m.bounds.size[2] * sz * .5 + .16, d = .08 + (k + .5) * step;
        const center = { x: a.x + ux * d + nx * offset, z: a.z + uz * d + nz * offset };
        let done = false;
        for (const inward of [0, .24, .52, .86]) {
          const t = { x: center.x + nx * inward, z: center.z + nz * inward, y: foundation - .025, yaw, sx, sy, sz };
          if (fitBounds(m, t)) {
            done = place(m, t, 'wall-bay'); if (done) break;
          }
        }
        if (!done && step > 2.5) {
          const lower = WALL_B, s = 2.86 / lower.bounds.size[1];
          place(lower, { x: center.x + nx * .30, z: center.z + nz * .30, y: foundation - .02, yaw,
            sx: (step - .10) / lower.bounds.size[0], sy: s, sz: .70 / lower.bounds.size[2] }, 'low-return');
        }
        panelSerial++;
      }
    }

    // Close major architectural corners with the original angular buttress.
    // These give thin wall panels a solid mass and a legible turning joint.
    let cornerCount = 0;
    for (let i = 0; i < edge.length && cornerCount < 4; i++) {
      const a = edge[(i + edge.length - 1) % edge.length], b = edge[i], c = edge[(i + 1) % edge.length];
      const l0 = Math.hypot(b.x - a.x, b.z - a.z), l1 = Math.hypot(c.x - b.x, c.z - b.z);
      if (l0 < 2.5 || l1 < 2.5) continue;
      const ux = (b.x - a.x) / l0, uz = (b.z - a.z) / l0, vx = (c.x - b.x) / l1, vz = (c.z - b.z) / l1;
      if (ux * vz - uz * vx < .30) continue;
      const nx = -uz - vz, nz = ux + vx, nl = Math.hypot(nx, nz);
      if (nl < 1e-6) continue;
      const m = PILLAR_A, sy = 3.45 / m.bounds.size[1];
      for (const d of [1.0, 1.3, 1.6]) if (place(m, { x: b.x + nx / nl * d, z: b.z + nz / nl * d,
        y: foundation - .02, yaw: -Math.PI / 2, sx: .72, sy, sz: .95 }, 'corner-buttress')) { cornerCount++; break; }
    }
    report.walls.push({ id: w.id, foundation, closedFootprint: true, originalPoints: ps.length,
      architecturalEdges: edge.length, nativeInstances: localInstances.length, pads: pads.length,
      solidBodyHeight: bodyHeight, solidBodyPoints: core.map(p => ({ ...p })), bodyIndexStart, bodyIndexCount,
      preservedPads: pads.map(p => ({ ...p })), roofCutouts: cutouts.map(r => ({ x0: r.x0, x1: r.x1, z0: r.z0, z1: r.z1, h: r.pad.h })) });
  }

  const material = CHURCH186.material();
  function mesh(batch, role) {
    if (!batch.p.length) return;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(batch.p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(batch.n, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(batch.uv, 2));
    if (batch.tangent?.length) g.setAttribute('tangent', new THREE.Float32BufferAttribute(batch.tangent, 4));
    g.setIndex(batch.index); g.computeBoundingBox(); g.computeBoundingSphere();
    const object = new THREE.Mesh(g, material); object.name = role === 'native' ? 'Church186 / original church modules' : 'Church186 / sealed native stone terraces';
    object.castShadow = !mobile || role === 'native'; object.receiveShadow = true;
    object.userData.arkOwned = true;
    object.userData.church186 = { role, decorativeOnly: true, collision: false, grantsConcealment: false, originalUV: role === 'native', sourceMaterial: 'MT_Church' };
    root.add(object); report.drawCalls++; report.triangles += batch.index.length / 3;
  }
  mesh(native, 'native'); mesh(footing, 'foundation');
  root.userData.church186 = report;
  CHURCH186.lastReport = report;
  return report;
}

Object.assign(CHURCH186, { enabled: churchEnabled186, covers: churchCovers186, draw: churchWalls186 });
{
  const oldChurchWalls186 = arenaWalls163;
  arenaWalls163 = function (root) {
    const result = oldChurchWalls186(root);
    if (CHURCH186.enabled()) CHURCH186.draw(root);
    return result;
  };
}
// CHURCH186_WALLS_END
