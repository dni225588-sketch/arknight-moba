// PAVING188_BEGIN
// Review-only native-UV paving. The world atlas controls architectural ink;
// source D/N/M textures, normals and bevels supply the material detail directly.
const CITY_PAVING188 = { cacheKey: '', regions: null, lastReport: null,
  samples: [{ id: 'mid-outer-court', x: -30, z: -32, width: 32, depth: 24 },
    { id: 'blue-middle-gate', x: -83, z: -84, width: 36, depth: 28 }] };

function cityPavingMode188() {
  if (typeof cityMode188 === 'function') return cityMode188();
  const mode = new URLSearchParams(location.search).get('city188');
  return mode === 'all' || mode === 'sample' ? mode : 'off';
}

function cityPavingActive188(map = MAP) {
  return cityPavingMode188() !== 'off' && !!map.layout185 && typeof cityActive187 === 'function' && cityActive187();
}

function cityArea188(points) {
  return points.reduce((sum, p, i) => { const q = points[(i + 1) % points.length]; return sum + p.x * q.z - q.x * p.z; }, 0) * .5;
}
function cityBox188(points) {
  return { x0: Math.min(...points.map(p => p.x)), x1: Math.max(...points.map(p => p.x)),
    z0: Math.min(...points.map(p => p.z)), z1: Math.max(...points.map(p => p.z)) };
}
function cityBoxesMeet188(a, b) { return a.x0 <= b.x1 + 1e-8 && a.x1 >= b.x0 - 1e-8 && a.z0 <= b.z1 + 1e-8 && a.z1 >= b.z0 - 1e-8; }
function cityMix188(a, b, t) { const out = {}; for (const k of Object.keys(a)) out[k] = a[k] + (b[k] - a[k]) * t; return out; }
function cityClipLine188(points, a, b, insideSign = 1) {
  const d = p => ((b.x - a.x) * (p.z - a.z) - (b.z - a.z) * (p.x - a.x)) * insideSign;
  const result = [];
  for (let i = 0; i < points.length; i++) {
    const p = points[i], q = points[(i + 1) % points.length], dp = d(p), dq = d(q), ip = dp >= -1e-9, iq = dq >= -1e-9;
    if (ip) result.push({ ...p });
    if (ip !== iq) {
      // The inside tolerance can classify a point a fraction of a nanometre
      // outside the plane as inside. If both signed distances are negative,
      // the raw plane intersection then lies beyond the source edge. Keep the
      // interpolation on that edge; otherwise a nearly coincident all-map cut
      // can extrapolate bevel height / UV / normals far beyond their sources.
      const t = Math.max(0, Math.min(1, dp / (dp - dq)));
      result.push(cityMix188(p, q, t));
    }
  }
  return result.filter((p, i) => !i || Math.hypot(p.x - result[i - 1].x, p.z - result[i - 1].z) > 1e-9);
}
function cityClipConvex188(subject, clip) {
  let out = subject, sign = cityArea188(clip) >= 0 ? 1 : -1;
  for (let i = 0; i < clip.length && out.length; i++) out = cityClipLine188(out, clip[i], clip[(i + 1) % clip.length], sign);
  return out;
}
function citySubtractConvex188(subject, clip) {
  if (!cityBoxesMeet188(cityBox188(subject), cityBox188(clip))) return [subject];
  const pieces = [], sign = cityArea188(clip) >= 0 ? 1 : -1; let rest = subject;
  for (let i = 0; i < clip.length && rest.length >= 3; i++) {
    const a = clip[i], b = clip[(i + 1) % clip.length], outside = cityClipLine188(rest, a, b, -sign);
    if (outside.length >= 3 && Math.abs(cityArea188(outside)) > 1e-8) pieces.push(outside);
    rest = cityClipLine188(rest, a, b, sign);
  }
  return pieces;
}
function cityRect188(x0, z0, x1, z1) { return [{ x: x0, z: z0 }, { x: x1, z: z0 }, { x: x1, z: z1 }, { x: x0, z: z1 }]; }

