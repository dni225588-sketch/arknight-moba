// JUNGLE188_BEGIN
// A limestone coping over the existing closed church bodies. The source church
// geometry, facade UVs, collision islands and facility recesses stay untouched.
const CITY_JUNGLE188 = { lastReport: null };
function cityJungleMode188() {
  const mode = new URLSearchParams(location.search).get('jungle188');
  return mode === 'off' ? 'off' : mode === 'sample' ? 'sample' : 'all';
}
function cityJungleMaterial188() {
  const key = 'jungle188/unreal';
  if (CITY187.materials.has(key)) return CITY187.materials.get(key);
  const source = CITY187.material('unreal'), material = source.clone();
  const compile = source.onBeforeCompile, cacheKey = source.customProgramCacheKey();
  material.name = 'City188 / white limestone jungle coping and native ornaments';
  material.vertexColors = true;
  material.userData = { ...source.userData, heroShared179: true, artShared180: true, cityShared187: true,
    jungle188: { sourceMaterial: source.name, sourceMapsShared: true, noNewTexture: true,
      palette: 'cool limestone; original luminance contrast retained; grey joints and darker body' } };
  material.onBeforeCompile = function (shader) {
    compile.call(source, shader);
    const anchor = '#include <map_fragment>';
    if (!shader.fragmentShader.includes(anchor)) throw Error('Jungle188: source stone albedo shader changed');
    // Relight the original warm limestone as white calcite. Preserve source
    // grain/edge shading and the original metallic/smoothness channels rather
    // than mixing in a flat opaque white texture.
    shader.fragmentShader = shader.fragmentShader.replace(anchor, anchor + `
float jungleLuma188=dot(diffuseColor.rgb,vec3(.2126,.7152,.0722));
diffuseColor.rgb=mix(vec3(jungleLuma188)*vec3(1.12,1.15,1.18),diffuseColor.rgb,.16);
`);
    material.userData.jungle188.compiled = true;
  };
  material.customProgramCacheKey = () => cacheKey + '/white-jungle-coping188-v1';
  CITY187.materials.set(key, material); return material;
}

