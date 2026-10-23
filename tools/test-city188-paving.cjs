'use strict';
// Runs against the existing real-map / real-Three offscreen fixture. It is an
// extension of test-city187-surfaces.cjs, not a gameplay or hardware benchmark.
const fs = require('node:fs'), path = require('node:path');
module.exports = async function testPaving188(page, root) {
  const resources = fs.readFileSync(path.join(root, 'art-source/city187/resources.js'), 'utf8');
  const materialSource = resources.slice(resources.indexOf('CITY187.material=function(group)'));
  const data = JSON.parse(fs.readFileSync(path.join(root, 'art-source/city187/native/city-materials.json'), 'utf8'));
  const png = name => 'data:image/png;base64,' + fs.readFileSync(path.join(root, 'art-source/city187/native', name)).toString('base64');
  await page.evaluate(async ({ materials, images }) => {
    CITY187.modelData = { materials };
    CITY187.materials.delete('unreal'); CITY187.materials.delete('latelan');
    for (const [key, url] of Object.entries(images)) {
      const image = new Image(); image.src = url; await image.decode();
      const canvas = document.createElement('canvas'); canvas.width = image.width; canvas.height = image.height;
      canvas.getContext('2d').drawImage(image, 0, 0);
      const texture = new THREE.CanvasTexture(canvas); texture.flipY = true;
      texture.encoding = key.endsWith('D') || key.endsWith('E') ? THREE.sRGBEncoding : THREE.LinearEncoding;
      texture.userData.heroShared179 = texture.userData.artShared180 = texture.userData.cityShared187 = true;
      CITY187.textures.set(key, texture);
    }
  }, { materials: data.materials, images: { unrealD: png('TX_Unrealshapes_D.png'), unrealM: png('TX_Unrealshapes_M.png'), unrealE: png('TX_Unrealshapes_E.png'),
    latelanD: png('TX_latelan_D.png'), latelanN: png('TX_latelan_N.png'), latelanM: png('TX_latelan_M.png'), latelanE: png('TX_latelan_E.png') } });
  await page.addScriptTag({ content: materialSource });
  return page.evaluate(() => {
    const check = (v, message) => { if (!v) throw Error(message); }, tests = [];
    const close = (a, b, tolerance = 1e-5) => Math.abs(a - b) <= tolerance;
    const area = ps => Math.abs(ps.reduce((s, p, i) => { const q = ps[(i + 1) % ps.length]; return s + p.x * q.z - q.x * p.z; }, 0)) / 2;
    const inPolygon = (p, ps) => Arena160.inside(p, ps);
    const beforeMap = JSON.stringify(MAP), sourcePixels = [...CITY187.textures].filter(([key]) => /^(unreal|latelan)[DMNE]$/.test(key)).map(([key, texture]) => [key, texture.image.toDataURL()]);
    const nearPlane = cityClipLine188([{ x: .5e-9, z: 0, y: .052, u: .2, v: .7 },
      { x: 1.5e-9, z: 1, y: .032, u: .8, v: .3 }, { x: -1, z: 1, y: .032, u: .8, v: .3 }], { x: 0, z: 0 }, { x: 0, z: 1 });
    check(nearPlane.every(p => p.y >= .032 && p.y <= .052 && p.u >= .2 && p.u <= .8 && p.v >= .3 && p.v <= .7), 'Near-coincident clip plane extrapolated native attributes beyond a source edge');
    tests.push('epsilon-classified clipping cannot extrapolate source height / UV beyond its edge');
    CITY187.mode = 'all'; window.pavingModeForTest188 = 'off';
    const offRoot = makeSurfaceTestRoot187(), off = citySurfaces187(offRoot);
    check(!off.paving188 && !offRoot.children.some(m => m.userData.city188), 'Default-off created native floor geometry');
    const oldPixels = new Uint8ClampedArray(CITY_SURFACES187.canvas.getContext('2d').getImageData(0, 0, 2048, 2048).data);
    const oldAtlas = CITY_SURFACES187.texture;
    tests.push('explicit-off leaves the 187 floor and floor draw count unchanged');
    window.pavingModeForTest188 = 'sample';
    const sampleRoot = makeSurfaceTestRoot187(), sample = citySurfaces187(sampleRoot), paving = sample.paving188;
    check(paving && paving.drawCalls === 2 && sample.drawCalls <= 4 && paving.tileCount > 80, 'Native sample floor was not built within two batches');
    check(paving.regions.every(r => CITY_PAVING188.samples.some(s => r.points.every(p => Math.abs(p.x - s.x) <= s.width / 2 + 1e-7 && Math.abs(p.z - s.z) <= s.depth / 2 + 1e-7))), 'A sample region escaped the two review rectangles');
    check(new Set(paving.regions.map(r => r.sample)).size === 2, 'One review sample is missing');
    check(sample.highgroundColumns === 'restored-white-cylinders183' && !sample.suppressedLegacyColumns.length, 'Review mode replaced the restored round columns');
    tests.push('sample isolation uses both review rectangles and retains original round columns');
    const newPixels = CITY_SURFACES187.canvas.getContext('2d').getImageData(0, 0, 2048, 2048).data;
    let outsideChanged = 0, insideChanged = 0, sampleInterior = 0, nativeMacroPixels = 0;
    for (let py = 0; py < 2048; py++) for (let px = 0; px < 2048; px++) {
      const x = (px + .5) / 2048 * MAP.halfX * 2 - MAP.halfX, z = (py + .5) / 2048 * MAP.halfZ * 2 - MAP.halfZ, i = (py * 2048 + px) * 4;
      const inside = CITY_PAVING188.samples.some(s => Math.abs(x - s.x) <= s.width / 2 + .5 && Math.abs(z - s.z) <= s.depth / 2 + .5);
      const changed = [0, 1, 2, 3].some(c => oldPixels[i + c] !== newPixels[i + c]);
      if (changed) { if (inside) insideChanged++; else outsideChanged++; }
      if (paving.regions.some(r => inPolygon({ x, z }, r.points))) { sampleInterior++; if (newPixels[i + 3] > 200) nativeMacroPixels++; }
    }
    check(!outsideChanged && insideChanged > 5000, 'Review atlas changed 187 art outside sample or failed to remove its micro stamp');
    check(nativeMacroPixels / sampleInterior < .15, 'Review sample retained an opaque low-resolution atlas floor');
    tests.push('actual RGBA atlas outside the samples is byte-identical and sample micro stamps are removed');
    const meshes = sampleRoot.children.filter(m => m.userData.city188?.role === 'native-paving'), byGroup = new Map(meshes.map(m => [m.name.includes('latelan') ? 'latelan' : 'unreal', m]));
    let checkedVertices = 0, clippedVertices = 0, maxUVError = 0, maxNormalError = 0;
    const normalize = a => { const n = Math.hypot(...a); return a.map(v => v / n); };
    for (const mesh of meshes) {
      const g = mesh.geometry, p = g.attributes.position, n = g.attributes.normal, uv = g.attributes.uv, colour = g.attributes.color;
      check(mesh.userData.arkOwned && !mesh.castShadow && mesh.renderOrder < 0 && g.index.count % 3 === 0 && colour.count === p.count, 'Paving geometry ownership or render budget changed');
      for (let i = 0; i < g.index.count; i++) check(g.index.getX(i) < p.count, 'Paving index exceeds its vertex array');
      for (let i = 0; i < p.count; i++) check(close(Math.hypot(n.getX(i), n.getY(i), n.getZ(i)), 1, 2e-6) && p.getY(i) >= paving.height.grout - 1e-6 && p.getY(i) <= .06, 'Paving normal or height is invalid');
    }
    // Recover barycentric coordinates independently from the emitted world
    // vertex and untouched source triangle. This catches regenerated UVs,
    // wrong yaw / inverse normal scales, and clipping attributes by nearest
    // vertex instead of interpolation.
    for (const patch of paving.nativePatches) {
      const model = CITY187.models.get(patch.modelId), g = byGroup.get(patch.group).geometry, t = patch.transform, co = Math.cos(t.yaw), si = Math.sin(t.yaw);
      const world = index => {
        const x = model.positions[index * 3] * t.sx, z = model.positions[index * 3 + 2] * t.sz;
        return { x: t.x + co * x - si * z, z: t.z + si * x + co * z, y: t.y + model.positions[index * 3 + 1] * t.sy };
      };
      for (const entry of patch.lineage) {
        const ids = model.indices.slice(entry.sourceTriangle * 3, entry.sourceTriangle * 3 + 3), a = world(ids[0]), b = world(ids[1]), c = world(ids[2]);
        const denominator = (b.z - c.z) * (a.x - c.x) + (c.x - b.x) * (a.z - c.z);
        check(Math.abs(denominator) > 1e-10, 'Paving included a vertical source face');
        const normals = ids.map(i => normalize([(co * model.normals[i * 3] / t.sx - si * model.normals[i * 3 + 2] / t.sz), model.normals[i * 3 + 1] / t.sy,
          (si * model.normals[i * 3] / t.sx + co * model.normals[i * 3 + 2] / t.sz)]));
        for (let k = 0; k < 3; k++) {
          const index = g.index.getX(entry.indexStart + k), p = g.attributes.position, uv = g.attributes.uv, n = g.attributes.normal, x = p.getX(index), z = p.getZ(index);
          const wa = ((b.z - c.z) * (x - c.x) + (c.x - b.x) * (z - c.z)) / denominator;
          const wb = ((c.z - a.z) * (x - c.x) + (a.x - c.x) * (z - c.z)) / denominator, weights = [wa, wb, 1 - wa - wb];
          check(weights.every(w => w >= -8e-4 && w <= 1.0008), 'Clipped vertex escaped its original native triangle');
          for (let channel = 0; channel < 2; channel++) {
            const expected = weights.reduce((sum, w, j) => sum + w * model.uv[ids[j] * 2 + channel], 0), actual = channel ? uv.getY(index) : uv.getX(index);
            maxUVError = Math.max(maxUVError, Math.abs(expected - actual));
          }
          const expectedNormal = normalize([0, 1, 2].map(channel => weights.reduce((sum, w, j) => sum + w * normals[j][channel], 0)));
          maxNormalError = Math.max(maxNormalError, Math.hypot(expectedNormal[0] - n.getX(index), expectedNormal[1] - n.getY(index), expectedNormal[2] - n.getZ(index)));
          checkedVertices++; if (weights.filter(w => w > 1e-4 && w < .9999).length >= 2) clippedVertices++;
        }
      }
    }
    check(checkedVertices > 1000 && clippedVertices > 100 && maxUVError < 3e-5 && maxNormalError < .006, 'Original UV / normal interpolation failed: ' + JSON.stringify({ checkedVertices, clippedVertices, maxUVError, maxNormalError }));
    tests.push('real native triangle barycentric UV and inverse-scale normal interpolation');
    // Project triangles into a spatial index; sample deterministic world
    // points independently of the source clipping algorithm. Tile seams are
    // intentionally grout, but grout itself must completely cover the authored
    // road or court and no point may have two native tiles on top of it.
    const buckets = new Map(), triangles = [];
    for (const mesh of meshes) {
      const g = mesh.geometry, groutIndices = new Set(paving.groutPatches.filter(p => p.group === (mesh.name.includes('latelan') ? 'latelan' : 'unreal')).flatMap(p => Array.from({ length: p.indexCount / 3 }, (_, i) => p.indexStart + i * 3)));
      for (let i = 0; i < g.index.count; i += 3) {
        const ps = [0, 1, 2].map(k => { const j = g.index.getX(i + k); return { x: g.attributes.position.getX(j), z: g.attributes.position.getZ(j) }; });
        if (area(ps) < 1e-8) continue;
        const entry = { ps, grout: groutIndices.has(i) }, index = triangles.push(entry) - 1;
        const x0 = Math.floor(Math.min(...ps.map(p => p.x)) / 2), x1 = Math.floor(Math.max(...ps.map(p => p.x)) / 2), z0 = Math.floor(Math.min(...ps.map(p => p.z)) / 2), z1 = Math.floor(Math.max(...ps.map(p => p.z)) / 2);
        for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) { const key = x + '/' + z; if (!buckets.has(key)) buckets.set(key, []); buckets.get(key).push(index); }
      }
    }
    const roads = MAP.surfaces28.filter(s => s.kind === 'road'), bases = MAP.surfaces28.filter(s => s.kind === 'base');
    let expectedPoints = 0, gaps = 0, nativeOverlaps = 0, groutOverlaps = 0, tilePoints = 0;
    const laneDistance = p => Math.min(...MAP.lanes.flatMap(l => l.points.slice(1).map((b, i) => { const a = l.points[i], dx = b.x - a.x, dz = b.z - a.z, t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.z - a.z) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(p.x - a.x - t * dx, p.z - a.z - t * dz); })));
    const distanceToPoly = (p, ps) => Math.min(...ps.map((b, i) => { const a = ps[(i + 1) % ps.length], dx = b.x - a.x, dz = b.z - a.z, t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.z - a.z) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(p.x - a.x - t * dx, p.z - a.z - t * dz); }));
    for (const sample of CITY_PAVING188.samples) for (let z = sample.z - sample.depth / 2 + .137; z < sample.z + sample.depth / 2; z += .173) for (let x = sample.x - sample.width / 2 + .117; x < sample.x + sample.width / 2; x += .173) {
      const p = { x, z }, base = bases.some(s => inPolygon(p, s.points)), road = roads.some(s => inPolygon(p, s.points));
      if (!(base || road && laneDistance(p) < MAP.laneW / 2 - .05) || paving.exclusions.some(ps => inPolygon(p, ps) || distanceToPoly(p, ps) < .01)) continue;
      const hits = (buckets.get(Math.floor(x / 2) + '/' + Math.floor(z / 2)) || []).map(i => triangles[i]).filter(t => inPolygon(p, t.ps));
      // Test points on a triangle's shared numerical boundary are excluded;
      // they are not allowed to excuse an area-sized missing / duplicate tile.
      if (hits.some(t => distanceToPoly(p, t.ps) < 2e-5)) continue;
      expectedPoints++; const grout = hits.filter(t => t.grout).length, tile = hits.length - grout;
      if (!grout) gaps++; if (grout > 1) groutOverlaps++; if (tile > 1) nativeOverlaps++; if (tile) tilePoints++;
    }
    check(expectedPoints > 10000 && !gaps && !nativeOverlaps && !groutOverlaps && tilePoints / expectedPoints > .88, 'Independent world coverage failed: ' + JSON.stringify({ expectedPoints, gaps, nativeOverlaps, groutOverlaps, tilePoints }));
    tests.push('independent world-point coverage detects floor gaps / double tiles and retains narrow grout');
    for (const group of ['unreal', 'latelan']) {
      const material = byGroup.get(group).material, original = CITY187.material(group);
      check(material !== original && material.vertexColors && !original.vertexColors, 'Paving tint modified a source architecture material');
      for (const slot of ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'emissiveMap']) check(material[slot] === original[slot], 'Paving copied a source texture instead of sharing ' + slot);
      const shader = { uniforms: {}, vertexShader: THREE.ShaderLib.standard.vertexShader, fragmentShader: THREE.ShaderLib.standard.fragmentShader };
      material.onBeforeCompile(shader);
      check(shader.fragmentShader.includes('cityMask187') && shader.fragmentShader.includes('pavingInkArt188') && shader.uniforms.pavingEnabled188 === CITY_SURFACES187.enabledUniform, 'Original mask or macro ink shader was lost on clone');
      if (group === 'latelan') check(shader.fragmentShader.includes('cityBC5Normal187(texture2D(normalMap,vUv).rg)'), 'Original BC5 normal decoding was lost on clone');
      check(material.customProgramCacheKey().startsWith(original.customProgramCacheKey()), 'Native source program key was lost');
      check(material.userData.artShared180 && material.userData.heroShared179, 'Shared material lost map rebuild disposal protection');
    }
    const sampledMaterials = meshes.map(m => m.material), textureCount = CITY187.textures.size;
    const rebuiltRoot = makeSurfaceTestRoot187(), rebuilt = citySurfaces187(rebuiltRoot);
    check(rebuiltRoot.children.filter(m => m.userData.city188).every(m => sampledMaterials.includes(m.material)), 'Sample rebuild allocated another shared material');
    check(CITY187.textures.size === textureCount && CITY_SURFACES187.texture === oldAtlas, 'Sample rebuild allocated another atlas / texture');
    // Compile the real cloned materials, with their native normal and mask
    // textures, in WebGL. CPU string assertions alone cannot catch GLSL errors.
    const glErrors = [], oldConsoleError = console.error; console.error = (...args) => { glErrors.push(args.join(' ')); };
    const previewRenderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
    previewRenderer.setSize(800, 600); previewRenderer.outputEncoding = THREE.sRGBEncoding;
    const previewScene = new THREE.Scene(); previewScene.background = new THREE.Color('#a9b4bd');
    previewScene.add(new THREE.HemisphereLight(0xe4edf5, 0x58606b, 1.0));
    const sun = new THREE.DirectionalLight(0xfff7e8, .9); sun.position.set(-20, 40, -15); previewScene.add(sun);
    const previewFloor = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.MeshStandardMaterial({ color: '#c9d3da', roughness: .9 }));
    previewFloor.rotation.x = -Math.PI / 2; previewFloor.position.set(-30, .026, -32); previewScene.add(previewFloor);
    for (const mesh of meshes) previewScene.add(new THREE.Mesh(mesh.geometry, mesh.material));
    const camera = new THREE.OrthographicCamera(-21, 21, 15.75, -15.75, .1, 150);
    camera.position.set(-30, 30, -6); camera.lookAt(-30, 0, -32);
    citySetSurfaceEnabled187(true); previewRenderer.render(previewScene, camera);
    const previewPNG = previewRenderer.domElement.toDataURL();
    const context = previewRenderer.getContext(), pixels = new Uint8Array(800 * 600 * 4);
    context.readPixels(0, 0, 800, 600, context.RGBA, context.UNSIGNED_BYTE, pixels);
    console.error = oldConsoleError;
    check(!glErrors.length && previewRenderer.info.render.calls <= 3 && previewRenderer.info.programs.length >= 2, 'Actual WebGL native paving compilation failed: ' + glErrors.join('\n'));
    let chromaPixels = 0; for (let i = 0; i < pixels.length; i += 4) if (Math.max(pixels[i], pixels[i + 1], pixels[i + 2]) - Math.min(pixels[i], pixels[i + 1], pixels[i + 2]) > 15) chromaPixels++;
    check(chromaPixels > 5000, 'Native source textures rendered as an untextured white floor');
    previewFloor.geometry.dispose(); previewFloor.material.dispose(); previewRenderer.dispose(); previewRenderer.forceContextLoss();
    tests.push('real WebGL compiles native D / BC5 normal / source mask clone and renders original texture detail');
    let disposed = 0; meshes.forEach(m => { m.geometry.addEventListener('dispose', () => disposed++); });
    for (const mesh of meshes) { if (mesh.userData.arkOwned && !mesh.geometry.userData.heroShared179) mesh.geometry.dispose(); }
    check(disposed === 2 && sampledMaterials.every(m => m.userData.heroShared179), 'Owned floor geometry / cached material lifetimes are wrong');
    citySetSurfaceEnabled187(false); check(CITY_SURFACES187.enabledUniform.value === 0, 'Cached paving shader cannot be disabled for old map');
    tests.push('actual native BC5 / mask shader survives clone, tint is isolated, maps and material cache survive rebuild');
    tests.push('root-owned floor geometry disposes while shared material / atlas remain retained');
    check(paving.primaryUVPixelsPerWU.unrealPC > 70 && paving.primaryUVPixelsPerWU.unrealMobile > 35, 'Native UV detail regressed to the global low-density atlas');
    check(JSON.stringify(MAP) === beforeMap && sourcePixels.every(([key, data]) => CITY187.textures.get(key).image.toDataURL() === data), 'Paving mutated authored map or source texture pixels');
    tests.push('sample minimum native UV density is over 70 PC / 35 mobile px per WU without new textures');
    window.pavingModeForTest188 = 'all';
    const allRoot = makeSurfaceTestRoot187(), allReport = citySurfaces187(allRoot), allBounds = [];
    for (const mesh of allRoot.children.filter(m => m.userData.city188?.role === 'native-paving')) {
      mesh.geometry.computeBoundingBox(); const box = mesh.geometry.boundingBox;
      const positions = mesh.geometry.attributes.position, badVertices = [];
      for (let i = 0; i < positions.count && badVertices.length < 8; i++) if (positions.getY(i) < .028 || positions.getY(i) > .053)
        badVertices.push({ index: i, x: positions.getX(i), y: positions.getY(i), z: positions.getZ(i) });
      allBounds.push({ name: mesh.name, minY: box.min.y, maxY: box.max.y, badVertices });
    }
    check(allBounds.every(b => b.minY >= .028 && b.maxY <= .053), 'All rollout floor heights failed: ' + JSON.stringify(allBounds));
    tests.push('all rollout exact geometry bounds remain within .028 to .053 WU');
    check(allReport.paving188.nativePatches.some(p => p.lane === 'bot') && allReport.paving188.nativePatches.filter(p => p.lane === 'bot').every(p => p.grid.width === 2.4), 'Bottom lane did not retain its finer 2.4-WU paving rhythm');
    const allPaving = allReport.paving188, allMeshes = new Map(allRoot.children.filter(m => m.userData.city188?.role === 'native-paving').map(m => [m.name.includes('latelan') ? 'latelan' : 'unreal', m]));
    const groutTriangles = [];
    for (const patch of allPaving.groutPatches) {
      const g = allMeshes.get(patch.group).geometry;
      for (let i = patch.indexStart; i < patch.indexStart + patch.indexCount; i += 3)
        groutTriangles.push([0, 1, 2].map(k => { const n = g.index.getX(i + k); return { x: g.attributes.position.getX(n), z: g.attributes.position.getZ(n) }; }));
    }
    let facilityFloorPoints = 0;
    for (const footprint of allPaving.quietStructureFootprints) {
      const x0 = Math.min(...footprint.map(p => p.x)), x1 = Math.max(...footprint.map(p => p.x)), z0 = Math.min(...footprint.map(p => p.z)), z1 = Math.max(...footprint.map(p => p.z));
      for (let iz = 1; iz <= 3; iz++) for (let ix = 1; ix <= 3; ix++) {
        const p = { x: x0 + (x1 - x0) * ix / 4 + .00017, z: z0 + (z1 - z0) * iz / 4 + .00013 };
        if (!allPaving.regions.some(r => inPolygon(p, r.points))) continue;
        check(groutTriangles.some(t => inPolygon(p, t)), 'Facility full box cut a rectangular hole in the continuous stone floor'); facilityFloorPoints++;
      }
    }
    check(facilityFloorPoints > 50 && allPaving.exclusions.length === 0, 'Facility quiet floors were not exercised');
    tests.push('quiet stone continues beneath all facility footprints rather than exposing old white rectangles');
    tests.push('bottom lane uses the finer 2.4-WU native tile grid');
    window.pavingModeForTest188 = 'off'; CITY_SURFACES187.key = ''; cityPaintSurfaces187(MAP);
    const restored = CITY_SURFACES187.canvas.getContext('2d').getImageData(0, 0, 2048, 2048).data;
    check(restored.every((v, i) => v === oldPixels[i]), 'Changing city188 back off did not exactly restore the 187 atlas');
    tests.push('switching city188 off restores all original 187 atlas bytes');
    return { passed: true, testCases: tests, drawCalls: paving.drawCalls, combinedSurfaceDrawCalls: sample.drawCalls,
      tileCount: paving.tileCount, triangles: paving.triangles, regions: paving.regions.length, checkedVertices, clippedVertices, maxUVError, maxNormalError,
      expectedPoints, gaps, nativeOverlaps, groutOverlaps, tileCoverage: tilePoints / expectedPoints, outsideChanged, insideChanged, nativeMacroFraction: nativeMacroPixels / sampleInterior,
      height: paving.height, primaryUVPixelsPerWU: paving.primaryUVPixelsPerWU, allBounds,
      allTileCount: allReport.paving188.tileCount, allTriangles: allReport.paving188.triangles,
      facilityFloorPoints,
      sampleOnlyReview: true, hardwareFPSBenchmark: false, previewPNG };
  });
};