function cityPavingRegions188(map = MAP) {
  if (!cityPavingActive188(map)) return [];
  const mode = cityPavingMode188(), key = JSON.stringify([map.id, mode, map.surfaces28, map.lanes, CITY_PAVING188.samples]);
  if (key === CITY_PAVING188.cacheKey) return CITY_PAVING188.regions;
  const samples = mode === 'sample' ? CITY_PAVING188.samples.map(s => ({ id: s.id,
    points: cityRect188(s.x - s.width / 2, s.z - s.depth / 2, s.x + s.width / 2, s.z + s.depth / 2) })) :
    [{ id: 'all', points: cityRect188(-map.halfX, -map.halfZ, map.halfX, map.halfZ) }];
  const regions = [], bases = (map.surfaces28 || []).filter(s => s.kind === 'base'), baseTriangles = [];
  const triangulate = points => THREE.ShapeUtils.triangulateShape(points.map(p => new THREE.Vector2(p.x, p.z)), []).map(ids => ids.map(i => ({ x: points[i].x, z: points[i].z })));
  for (const surface of bases) {
    for (const triangle of triangulate(surface.points)) {
      baseTriangles.push({ points: triangle, box: cityBox188(triangle) });
      for (const sample of samples) {
        if (!cityBoxesMeet188(cityBox188(triangle), cityBox188(sample.points))) continue;
        const points = cityClipConvex188(triangle, sample.points);
        if (points.length >= 3 && Math.abs(cityArea188(points)) > 1e-8) regions.push({ points, kind: 'base', sample: sample.id, surfaceId: surface.id,
          lane: 'base', yaw: Math.PI / 4, origin: (surface.points.reduce((n, p) => n + p.x + p.z, 0) < 0 ? map.allyBase : map.enemyBase) });
      }
    }
  }
  for (const surface of (map.surfaces28 || []).filter(s => s.kind === 'road')) {
    const lane = map.lanes.find(l => l.id === surface.layout185?.lane); if (!lane) continue;
    const domains = cityLaneDomains187(lane, map.halfX, map.laneW);
    for (const triangle of triangulate(surface.points)) {
      const tb = cityBox188(triangle);
      for (const segment of domains.segments) {
        if (segment.corridor.length < 3 || !cityBoxesMeet188(tb, cityBox188(segment.corridor))) continue;
        const ribbon = cityClipConvex188(triangle, segment.corridor); if (ribbon.length < 3 || Math.abs(cityArea188(ribbon)) < 1e-8) continue;
        for (const sample of samples) {
          if (!cityBoxesMeet188(cityBox188(ribbon), cityBox188(sample.points))) continue;
          let pieces = [cityClipConvex188(ribbon, sample.points)].filter(p => p.length >= 3 && Math.abs(cityArea188(p)) > 1e-8);
          // Base courts take precedence where the authored road/base polygons
          // meet. Their common surface must never receive two native floors.
          for (const base of baseTriangles) if (pieces.some(p => cityBoxesMeet188(cityBox188(p), base.box))) {
            pieces = pieces.flatMap(p => citySubtractConvex188(p, base.points));
          }
          for (const points of pieces) regions.push({ points, kind: 'road', sample: sample.id, surfaceId: surface.id, lane: lane.id,
            yaw: segment.yaw, origin: segment.a, station: segment.station, segment: segment.index });
        }
      }
    }
  }
  for (const r of regions) r.box = cityBox188(r.points);
  CITY_PAVING188.cacheKey = key; CITY_PAVING188.regions = regions; return regions;
}