function cityJungle188(root) {
  if (!root || !cityActive187() || cityJungleMode188() === 'off' || !CHURCH186.ready || !churchEnabled186()) return null;
  if (root.userData.jungle188) return root.userData.jungle188;
  const original = root.getObjectByName('Church186 / sealed native stone terraces');
  const church = root.userData.church186;
  if (!original?.geometry || !church?.walls?.length) return null;
  const positions = original.geometry.attributes.position, indices = original.geometry.index;
  if (!indices) throw Error('Jungle188: indexed church footing geometry is required');
  const sourceMap = JSON.stringify(MAP);
  const report = { revision: 'native-limestone-jungle188-v1', mode: cityJungleMode188(), drawCalls: 0, triangles: 0,
    decorativeOnly: true, collisionChanged: false, noPerFrameWork: true, originalChurchGeometryChanged: false,
    sourceMapsShared: true, newTextureCount: 0, minimumMargin: .15, castShadow: false,
    walls: [], nativeTiles: [], ornaments: [], roofJoints: .038, sourceModelIds: [],
    roofHeight: { underlayOffset: .025, bevelBottomOffset: .048, bevelTopOffset: .108 },
    heightPolicy: 'white coping; low stone seats +0.36, medium carved piers +1.50, focal piers +2.10 WU' };
  const batch = { p: [], n: [], uv: [], c: [], index: [] };
  const sampleWalls = new Set(['sr-wall-035', 'sr-wall-036']);
  function polygon(points, colour, lineage) {
    const start = batch.p.length / 3, indexStart = batch.index.length;
    for (const p of points) {
      batch.p.push(p.x, p.y, p.z); const len = Math.hypot(p.nx, p.ny, p.nz) || 1;
      batch.n.push(p.nx / len, p.ny / len, p.nz / len); batch.uv.push(p.u, p.v); batch.c.push(...colour);
    }
    for (let i = 1; i + 1 < points.length; i++) {
      if (Math.abs(cityArea188([points[0], points[i], points[i + 1]])) < 1e-10) continue;
      const ids = cityArea188([points[0], points[i], points[i + 1]]) > 0 ? [start, start + i + 1, start + i] : [start, start + i, start + i + 1];
      batch.index.push(...ids);
      if (lineage) lineage.push({ sourceTriangle: points[0].sourceTriangle, indexStart: batch.index.length - 3 });
    }
    return { vertexStart: start, vertexCount: points.length, indexStart, indexCount: batch.index.length - indexStart };
  }
  const rect = (x, z, rx, rz) => cityRect188(x - rx, z - rz, x + rx, z + rz);
  const protectedAreas = [];
  for (const placement of root.userData.city187Surfaces?.placements || []) protectedAreas.push(placement.projection);
  for (const box of root.userData.city187Surfaces?.actualStructureBoxes || []) protectedAreas.push(box.points);
  for (const wall of church.walls) for (const p of wall.preservedPads || []) protectedAreas.push(rect(p.x, p.z, p.rx + .36, p.rz + .36));
  const model = CITY187.models.get('S_playground_Low_356');
  if (!model) throw Error('Jungle188: original MT-10 coping stone is missing');
  const top = cityNativeTop188(model), tileW = 4.4, tileD = 3.2;
  const wards = [];
  for (const old of church.walls) {
    if (report.mode === 'sample' && !sampleWalls.has(old.id)) continue;
    const wall = MAP.walls23.find(w => w.id === old.id); if (!wall || !old.solidBodyPoints?.length) continue;
    const height = old.solidBodyHeight, regions = [], border = [];
    // Legacy forestInset185 can retain a narrow navgrid notch. Erode the
    // *actual* collision polygon instead of assuming its old visual core has a
    // reliable setback. Subtract circumscribed edge capsules from each emitted
    // roof triangle; this works for concave and disconnected islands as well.
    const setback = .163, segments = 12, radius = setback / Math.cos(Math.PI / segments);
    for (let j = 0; j < wall.points.length; j++) {
      const a = wall.points[j], b = wall.points[(j + 1) % wall.points.length];
      const dx = b.x - a.x, dz = b.z - a.z, len = Math.hypot(dx, dz);
      if (len > 1e-8) {
        const nx = -dz / len * setback, nz = dx / len * setback;
        const points = [{ x: a.x + nx, z: a.z + nz }, { x: b.x + nx, z: b.z + nz },
          { x: b.x - nx, z: b.z - nz }, { x: a.x - nx, z: a.z - nz }];
        border.push({ points, box: cityBox188(points) });
      }
      const points = Array.from({ length: segments }, (_, k) => ({ x: a.x + Math.cos(k * Math.PI * 2 / segments) * radius,
        z: a.z + Math.sin(k * Math.PI * 2 / segments) * radius }));
      border.push({ points, box: cityBox188(points) });
    }
    const stop = old.bodyIndexStart + old.bodyIndexCount;
    // Read the actual emitted solid roof triangles. Their holes already match
    // every low facility seat, avoiding an approximate second polygon boolean.
    for (let i = old.bodyIndexStart; i < stop; i += 3) {
      const ids = [0, 1, 2].map(k => indices.getX(i + k));
      if (!ids.every(k => Math.abs(positions.getY(k) - height) < 2e-5)) continue;
      const sourcePoints = ids.map(k => ({ x: positions.getX(k), z: positions.getZ(k) }));
      if (Math.abs(cityArea188(sourcePoints)) < 1e-9) continue;
      let safe = [sourcePoints];
      const sourceBox = cityBox188(sourcePoints);
      for (const strip of border) if (cityBoxesMeet188(sourceBox, strip.box)) safe = safe.flatMap(piece => citySubtractConvex188(piece, strip.points));
      for (const points of safe) {
        const unsafe = points.find(p => cityEdgeDistance187(p, wall.points) < .15 - 2e-5 || !Arena160.inside(p, wall.points));
        if (unsafe) throw Error('Jungle188: eroded roof escaped its original collision island ' + JSON.stringify({ wall: wall.id, point: unsafe, distance: cityEdgeDistance187(unsafe, wall.points), inside: Arena160.inside(unsafe, wall.points) }));
        regions.push({ points, box: cityBox188(points) });
        polygon(points.map(p => ({ ...p, y: height + report.roofHeight.underlayOffset, nx: 0, ny: 1, nz: 0,
          u: .382 + ((p.x % 2.4 + 2.4) % 2.4) / 2.4 * .108,
          v: .632 + ((p.z % 2.4 + 2.4) % 2.4) / 2.4 * .108 })), [.31, .34, .36]);
      }
    }
    if (!regions.length) continue;
    const bounds = cityBox188(regions.flatMap(r => r.points));
    const row = { id: old.id, height, points: old.solidBodyPoints, bounds, roofTriangles: regions.length,
      preservedCutouts: old.roofCutouts || [], originalPads: old.preservedPads || [], tiles: 0, ornaments: 0 };
    report.walls.push(row); wards.push({ old, wall, row, regions });
    for (let iz = Math.floor(bounds.z0 / tileD); iz <= Math.floor(bounds.z1 / tileD); iz++) for (let ix = Math.floor(bounds.x0 / tileW); ix <= Math.floor(bounds.x1 / tileW); ix++) {
      const x = (ix + .5) * tileW, z = (iz + .5) * tileD;
      const sx = (tileW - report.roofJoints) / model.bounds.size[0], sz = (tileD - report.roofJoints) / model.bounds.size[2];
      const sy = .06 / (top.maxY - top.minY), y = height + report.roofHeight.bevelBottomOffset - top.minY * sy;
      const t = { x, z, y, sx, sy, sz, yaw: 0 };
      const box = cityBox188(cityProjection187(model, t)), touching = regions.filter(r => cityBoxesMeet188(box, r.box));
      if (!touching.length) continue;
      const start = batch.p.length / 3, indexStart = batch.index.length, lineage = [];
      const tone = ((ix * 13 + iz * 7) % 5 + 5) % 5 * .006;
      for (const face of top.faces) {
        const triangle = face.ids.map(k => {
          const nx = model.normals[k * 3] / sx, ny = model.normals[k * 3 + 1] / sy, nz = model.normals[k * 3 + 2] / sz;
          return { x: x + model.positions[k * 3] * sx, y: y + model.positions[k * 3 + 1] * sy, z: z + model.positions[k * 3 + 2] * sz,
            nx, ny, nz, u: model.uv[k * 2], v: model.uv[k * 2 + 1], sourceTriangle: face.triangle };
        });
        for (const region of touching) {
          const clipped = cityClipConvex188(triangle, region.points);
          if (clipped.length >= 3 && Math.abs(cityArea188(clipped)) > 1e-9) polygon(clipped, [.98 - tone, 1 - tone, 1 - tone], lineage);
        }
      }
      if (batch.index.length === indexStart) continue;
      row.tiles++;
      report.nativeTiles.push({ wallId: old.id, modelId: model.id, transform: t, vertexStart: start, vertexCount: batch.p.length / 3 - start,
        indexStart, indexCount: batch.index.length - indexStart, lineage });
    }
  }
  function place(m, t, entry, role) {
    const proof = cityPlacementFits187(m, t, entry.wall, protectedAreas.map(points => ({ points })), .15);
    if (!proof) return false;
    // Keep the entire foot on the closed source roof, away from open recesses.
    const insideRoof = p => entry.regions.some(r => Arena160.inside(p, r.points) || cityEdgeDistance187(p, r.points) < 2e-5);
    for (let i = 0; i < proof.rectangle.length; i++) {
      const a = proof.rectangle[i], b = proof.rectangle[(i + 1) % proof.rectangle.length];
      const n = Math.max(2, Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / .1));
      for (let j = 0; j <= n; j++) if (!insideRoof({ x: a.x + (b.x - a.x) * j / n, z: a.z + (b.z - a.z) * j / n })) return false;
    }
    const start = batch.p.length / 3, indexStart = batch.index.length, co = Math.cos(t.yaw), si = Math.sin(t.yaw);
    for (let i = 0; i < m.positions.length; i += 3) {
      const x = m.positions[i] * t.sx, z = m.positions[i + 2] * t.sz;
      batch.p.push(t.x + co * x - si * z, t.y + m.positions[i + 1] * t.sy, t.z + si * x + co * z);
      const nx = m.normals[i] / t.sx, ny = m.normals[i + 1] / t.sy, nz = m.normals[i + 2] / t.sz, len = Math.hypot(nx, ny, nz) || 1;
      batch.n.push((co * nx - si * nz) / len, ny / len, (si * nx + co * nz) / len); batch.c.push(.97, .99, 1);
    }
    batch.uv.push(...m.uv); for (const index of m.indices) batch.index.push(start + index);
    report.ornaments.push({ modelId: m.id, wallId: entry.wall.id, role, transform: t, projection: proof.rectangle,
      minimumClearance: proof.clearance, vertexStart: start, vertexCount: m.positions.length / 3, indexStart, indexCount: m.indices.length });
    protectedAreas.push(proof.rectangle); entry.row.ornaments++; return true;
  }
  for (let wi = 0; wi < wards.length; wi++) {
    const entry = wards[wi], ps = entry.old.solidBodyPoints, b = entry.row.bounds;
    const edges = ps.map((a, i) => { const c = ps[(i + 1) % ps.length]; return { a, b: c, length: Math.hypot(c.x - a.x, c.z - a.z) }; }).sort((a, b) => b.length - a.length);
    const edge = edges[0], yaw = Math.atan2(edge.b.z - edge.a.z, edge.b.x - edge.a.x);
    const candidates = [];
    for (let z = b.z0 + .8; z < b.z1 - .8; z += .9) for (let x = b.x0 + .8; x < b.x1 - .8; x += .9) {
      if (!Arena160.inside({ x, z }, ps)) continue;
      const clearance = cityEdgeDistance187({ x, z }, ps);
      const along = ((x - edge.a.x) * Math.cos(yaw) + (z - edge.a.z) * Math.sin(yaw)) / edge.length;
      // One measured architectural node, near an end of a long island, instead
      // of columns at every grid corner or random crenellation heights.
      const station = wi % 2 ? .28 : .72;
      candidates.push({ x, z, score: Math.abs(along - station) * 5 - Math.min(clearance, 2.4) });
    }
    candidates.sort((a, b) => a.score - b.score);
    const focal = wi % 4 === 0, low = wi % 3 === 1;
    const m = CITY187.models.get(low ? 'S_outworld_stonebase_5' : 'S_outworld_pillar_18');
    if (!m) throw Error('Jungle188: native carved stone ornament is missing');
    // Preserve the native pier's upright proportions. The earlier broad .86
    // high compression read as a loose roof brick at the normal game camera.
    const target = low ? [2.6, .36, 1.4] : focal ? [1.10, 2.10, 1.10] : [.95, 1.50, .95];
    const sx = target[0] / m.bounds.size[0], sy = target[1] / m.bounds.size[1], sz = target[2] / m.bounds.size[2];
    const y = entry.old.solidBodyHeight + report.roofHeight.bevelTopOffset - m.bounds.min[1] * sy - .025;
    for (const p of candidates) if (place(m, { ...p, y, yaw, sx, sy, sz }, entry, low ? 'low-carved-seat' : focal ? 'focal-carved-pier' : 'medium-carved-pier')) break;
  }
  if (!batch.index.length) return null;
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(batch.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(batch.n, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(batch.uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(batch.c, 3)); g.setIndex(batch.index);
  g.computeBoundingBox(); g.computeBoundingSphere();
  const mesh = new THREE.Mesh(g, cityJungleMaterial188());
  mesh.name = 'City188 / white jungle coping and carved height nodes'; mesh.castShadow = false; mesh.receiveShadow = true;
  mesh.userData.arkOwned = true; mesh.userData.city188 = { role: 'jungle-coping', collision: false, sourceMapsShared: true, originalUV: true };
  root.add(mesh); report.drawCalls = 1; report.triangles = batch.index.length / 3;
  report.maximumHeight = g.boundingBox.max.y; report.sourceModelIds = [...new Set([model.id, ...report.ornaments.map(p => p.modelId)])];
  if (JSON.stringify(MAP) !== sourceMap) throw Error('Jungle188 changed authoritative map data');
  root.userData.jungle188 = report; CITY_JUNGLE188.lastReport = report; return report;
}
// JUNGLE188_END
