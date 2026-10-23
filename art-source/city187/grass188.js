// GRASS188_BEGIN
// Functional concealment only: keep the 178 painted two-card representation.
// No brush, collision, navigation or sight data is edited by this module.
const GRASS188 = { shared: null, active: null, floor: null, report: null };

function grassMode188() {
  const value = new URLSearchParams(location.search).get('grass188');
  return value === 'off' || value === '0' ? 'off' : 'on';
}
function grassActive188() {
  return grassMode188() !== 'off' && !!MAP.layout185 &&
    typeof MAP_ART184 !== 'undefined' && MAP_ART184.isNew();
}
function grassHash188(text) {
  let hash = 2166136261;
  for (let i = 0; i < text.length; i++) hash = Math.imul(hash ^ text.charCodeAt(i), 16777619);
  return (hash >>> 0).toString(16).padStart(8, '0');
}
function grassPolygons188(map = MAP) {
  return (map.brushes || []).map(b => ({ id: b.id,
    points: b.points28?.length ? b.points28 : Array.from({ length: 32 }, (_, i) => BRUSH9.edge(b, i * Math.PI / 16)) }));
}
function grassSolidGrid188(solids = SOLIDS) {
  const grid = new Map(), cell = 8;
  for (const s of solids) {
    if (!Number.isFinite(s.x) || !Number.isFinite(s.z) || !Number.isFinite(s.r) || s.r < 0) continue;
    // Expansion covers the longest card as well as the original centre test.
    const r = s.r + 2;
    for (let x = Math.floor((s.x - r) / cell); x <= Math.floor((s.x + r) / cell); x++) {
      for (let z = Math.floor((s.z - r) / cell); z <= Math.floor((s.z + r) / cell); z++) {
        const key = x + ',' + z;
        if (!grid.has(key)) grid.set(key, []);
        grid.get(key).push(s);
      }
    }
  }
  return p => grid.get(Math.floor(p.x / cell) + ',' + Math.floor(p.z / cell)) || [];
}
function grassRayLimit188(p, direction, polygon, solids, limit) {
  let distance = limit;
  const cross = (a, b) => a.x * b.z - a.z * b.x;
  for (let i = 0; i < polygon.length; i++) {
    const a = polygon[i], b = polygon[(i + 1) % polygon.length];
    const edge = { x: b.x - a.x, z: b.z - a.z }, delta = { x: a.x - p.x, z: a.z - p.z };
    const den = cross(direction, edge);
    if (Math.abs(den) < 1e-10) continue;
    const t = cross(delta, edge) / den, u = cross(delta, direction) / den;
    if (t > 1e-8 && u >= -1e-8 && u <= 1 + 1e-8) distance = Math.min(distance, Math.max(0, t - .025));
  }
  for (const s of solids) {
    const dx = s.x - p.x, dz = s.z - p.z, along = dx * direction.x + dz * direction.z;
    const radius = s.r + .025, discriminant = radius * radius - (dx * dx + dz * dz - along * along);
    if (along <= 0 || discriminant <= 0) continue;
    const entry = along - Math.sqrt(discriminant);
    if (entry > 0) distance = Math.min(distance, entry);
  }
  return distance;
}
function grassPlan188(mobile = MOBILE_BOOT177, polygons = grassPolygons188(), query = grassSolidGrid188()) {
  const spots = [], perBrush = [], stepX = mobile ? 1.33 : 1.22, stepZ = mobile ? 1.24 : 1.15;
  const collect = (sx, sz, baseline) => {
    let count = 0;
    for (let bi = 0; bi < polygons.length; bi++) {
      const brush = polygons[bi], ps = brush.points;
      const xs = ps.map(p => p.x), zs = ps.map(p => p.z), start = spots.length;
      let row = 0;
      for (let x = Math.min(...xs) + .65; x < Math.max(...xs) - .25; x += sx, row++) {
        for (let z = Math.min(...zs) + .65; z < Math.max(...zs) - .25; z += sz) {
          const p = { x: x + Math.sin(row * 2.4 + z * 1.13) * .43,
            z: z + Math.cos(x * 1.7 - z * .37) * .39 };
          if (!Arena160.inside(p, ps)) continue;
          const edge = Math.min(...ps.map((a, i) => Arena160.segment(p, a, ps[(i + 1) % ps.length])));
          if (edge < .30) continue;
          const near = query(p);
          if (near.some(s => Math.hypot(s.x - p.x, s.z - p.z) < s.r + .30)) continue;
          count++;
          if (baseline) continue;
          const rim = .65 + .35 * Math.min(1, edge / 2), cluster = .5 + .5 * Math.sin(p.x * 1.31 + p.z * .91);
          const angle = Math.sin(p.x * .93 + p.z * .61) * Math.PI;
          const width = 1.95 + .66 * (.5 + .5 * Math.cos(p.z * 1.57 + p.x * .95));
          const cards = [];
          for (let j = 0; j < 2; j++) {
            // Keep two cards; crossing at ~75 degrees fills the old narrow V.
            const a = angle + (j ? 1.31 : 0), d = { x: Math.cos(a), z: -Math.sin(a) };
            const half = width * (j ? .88 : 1) * .5;
            const safe = Math.min(grassRayLimit188(p, d, ps, near, half),
              grassRayLimit188(p, { x: -d.x, z: -d.z }, ps, near, half));
            cards.push({ angle: a, width: safe * 2, height: (2 + cluster) * rim * 1.15 * (j ? .9 : 1) });
          }
          spots.push({ ...p, brush: bi, cards });
        }
      }
      if (!baseline) perBrush.push({ id: brush.id || String(bi), clumps: spots.length - start });
    }
    return count;
  };
  // This is the actual final 178 algorithm, not the superseded 147 native mesh.
  const baseline = collect(1.5, 1.4, true);
  collect(stepX, stepZ, false);
  return { spots, perBrush, baseline, mobile, stepX, stepZ,
    brushHash: grassHash188(JSON.stringify(polygons)), solidHash: grassHash188(JSON.stringify(SOLIDS)) };
}
function grassShared188() {
  if (GRASS188.shared?.source === functionalBrushImage162) return GRASS188.shared;
  if (GRASS188.shared) grassRelease188(true);
  const texture = new THREE.Texture(functionalBrushImage162);
  texture.needsUpdate = true; texture.encoding = THREE.sRGBEncoding;
  texture.minFilter = THREE.LinearMipmapLinearFilter; texture.magFilter = THREE.LinearFilter;
  texture.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());
  texture.name = 'Functional concealment / original painted leaves 178';
  texture.userData.artShared180 = texture.userData.heroShared179 = true;
  const geometry = new THREE.PlaneGeometry(1, 1); geometry.translate(0, .48, 0);
  const colors = [], uv = geometry.attributes.uv;
  for (let i = 0; i < uv.count; i++) {
    const t = uv.getY(i);
    colors.push(.65 + .39 * t, .80 + .28 * t, .68 + .20 * t);
  }
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.userData.heroShared179 = true;
  const material = new THREE.MeshBasicMaterial({ map: texture, color: new THREE.Color(.84, .95, .80),
    vertexColors: true, alphaTest: .16, side: THREE.DoubleSide });
  material.name = 'Functional concealment / dense root-tip leaves 188';
  material.userData.heroShared179 = true;
  const floorMaterial = new THREE.MeshBasicMaterial({ color: sRGB('#4c6147'), transparent: true,
    opacity: .08, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetUnits: -2 });
  floorMaterial.userData.heroShared179 = true;
  GRASS188.shared = { source: functionalBrushImage162, texture, geometry, material, floorMaterial };
  return GRASS188.shared;
}
function grassRelease188(disposeShared = false) {
  const active = GRASS188.active;
  if (active) {
    active.root.parent?.remove(active.root);
    active.mesh.dispose(); // r150 owns per-instance GPU buffers on the mesh.
    GRASS188.active = null;
  }
  if (disposeShared) {
    GRASS188.floor?.geometry.dispose(); GRASS188.floor = null;
    if (GRASS188.shared) {
      for (const key of ['geometry', 'texture', 'material', 'floorMaterial']) GRASS188.shared[key].dispose();
      GRASS188.shared = null;
    }
  }
}
function grassReport188() { return GRASS188.report; }
const grassBuildBase188 = buildReed147;
buildReed147 = function () {
  grassRelease188(false);
  if (!grassActive188() || !functionalBrushImage162) {
    GRASS188.report = { active: false, mode: grassMode188(), legacyPreserved: true };
    return grassBuildBase188.apply(this, arguments);
  }
  const shared = grassShared188(), polygons = grassPolygons188(), plan = grassPlan188(MOBILE_BOOT177, polygons);
  const root = new THREE.Group(); root.name = 'Functional concealment / dense painted clumps 188';
  Object.assign(root.userData, { arkOwned: true, brush9: true, providesConcealment: true, grass188: true });
  const mesh = new THREE.InstancedMesh(shared.geometry, shared.material, plan.spots.length * 2), object = new THREE.Object3D();
  const bounds = new THREE.Box3(), point = new THREE.Vector3();
  for (let i = 0; i < plan.spots.length; i++) {
    const p = plan.spots[i];
    for (let j = 0; j < 2; j++) {
      const card = p.cards[j], slot = i * 2 + j;
      object.position.set(p.x, .085, p.z); object.rotation.set(0, card.angle, 0);
      object.scale.set(card.width, card.height, 1); object.updateMatrix();
      mesh.setMatrixAt(slot, object.matrix);
      mesh.setColorAt(slot, new THREE.Color().setScalar(.94 + .06 * (.5 + .5 * Math.sin(p.x * 1.7 + p.z * .73))));
      for (const x of [-.5, .5]) for (const y of [-.02, .98]) bounds.expandByPoint(point.set(x, y, 0).applyMatrix4(object.matrix));
    }
  }
  mesh.name = 'Functional concealment / upright leaf cards 188';
  Object.assign(mesh.userData, { arkOwned: true, providesConcealment: true, grass188: true });
  // Three r150 Frustum.intersectsObject reads geometry.boundingSphere, ignoring
  // instance matrices. A local card sphere would incorrectly cull nearby grass.
  // Preserve 178's conservative culling; explicit world bounds are audited below.
  mesh.frustumCulled = false;
  root.add(mesh);
  if (!GRASS188.floor || GRASS188.floor.hash !== plan.brushHash) {
    GRASS188.floor?.geometry.dispose();
    const shade = arenaBatch161(), holder = new THREE.Group();
    for (const b of polygons) shade.poly(b.points, .072, [1, 1, 1]);
    const floor = shade.mesh(holder, shared.floorMaterial, 'Functional concealment / ground footprint 188');
    if (floor) { floor.geometry.userData.heroShared179 = true; GRASS188.floor = { hash: plan.brushHash, geometry: floor.geometry }; }
  }
  let floorTriangles = 0;
  if (GRASS188.floor) {
    const floor = new THREE.Mesh(GRASS188.floor.geometry, shared.floorMaterial);
    floor.name = 'Functional concealment / ground footprint 188'; floor.renderOrder = -22;
    floor.userData.arkOwned = true; root.add(floor);
    floorTriangles = (floor.geometry.index?.count || floor.geometry.attributes.position.count) / 3;
  }
  mapDecor.add(root); GRASS188.active = { root, mesh };
  BRUSH_VIEW9.triangles = plan.spots.length * 4;
  buildReed147.count = plan.spots.length;
  GRASS188.report = { active: true, revision: 'functional-painted-grass188', mapId: MAP.id,
    profile: plan.mobile ? 'mobile' : 'pc', baselineRevision: 178, baselineClumps: plan.baseline,
    baselineCards: plan.baseline * 2, baselineTriangles: plan.baseline * 4,
    clumps: plan.spots.length, cards: mesh.count, triangles: plan.spots.length * 4,
    densityGain: plan.spots.length / Math.max(1, plan.baseline) - 1,
    heightFactor: 1.15, drawCalls: root.children.length, baselineDrawCalls: 2,
    totalTriangles: plan.spots.length * 4 + floorTriangles, footprintTriangles: floorTriangles,
    perBrush: plan.perBrush, emptyBrushes: plan.perBrush.filter(b => !b.clumps).length,
    brushHash: plan.brushHash, solidHash: plan.solidHash,
    bounds: { min: bounds.min.toArray(), max: bounds.max.toArray() },
    alphaTest: shared.material.alphaTest, texture: { width: shared.texture.image.width, height: shared.texture.image.height },
    functionalOnly: true, visibilityChanged: false, collisionChanged: false, perFrameWork: false,
    culling: '178 conservative; Three r150 does not instance-transform object spheres' };
  root.userData.grass188Report = GRASS188.report;
  buildReed147.audit162 = GRASS188.report;
  return root;
};
Object.assign(buildReed147, grassBuildBase188);
const grassClearBase188 = clearMapDecor;
clearMapDecor = function () { grassRelease188(false); return grassClearBase188.apply(this, arguments); };
// GRASS188_END