function cityMaskPaving188(ctx, map, side) {
  const regions = cityPavingRegions188(map); if (!regions.length) return;
  const k = side / (map.halfX * 2), path = points => { ctx.beginPath(); points.forEach((p, i) => i ? ctx.lineTo(p.x, p.z) : ctx.moveTo(p.x, p.z)); ctx.closePath(); };
  ctx.save(); ctx.translate(map.halfX * k, map.halfZ * k); ctx.scale(k, k);
  // One compound path prevents antialias slivers between adjacent convex pieces.
  ctx.beginPath(); for (const r of regions) { const ps = cityArea188(r.points) >= 0 ? r.points : r.points.slice().reverse(); ps.forEach((p, i) => i ? ctx.lineTo(p.x, p.z) : ctx.moveTo(p.x, p.z)); ctx.closePath(); }
  ctx.save(); ctx.clip(); ctx.clearRect(-map.halfX - 1, -map.halfZ - 1, map.halfX * 2 + 2, map.halfZ * 2 + 2);
  const stroke = (points, width, colour) => { ctx.beginPath(); points.forEach((p, i) => i ? ctx.lineTo(p.x, p.z) : ctx.moveTo(p.x, p.z)); ctx.strokeStyle = colour; ctx.lineWidth = width; ctx.stroke(); };
  const ring = (core, radius, width, colour) => { ctx.beginPath(); ctx.arc(core.x, core.z, radius, 0, Math.PI * 2); ctx.strokeStyle = colour; ctx.lineWidth = width; ctx.stroke(); };
  for (const [core, towers] of [[map.allyBase, map.towersA], [map.enemyBase, map.towersE]]) {
    // The old core ring geometry survives, while the interior now receives the
    // same native stone grain as the court instead of an opaque white disc.
    ring(core, 13.10, .26, '#728bab'); ring(core, 12.62, .085, '#b4a17b'); ring(core, 11.90, .12, '#bfccd8');
    ctx.save(); ctx.globalAlpha = .35; ctx.beginPath();
    for (let i = 0; i < 8; i++) { const a = Math.PI / 4 + i * Math.PI / 4, r = i % 2 ? 1.7 : 9.8;
      const x = core.x + Math.cos(a) * r, z = core.z + Math.sin(a) * r; i ? ctx.lineTo(x, z) : ctx.moveTo(x, z); }
    ctx.closePath(); ctx.fillStyle = '#aebbc6'; ctx.fill(); ctx.restore();
    for (const gate of towers.filter(t => t.tier28 === 'inhibitor')) {
      const dx = gate.x - core.x, dz = gate.z - core.z, length = Math.hypot(dx, dz), ux = dx / length, uz = dz / length, nx = -uz, nz = ux;
      const line = (offset, width, colour) => stroke([{ x: core.x + ux * 14 + nx * offset, z: core.z + uz * 14 + nz * offset },
        { x: gate.x + ux * 10 + nx * offset, z: gate.z + uz * 10 + nz * offset }], width, colour);
      for (const offset of [-4.5, 4.5]) line(offset, .32, '#63757f');
      // Brass is confined to the gate threshold, not repeated on every tile.
      const x = gate.x + ux * 6.5, z = gate.z + uz * 6.5;
      stroke([{ x: x - nx * 5.1, z: z - nz * 5.1 }, { x: x + nx * 5.1, z: z + nz * 5.1 }], .12, '#a28b5f');
    }
  }
  ctx.restore(); ctx.restore();
}

function cityPavingMaterial188(group) {
  const key = 'paving188/' + group; if (CITY187.materials.has(key)) return CITY187.materials.get(key);
  const original = CITY187.material(group), material = original.clone(), compile = original.onBeforeCompile, priorKey = original.customProgramCacheKey();
  material.name = 'City188 / native-UV ' + group + ' paving'; material.vertexColors = true;
  material.userData = { ...original.userData, heroShared179: true, artShared180: true, cityShared187: true,
    paving188: { role: 'native-paving-material-instance', originalMaterial: original.name, sourceMapsShared: true, noNewSourceAsset: true } };
  material.onBeforeCompile = function (shader) {
    compile.call(original, shader);
    shader.uniforms.pavingInk188 = { value: CITY_SURFACES187.texture };
    shader.uniforms.pavingHalf188 = CITY_SURFACES187.halfUniform;
    shader.uniforms.pavingEnabled188 = CITY_SURFACES187.enabledUniform;
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 pavingWorld188;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\npavingWorld188=(modelMatrix*vec4(transformed,1.0)).xz;');
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 pavingWorld188;uniform sampler2D pavingInk188;uniform float pavingHalf188;uniform float pavingEnabled188;');
    const anchor = '#include <map_fragment>';
    if (!shader.fragmentShader.includes(anchor)) throw Error('City188 native floor albedo shader changed: ' + original.name);
    shader.fragmentShader = shader.fragmentShader.replace(anchor, anchor + `
vec2 pavingInkUV188=vec2((pavingWorld188.x+pavingHalf188)/(pavingHalf188*2.0),1.0-(pavingWorld188.y+pavingHalf188)/(pavingHalf188*2.0));
vec4 pavingInkArt188=texture2D(pavingInk188,pavingInkUV188);
diffuseColor.rgb=mix(diffuseColor.rgb,pow(max(pavingInkArt188.rgb,vec3(0.0)),vec3(2.2))*.76,pavingInkArt188.a*pavingEnabled188);
`);
    material.userData.paving188.compiled = true;
  };
  material.customProgramCacheKey = () => priorKey + '/native-paving188-v1';
  CITY187.materials.set(key, material); return material;
}

function cityQuietPavingInk188(regions, footprints) {
  if (!footprints.length || !CITY_SURFACES187.canvas) return;
  const canvas = CITY_SURFACES187.canvas, ctx = canvas.getContext('2d'), k = canvas.width / (MAP.halfX * 2);
  ctx.save(); ctx.translate(MAP.halfX * k, MAP.halfZ * k); ctx.scale(k, k);
  ctx.beginPath();
  for (const r of regions) {
    const points = cityArea188(r.points) >= 0 ? r.points : r.points.slice().reverse();
    points.forEach((p, i) => i ? ctx.lineTo(p.x, p.z) : ctx.moveTo(p.x, p.z)); ctx.closePath();
  }
  ctx.clip(); ctx.globalCompositeOperation = 'destination-out'; ctx.fillStyle = '#000';
  for (const f of footprints) {
    ctx.beginPath(); f.points.forEach((p, i) => i ? ctx.lineTo(p.x, p.z) : ctx.moveTo(p.x, p.z)); ctx.closePath(); ctx.fill();
  }
  ctx.restore(); CITY_SURFACES187.texture.needsUpdate = true;
}

function cityNativeTop188(model) {
  const faces = [], used = new Set(); let minY = Infinity, maxY = -Infinity;
  for (let i = 0; i < model.indices.length; i += 3) {
    const ids = model.indices.slice(i, i + 3), p = ids.map(n => model.positions.slice(n * 3, n * 3 + 3));
    const dx1 = p[1][0] - p[0][0], dz1 = p[1][2] - p[0][2], dx2 = p[2][0] - p[0][0], dz2 = p[2][2] - p[0][2];
    const projected = Math.abs(dx1 * dz2 - dz1 * dx2);
    if (projected < 1e-10 || ids.reduce((n, k) => n + model.normals[k * 3 + 1], 0) / 3 <= .05) continue;
    faces.push({ triangle: i / 3, ids }); ids.forEach(k => used.add(k));
  }
  for (const i of used) { minY = Math.min(minY, model.positions[i * 3 + 1]); maxY = Math.max(maxY, model.positions[i * 3 + 1]); }
  return { faces, minY, maxY };
}

function cityPaving188(root, structureExclusions = []) {
  if (!cityPavingActive188()) return null;
  const report = { mode: cityPavingMode188(), revision: 'native-uv-review-paving188-v1', sampleOnlyReview: true,
    sourceMaterials: ['MT_Unrealshapes', 'MT_latelan'], geometryOwned: true, sourceTexturesShared: true, noNewSourceAssets: true,
    drawCalls: 0, triangles: 0, tileCount: 0, nativePatches: [], groutPatches: [], regions: [], castShadow: false,
    collisionChanged: false, perFrameWork: false, seamWidth: .065, normalPolicy: 'original upward normals transformed by inverse scale; clipping interpolates UV and normals',
    macroAtlasOnly: true, old187MicroStampMasked: true };
  const regions = cityPavingRegions188(MAP), boxes = structureExclusions.map(e => ({ points: e.points || e, box: cityBox188(e.points || e) }));
  // Quiet native stone continues underneath grounded facilities. Cutting a
  // whole fountain / gun barrel AABB out of the floor exposed a large white
  // L-shaped remnant of the old atlas. Only the macro inlay ink avoids those
  // footprints; the .029-.052 stone skin has no new collision or raised seat.
  cityQuietPavingInk188(regions, boxes);
  report.regions = regions.map(r => ({ points: r.points, kind: r.kind, lane: r.lane, sample: r.sample }));
  let previousFloor = .026;
  for (const name of ['Arena / road foundations', 'Arena / vector paving']) {
    const mesh = root.getObjectByName(name); if (!mesh?.geometry) continue;
    mesh.geometry.computeBoundingBox(); mesh.updateMatrixWorld(true);
    const box = mesh.geometry.boundingBox.clone().applyMatrix4(mesh.matrixWorld);
    if (box.max.y >= .005 && box.max.y <= .08) previousFloor = Math.max(previousFloor, box.max.y);
  }
  report.height = { oldTop: previousFloor, grout: previousFloor + .003, bevelBottom: previousFloor + .006, bevelTop: previousFloor + .026 };
  const batches = new Map(), batchFor = group => {
    if (!batches.has(group)) batches.set(group, { p: [], n: [], uv: [], c: [], index: [] }); return batches.get(group);
  };
  const modelFor = id => { const model = CITY187.models.get(id); if (!model) throw Error('City188 missing source floor ' + id); return model; };
  const baseModel = modelFor('S_playground_Low_356'), tops = new Map();
  function addPolygon(batch, polygon, colour, lineage) {
    const start = batch.p.length / 3, indexStart = batch.index.length;
    for (const p of polygon) {
      batch.p.push(p.x, p.y, p.z); const length = Math.hypot(p.nx, p.ny, p.nz) || 1;
      batch.n.push(p.nx / length, p.ny / length, p.nz / length); batch.uv.push(p.u, p.v); batch.c.push(...colour);
    }
    for (let i = 1; i + 1 < polygon.length; i++) {
      const a = polygon[0], b = polygon[i], c = polygon[i + 1];
      if (Math.abs((b.x - a.x) * (c.z - a.z) - (b.z - a.z) * (c.x - a.x)) < 1e-10) continue;
      // X/Z-positive winding points downward in Y-up coordinates.
      const ids = cityArea188([a, b, c]) > 0 ? [start, start + i + 1, start + i] : [start, start + i, start + i + 1]; batch.index.push(...ids);
      if (lineage) lineage.push({ sourceTriangle: a.sourceTriangle, indexStart: batch.index.length - 3 });
    }
    return { vertexStart: start, vertexCount: polygon.length, indexStart, indexCount: batch.index.length - indexStart };
  }
  for (let rIndex = 0; rIndex < regions.length; rIndex++) {
    const r = regions[rIndex], batch = batchFor('unreal');
    const polygon = r.points.map(p => ({ ...p, y: report.height.grout, nx: 0, ny: 1, nz: 0,
      u: .382 + ((p.x % 2.4 + 2.4) % 2.4) / 2.4 * .108, v: .632 + ((p.z % 2.4 + 2.4) % 2.4) / 2.4 * .108 }));
    const range = addPolygon(batch, polygon, [.20, .24, .27]);
    report.groutPatches.push({ region: rIndex, group: 'unreal', ...range });
  }
  // Each region belongs to one road segment or court. Identical grid origins
  // and cell keys ensure its triangular clipping pieces reconstruct one tile.
  const grids = new Map();
  for (let rIndex = 0; rIndex < regions.length; rIndex++) {
    const r = regions[rIndex], key = JSON.stringify([r.lane, r.yaw, r.origin.x, r.origin.z, r.station || 0]);
    if (!grids.has(key)) grids.set(key, { r, entries: [] }); grids.get(key).entries.push({ ...r, regionIndex: rIndex });
  }
  for (const { r, entries } of grids.values()) {
    const co = Math.cos(r.yaw), si = Math.sin(r.yaw), width = r.lane === 'top' ? 4.8 : r.lane === 'base' || r.lane === 'bot' ? 2.4 : 3.2, depth = 2.4;
    const toLocal = p => ({ x: (p.x - r.origin.x) * co + (p.z - r.origin.z) * si, z: -(p.x - r.origin.x) * si + (p.z - r.origin.z) * co });
    const localBounds = cityBox188(entries.flatMap(e => e.points.map(toLocal)));
    const station = r.station || 0;
    const firstX = Math.floor((localBounds.x0 + station) / width), lastX = Math.floor((localBounds.x1 + station) / width);
    const firstZ = Math.floor(localBounds.z0 / depth), lastZ = Math.floor(localBounds.z1 / depth);
    for (let iz = firstZ; iz <= lastZ; iz++) for (let ix = firstX; ix <= lastX; ix++) {
      const localX = (ix + .5) * width - station, localZ = (iz + .5) * depth;
      const x = r.origin.x + co * localX - si * localZ, z = r.origin.z + si * localX + co * localZ;
      const edge = r.lane !== 'base' && Math.abs(localZ) > 3.7;
      const id = edge ? 'S_playground_lowg146' : 'S_playground_Low_356';
      const model = modelFor(id), group = model.group; if (!tops.has(id)) tops.set(id, cityNativeTop188(model));
      const top = tops.get(id), sx = (width - report.seamWidth) / model.bounds.size[0], sz = (depth - report.seamWidth) / model.bounds.size[2];
      const sy = top.maxY - top.minY > 1e-7 ? (report.height.bevelTop - report.height.bevelBottom) / (top.maxY - top.minY) : 1;
      const yOffset = report.height.bevelBottom - top.minY * sy;
      const transform = { x, z, yaw: r.yaw, sx, sy, sz, y: yOffset };
      const corners = cityProjection187(model, transform), tileBox = cityBox188(corners), touching = entries.filter(e => cityBoxesMeet188(tileBox, e.box)); if (!touching.length) continue;
      const variation = (((ix * 17 + iz * 31) % 7 + 7) % 7 - 3) * .012;
      const colour = edge ? [.58 + variation, .65 + variation, .70 + variation] : [.88 + variation, .94 + variation, .98 + variation];
      const batch = batchFor(group), vertexStart = batch.p.length / 3, indexStart = batch.index.length, lineage = [];
      for (const face of top.faces) {
        const polygon = face.ids.map(i => {
          const px = model.positions[i * 3] * sx, pz = model.positions[i * 3 + 2] * sz;
          const nx = model.normals[i * 3] / sx, ny = model.normals[i * 3 + 1] / sy, nz = model.normals[i * 3 + 2] / sz;
          const normalLength = Math.hypot(nx, ny, nz) || 1;
          return { x: x + co * px - si * pz, y: yOffset + model.positions[i * 3 + 1] * sy, z: z + si * px + co * pz,
            u: model.uv[i * 2], v: model.uv[i * 2 + 1], nx: (co * nx - si * nz) / normalLength, ny: ny / normalLength,
            nz: (si * nx + co * nz) / normalLength, sourceTriangle: face.triangle };
        });
        const bounds = cityBox188(polygon);
        for (const e of touching) {
          if (!cityBoxesMeet188(bounds, e.box)) continue;
          const clipped = cityClipConvex188(polygon, e.points);
          if (clipped.length >= 3 && Math.abs(cityArea188(clipped)) > 1e-10) addPolygon(batch, clipped, colour, lineage);
        }
      }
      if (batch.index.length > indexStart) {
        report.tileCount++; report.nativePatches.push({ modelId: id, group, lane: r.lane, transform, grid: { ix, iz, width, depth },
          vertexStart, vertexCount: batch.p.length / 3 - vertexStart, indexStart, indexCount: batch.index.length - indexStart, lineage });
      }
    }
  }
  for (const [group, batch] of batches) {
    if (!batch.index.length) continue;
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(batch.p, 3)); geometry.setAttribute('normal', new THREE.Float32BufferAttribute(batch.n, 3));
    geometry.setAttribute('uv', new THREE.Float32BufferAttribute(batch.uv, 2)); geometry.setAttribute('color', new THREE.Float32BufferAttribute(batch.c, 3)); geometry.setIndex(batch.index);
    geometry.computeBoundingBox(); geometry.computeBoundingSphere();
    const mesh = new THREE.Mesh(geometry, cityPavingMaterial188(group)); mesh.name = 'City188 / original-UV ' + group + ' paving';
    mesh.userData.arkOwned = true; mesh.userData.city188 = { role: 'native-paving', geometryOwned: true, sharedMaterial: true, collision: false };
    mesh.castShadow = false; mesh.receiveShadow = true; mesh.renderOrder = -30;
    root.add(mesh); report.drawCalls++; report.triangles += batch.index.length / 3;
  }
  const widestTile = Math.max(...report.nativePatches.map(p => Math.max(p.grid.width, p.grid.depth)), 2.4);
  report.primaryUVPixelsPerWU = { unrealPC: 254 / widestTile, unrealMobile: 127 / widestTile, latelan: 117 / widestTile,
    policy: 'minimum axis density across the selected native tile grid; source texture patch is not stretched over the whole map' };
  report.exclusions = []; report.quietStructureFootprints = boxes.map(e => e.points);
  report.facilityPolicy = 'continuous quiet native stone beneath facilities; only macro inlay is removed inside actual or fallback footprints';
  root.userData.paving188 = report; CITY_PAVING188.lastReport = report;
  return report;
}
// PAVING188_END
