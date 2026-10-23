'use strict';
// Offscreen CPU/canvas verification of actual native geometry and the real map.
// No game, foreground window, network or authored map file is changed.
const fs = require('node:fs'), path = require('node:path'), assert = require('node:assert/strict'), os = require('node:os');
const { chromium } = require('./browser-dependencies.cjs');
const root = path.resolve(__dirname, '..');
const source = fs.readFileSync(path.join(root, 'art-source/city187/surfaces.js'), 'utf8');
const pavingSource = fs.readFileSync(path.join(root, 'art-source/city187/paving188.js'), 'utf8');
const highground = fs.readFileSync(path.join(root, 'art-source/sanctuary/highground.js'), 'utf8');
const start = highground.indexOf('function sanctuaryColumnPlan183('), end = highground.indexOf('\nfunction sanctuaryColumnWall183(', start);
assert(start > 0 && end > start);
const planSource = highground.slice(start, end);
const bandStart = highground.indexOf('function sanctuaryStoneBand183('), bandEnd = highground.indexOf('\nfunction sanctuaryScreen183(', bandStart);
assert(bandStart > 0 && bandEnd > bandStart);
const bandSource = highground.slice(bandStart, bandEnd);
const modelData = JSON.parse(fs.readFileSync(path.join(root, 'art-source/city187/native/city-candidates.json'), 'utf8'));
const map = require('../art-source/verdant185/layout.cjs').build();
const before = JSON.stringify(map);
const previous = JSON.parse(fs.readFileSync(path.join(root, 'tools/fixtures/church186-metadata.json'), 'utf8'));
const png = file => 'data:image/png;base64,' + fs.readFileSync(path.join(root, file)).toString('base64');
(async () => {
  let browser;
  try {
    try { os.setPriority(process.pid, os.constants.priority.PRIORITY_BELOW_NORMAL); } catch {}
    browser = await chromium.launch({ headless: true, executablePath: 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
      args: ['--disable-gpu', '--num-raster-threads=1', '--disable-background-networking'] });
    const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
    const errors = []; page.on('pageerror', e => errors.push(e.message));
    await page.setContent('<!doctype html><meta charset="utf-8"><title>City187 offscreen surfaces verification</title>');
    await page.addScriptTag({ content: fs.readFileSync(path.join(root, 'game/assets/72c8a8302444fb39cb8e04be1f556b2fdca798e606a99b4b37c8cfe3e3ee3272.js'), 'utf8') });
    await page.evaluate(async ({ map, data, church, images }) => {
      window.MAP = map; window.MOBILE_BOOT177 = false;
      window.cityMode188 = () => window.pavingModeForTest188 || 'off';
      window.Arena160 = { inside(p, ps) { let yes = false; for (let i = 0, j = ps.length - 1; i < ps.length; j = i++) {
        const a = ps[i], b = ps[j]; if ((a.z > p.z) !== (b.z > p.z) && p.x < (b.x - a.x) * (p.z - a.z) / (b.z - a.z) + a.x) yes = !yes;
      } return yes; } };
      window.renderer = { capabilities: { getMaxAnisotropy: () => 4 } };
      window.ARENA_HERO179 = { tiles: new Map() }; window.TACTICAL163 = { base: null };
      window.scene = new THREE.Scene(); window.buildArena160 = { floor: null };
      window.CITY187 = { ready: true, mode: 'all', models: new Map(data.models.map(m => [m.id, m])), textures: new Map(), materials: new Map() };
      window.cityActive187 = () => !!MAP.layout185 && CITY187.ready && CITY187.mode !== 'off';
      CITY187.material = group => CITY187.materials.get(group);
      for (const [group, url] of Object.entries(images)) {
        const image = new Image(); image.src = url; await image.decode();
        const canvas = document.createElement('canvas'); canvas.width = image.width; canvas.height = image.height; canvas.getContext('2d').drawImage(image, 0, 0);
        const texture = new THREE.CanvasTexture(canvas); texture.flipY = true;
        CITY187.materials.set(group, new THREE.MeshStandardMaterial({ map: texture }));
      }
      const canvas = document.createElement('canvas'); canvas.width = 4096; canvas.height = 2048;
      canvas.getContext('2d').fillStyle = '#e4e7e9'; canvas.getContext('2d').fillRect(0, 0, canvas.width, canvas.height);
      window.SANCTUARY183 = { canvas, atlasSide: 2048 };
      window.sanctuaryUpperContour183 = w => ({ points: w.points });
      window.sanctuaryEdgeDistance183 = (p, ps) => cityEdgeDistance187(p, ps);
      window.sanctuaryColumnFitsContour183 = (p, ps, margin) => Arena160.inside(p, ps) && cityEdgeDistance187(p, ps) >= p.radius + margin;
      window.buildingFootprint167 = w => {
        const xs = w.points.map(p => p.x), zs = w.points.map(p => p.z);
        return Math.max(...xs) - Math.min(...xs) < 22 && Math.max(...zs) - Math.min(...zs) < 22 &&
          [MAP.allyBase, MAP.enemyBase, ...MAP.towersA, ...MAP.towersE].some(p => Arena160.inside(p, w.points));
      };
      window.arenaWallHeight163 = () => 3.04;
      window.arenaColor161 = hex => new THREE.Color(hex).toArray();
      window.makeSurfaceTestRoot187 = () => {
        const root = new THREE.Group(); scene.add(root);
        for (const name of ['Arena / hand-painted ground', 'Arena / road foundations', 'Arena / vector paving']) {
          const mesh = new THREE.Mesh(new THREE.PlaneGeometry(294.4, 294.4), new THREE.MeshStandardMaterial()); mesh.name = name; root.add(mesh);
        }
        root.userData.church186 = church;
        const columns = MAP.walls23.filter(w => w.layout185?.kind === 'highground' && !w.sanctuarySeal183 && !buildingFootprint167(w)).flatMap(sanctuaryColumnPlan183);
        const footprints = [...new Set(columns.map(c => c.wallId))].map(wallId => ({ wallId, points: MAP.walls23.find(w => w.id === wallId).points }));
        root.userData.sanctuaryColumns183 = { columns, footprints };
        const batch = { p: [], c: [], uv: [], owners: [] };
        let owner = '';
        batch.tri = (a, b, c, colour, uv) => { for (let i = 0; i < 3; i++) {
          batch.p.push(...[a, b, c][i]); batch.c.push(...colour); batch.uv.push(...(uv?.[i] || [0, 0])); batch.owners.push(owner);
        } };
        for (const f of footprints) {
          owner = f.wallId;
          sanctuaryStoneBand183(batch, f.points, f.points, .015, .025, '#e8edf1');
          sanctuaryStoneBand183(batch, f.points, f.points, .025, .105, '#edf1f4');
          sanctuaryStoneBand183(batch, f.points, f.points, .105, .34, '#b7c5d2');
          sanctuaryStoneBand183(batch, f.points, f.points, .34, .56, '#e8eef4', 'blue');
          sanctuaryStoneBand183(batch, f.points, f.points, .56, .74, '#f3f6f9');
          sanctuaryStoneTop183(batch, f.points, .74, '#edf2f7');
        }
        // A sealed-side-gap fragment shares the old production pedestal batch.
        owner = 'protected-old-side-gap';
        batch.tri([0, .74, 0], [1, .74, 0], [0, .74, 1], [1, 1, 1]);
        const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.Float32BufferAttribute(batch.p, 3));
        pg.setAttribute('color', new THREE.Float32BufferAttribute(batch.c, 3)); pg.setAttribute('uv', new THREE.Float32BufferAttribute(batch.uv, 2));
        const plinth = new THREE.Mesh(pg, new THREE.MeshStandardMaterial({ vertexColors: true }));
        plinth.name = '白庭 / 连续白石台基'; plinth.userData.arkOwned = true;
        root.userData.testPlinth187 = { colours: batch.c.slice(), positions: batch.p.slice(), uv: batch.uv.slice(), owners: batch.owners.slice() };
        root.add(plinth);
        const old = new THREE.Group(); old.name = '白庭 / 高地白石圆柱';
        for (let k = 0; k < 2; k++) old.add(new THREE.InstancedMesh(new THREE.BoxGeometry(), new THREE.MeshStandardMaterial(), columns.length));
        root.add(old); return root;
      };
    }, { map, data: modelData, church: previous.church186.metadata, images: {
      unreal: png('art-source/city187/native/TX_Unrealshapes_D.png'), latelan: png('art-source/city187/native/TX_latelan_D.png') } });
    await page.addScriptTag({ content: pavingSource + '\n' + source + '\n' + planSource + '\n' + bandSource });
    const result = await page.evaluate(() => {
      const check = (value, message) => { if (!value) throw Error(message); };
      const baseMap = JSON.stringify(MAP), baseAtlas = SANCTUARY183.canvas.toDataURL();
      const originalImages = [...CITY187.materials].map(([key, material]) => [key, material.map.image.toDataURL()]);
      const neutral = cityNeutralStonePixel187(190, 160, 110);
      check(Math.max(...neutral) - Math.min(...neutral) < 8, 'Warm original stone chroma was not neutralized');
      const luminance = rgb => .2126 * rgb[0] + .7152 * rgb[1] + .0722 * rgb[2];
      check(Math.abs(luminance(neutral) - luminance([190, 160, 110])) < 1.5, 'Neutralization washed out original stone values');
      check(luminance(cityNeutralStonePixel187(210, 200, 190)) - luminance(cityNeutralStonePixel187(120, 110, 100)) > 88, 'Source carving contrast was flattened');
      const alphaFixture = document.createElement('canvas'); alphaFixture.width = alphaFixture.height = 5;
      const ac = alphaFixture.getContext('2d'), ai = ac.createImageData(5, 5);
      for (let i = 0; i < ai.data.length; i += 4) { ai.data[i] = ai.data[i + 1] = ai.data[i + 2] = i === 48 ? 150 : 100; ai.data[i + 3] = i % 12 === 0 ? 120 : 255; }
      ac.putImageData(ai, 0, 0); const oldAlphas = [...ai.data].filter((_, i) => i % 4 === 3);
      citySharpenCanvas187(alphaFixture);
      check([...ac.getImageData(0, 0, 5, 5).data].filter((_, i) => i % 4 === 3).every((v, i) => v === oldAlphas[i]), 'CPU sharpening changed alpha boundaries');
      const root = makeSurfaceTestRoot187(), all = citySurfaces187(root);
      check(all.drawCalls <= 2 && all.drawCalls > 0, 'Native geometry did not use two or fewer material batches');
      check(all.additionalFloorDrawCalls === 0, 'Paving added a render pass');
      check(all.placements.length > 15, 'Native placements are unexpectedly sparse');
      for (const lane of ['top', 'mid', 'bot']) check(all.placements.some(p => p.role.startsWith(lane + '-lane')), 'Missing actual native architecture on ' + lane);
      check(all.suppressedLegacyColumns.length === 0 && all.highgroundColumns === 'restored-white-cylinders183', 'Original round highground columns were not restored');
      const plinth = root.getObjectByName('白庭 / 连续白石台基'), baseline = root.userData.testPlinth187;
      const chosen = new Set(all.legacyPlinthBlend.completeNativeColumnIslands), colours = plinth.geometry.attributes.color.array;
      check(all.legacyPlinthBlend.recolouredTriangles === 0, 'Restored round-column plinth was recoloured');
      let changed = 0;
      for (let v = 0; v < baseline.owners.length; v++) {
        const differs = [0, 1, 2].some(c => Math.abs(colours[v * 3 + c] - baseline.colours[v * 3 + c]) > 1e-6);
        if (differs) { check(chosen.has(baseline.owners[v]), 'An unreplaced island or old seal was recoloured'); changed++; }
      }
      check(changed === 0, 'Restored round-column original plinth colours changed');
      const originalColumns = root.getObjectByName('白庭 / 高地白石圆柱');
      check(originalColumns.children.every(mesh => {
        const matrix = new THREE.Matrix4();
        for (let i = 0; i < mesh.count; i++) { mesh.getMatrixAt(i, matrix); if (matrix.determinant() === 0) return false; }
        return true;
      }), 'Original round-column instances were suppressed');
      check([...plinth.geometry.attributes.position.array].every((v, i) => Math.abs(v - baseline.positions[i]) < 2e-5), 'Plinth geometry moved');
      check([...plinth.geometry.attributes.uv.array].every((v, i) => Math.abs(v - baseline.uv[i]) < 1e-6), 'Plinth UVs moved');
      check(all.atlas.originalSourceStamps.length === 5 && all.atlas.originalSourceStamps.every(s => s.upwardUVTriangles > 0), 'Original UV floor stamps missing');
      function rasterCoverage(lane, surface, resolution, segments = cityLaneDomains187(lane, MAP.halfX).segments) {
        const reference = document.createElement('canvas'), sum = document.createElement('canvas');
        reference.width = reference.height = sum.width = sum.height = resolution;
        const path = (ctx, points) => { ctx.beginPath(); points.forEach((p, i) => i ? ctx.lineTo(p.x, p.z) : ctx.moveTo(p.x, p.z)); ctx.closePath(); };
        const k = resolution / (MAP.halfX * 2), r = reference.getContext('2d'), s = sum.getContext('2d');
        for (const ctx of [r, s]) { ctx.translate(MAP.halfX * k, MAP.halfX * k); ctx.scale(k, k); }
        path(r, surface.points); r.fillStyle = '#ffffff'; r.fill();
        path(s, surface.points); s.clip(); s.globalCompositeOperation = 'lighter'; s.fillStyle = '#400000';
        for (const segment of segments) if (segment.points.length >= 3) { path(s, segment.points); s.fill(); }
        const mask = r.getImageData(0, 0, resolution, resolution).data, value = s.getImageData(0, 0, resolution, resolution).data;
        let interior = 0, gaps = 0, overlaps = 0, antialiasPixels = 0; const examples = [];
        const joints = cityLaneDomains187(lane, MAP.halfX).joints, worldPixel = MAP.halfX * 2 / resolution;
        for (let i = 0; i < value.length; i += 4) if (mask[i + 3] === 255) {
          interior++; const v = value[i];
          if (v < 61 || v > 67) {
            const pixel = i / 4, x = (pixel % resolution + .5) * worldPixel - MAP.halfX, z = (Math.floor(pixel / resolution) + .5) * worldPixel - MAP.halfX;
            // Canvas quantizes two complementary clip edges separately. Bound
            // the small raster error to a single pixel touching that exact
            // shared edge; never excuse missing cells or area overlap.
            if (v >= 56 && v <= 72 && joints.some(j => Math.abs((x - j.point.x) * j.axis.x + (z - j.point.z) * j.axis.z) <= worldPixel)) { antialiasPixels++; continue; }
          }
          if (v < 61) gaps++; if (v > 67) overlaps++;
          if ((v < 61 || v > 67) && examples.length < 3) examples.push({ x: i / 4 % resolution, y: Math.floor(i / 4 / resolution), summedRed: v });
        }
        return { lane: lane.id, resolution, interior, gaps, overlaps, antialiasPixels, examples };
      }
      const partitionCoverage = [];
      for (const lane of MAP.lanes) {
        const surface = MAP.surfaces28.find(s => s.kind === 'road' && s.layout185?.lane === lane.id);
        for (const resolution of [1024, 2048]) {
          const coverage = rasterCoverage(lane, surface, resolution); partitionCoverage.push(coverage);
          check(coverage.interior > 1000 && !coverage.gaps && !coverage.overlaps, 'Canvas miter coverage failed: ' + JSON.stringify(coverage));
        }
      }
      const laneFixture = MAP.lanes.find(l => l.id === 'top'), roadFixture = MAP.surfaces28.find(s => s.layout185?.lane === 'top');
      const missing = cityLaneDomains187(laneFixture, MAP.halfX).segments; missing[4].points = [];
      check(rasterCoverage(laneFixture, roadFixture, 1024, missing).gaps > 10, 'Canvas regression failed to detect a removed miter cell');
      const duplicate = cityLaneDomains187(laneFixture, MAP.halfX).segments; duplicate.push({ ...duplicate[4] });
      check(rasterCoverage(laneFixture, roadFixture, 1024, duplicate).overlaps > 10, 'Canvas regression failed to detect overlapping cells');
      // Paint the actual production atlas in the reverse segment order. Old
      // overlapping rectangles change large areas; disjoint miter domains only
      // permit subpixel antialias differences next to their common cut lines.
      const atlasForward = new Uint8ClampedArray(CITY_SURFACES187.canvas.getContext('2d').getImageData(0, 0, 2048, 2048).data);
      const domainFunction = cityLaneDomains187;
      cityLaneDomains187 = (...args) => { const partition = domainFunction(...args); partition.segments.reverse(); return partition; };
      CITY_SURFACES187.key = ''; cityPaintSurfaces187(MAP);
      const atlasReverse = CITY_SURFACES187.canvas.getContext('2d').getImageData(0, 0, 2048, 2048).data;
      cityLaneDomains187 = domainFunction;
      const joints = MAP.lanes.flatMap(l => domainFunction(l, MAP.halfX).joints), pixelSize = MAP.halfX * 2 / 2048;
      let reorderedPixels = 0, awayFromSeams = 0;
      for (let i = 0; i < atlasForward.length; i += 4) {
        if (Math.max(...[0, 1, 2, 3].map(j => Math.abs(atlasForward[i + j] - atlasReverse[i + j]))) <= 3) continue;
        reorderedPixels++;
        const pixel = i / 4, x = (pixel % 2048 + .5) * pixelSize - MAP.halfX, z = (Math.floor(pixel / 2048) + .5) * pixelSize - MAP.halfZ;
        if (!joints.some(j => Math.abs((x - j.point.x) * j.axis.x + (z - j.point.z) * j.axis.z) <= pixelSize * 2.5)) awayFromSeams++;
      }
      check(!awayFromSeams, 'Paving paint depends on segment draw order away from miter seams: ' + awayFromSeams);
      CITY_SURFACES187.key = ''; cityPaintSurfaces187(MAP);
      const baseSurfaces = MAP.surfaces28.filter(s => s.kind === 'base'), roadSurfaces = MAP.surfaces28.filter(s => s.kind === 'road');
      const towersForRing = [...MAP.towersA, ...MAP.towersE].filter(t => t.tier28 !== 'inhibitor');
      const shoulderPoints = [], shoulderSize = CITY_SURFACES187.canvas.width, shoulderStep = 6;
      for (let py = 3; py < shoulderSize; py += shoulderStep) for (let px = 3; px < shoulderSize; px += shoulderStep) {
        const p = { x: (px + .5) / shoulderSize * MAP.halfX * 2 - MAP.halfX, z: (py + .5) / shoulderSize * MAP.halfZ * 2 - MAP.halfZ };
        if (!roadSurfaces.some(s => Arena160.inside(p, s.points)) || baseSurfaces.some(s => Arena160.inside(p, s.points) || cityEdgeDistance187(p, s.points) < 1.5)) continue;
        if (cityNearestLane187(p).distance < 8 || towersForRing.some(t => Math.abs(Math.hypot(p.x - t.x, p.z - t.z) - 4.5) < .8)) continue;
        shoulderPoints.push({ ...p, px, py });
      }
      function shoulderOpacity(canvas) {
        const rgba = canvas.getContext('2d').getImageData(0, 0, shoulderSize, shoulderSize).data;
        const unexpected = shoulderPoints.filter(p => rgba[(p.py * shoulderSize + p.px) * 4 + 3] > 1);
        return { checked: shoulderPoints.length, opaque: unexpected.length, examples: unexpected.slice(0, 3) };
      }
      const shoulder = shoulderOpacity(CITY_SURFACES187.canvas);
      check(shoulder.checked > 5000 && !shoulder.opaque, 'Roadside old material was covered by a bright flat atlas: ' + JSON.stringify(shoulder));
      const flatRegression = document.createElement('canvas'); flatRegression.width = flatRegression.height = shoulderSize;
      const fc = flatRegression.getContext('2d'); fc.drawImage(CITY_SURFACES187.canvas, 0, 0); fc.globalCompositeOperation = 'destination-over';
      const fk = shoulderSize / (MAP.halfX * 2); fc.translate(MAP.halfX * fk, MAP.halfZ * fk); fc.scale(fk, fk); fc.fillStyle = '#d7dddf';
      for (const s of roadSurfaces) { fc.beginPath(); s.points.forEach((p, i) => i ? fc.lineTo(p.x, p.z) : fc.moveTo(p.x, p.z)); fc.closePath(); fc.fill(); }
      check(shoulderOpacity(flatRegression).opaque > 5000, 'Roadside regression fixture did not reproduce the old whole-road fill bug');
      // A small real WebGL comparison uses a textured old floor. Turning on the
      // production city shader must leave roadside texture texels unchanged,
      // rather than merely passing a string/alpha assertion in a CPU fixture.
      const glRenderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true }); glRenderer.setSize(256, 256);
      const checker = document.createElement('canvas'); checker.width = checker.height = 64;
      const cc = checker.getContext('2d');
      for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { cc.fillStyle = (x + y) % 2 ? '#8b9aa3' : '#526a7b'; cc.fillRect(x * 8, y * 8, 8, 8); }
      const checkerTexture = new THREE.CanvasTexture(checker); checkerTexture.magFilter = THREE.NearestFilter; checkerTexture.minFilter = THREE.NearestFilter;
      const glScene = new THREE.Scene(), oldMaterial = new THREE.MeshBasicMaterial({ map: checkerTexture });
      const floorMesh = new THREE.Mesh(new THREE.PlaneGeometry(MAP.halfX * 2, MAP.halfZ * 2), oldMaterial); floorMesh.rotation.x = -Math.PI / 2; glScene.add(floorMesh);
      cityGroundMaterial187(oldMaterial);
      const camera = new THREE.OrthographicCamera(-MAP.halfX, MAP.halfX, MAP.halfZ, -MAP.halfZ, .1, 600); camera.position.set(0, 400, 0); camera.up.set(0, 0, -1); camera.lookAt(0, 0, 0);
      const gl = glRenderer.getContext(), glBefore = new Uint8Array(256 * 256 * 4), glAfter = new Uint8Array(glBefore.length);
      citySetSurfaceEnabled187(false); glRenderer.render(glScene, camera); gl.readPixels(0, 0, 256, 256, gl.RGBA, gl.UNSIGNED_BYTE, glBefore);
      citySetSurfaceEnabled187(true); glRenderer.render(glScene, camera); gl.readPixels(0, 0, 256, 256, gl.RGBA, gl.UNSIGNED_BYTE, glAfter);
      let glShoulders = 0, changedShoulders = 0, changedNative = 0;
      for (let py = 0; py < 256; py++) for (let px = 0; px < 256; px++) {
        const p = { x: (px + .5) / 256 * MAP.halfX * 2 - MAP.halfX, z: (py + .5) / 256 * MAP.halfZ * 2 - MAP.halfZ };
        const i = ((255 - py) * 256 + px) * 4, delta = Math.max(...[0, 1, 2].map(c => Math.abs(glBefore[i + c] - glAfter[i + c])));
        if (delta > 1) changedNative++;
        if (!roadSurfaces.some(s => Arena160.inside(p, s.points)) || baseSurfaces.some(s => Arena160.inside(p, s.points) || cityEdgeDistance187(p, s.points) < 3)) continue;
        if (cityNearestLane187(p).distance < 9 || towersForRing.some(t => Math.abs(Math.hypot(p.x - t.x, p.z - t.z) - 4.5) < 2)) continue;
        glShoulders++; if (delta > 1) changedShoulders++;
      }
      check(glShoulders > 1000 && changedShoulders === 0 && changedNative > 2000,
        'Actual WebGL old roadside texture changed: ' + JSON.stringify({ glShoulders, changedShoulders, changedNative }));
      floorMesh.geometry.dispose(); oldMaterial.dispose(); checkerTexture.dispose(); glRenderer.dispose(); glRenderer.forceContextLoss();
      for (const p of all.placements) {
        const model = CITY187.models.get(p.modelId), wall = MAP.walls23.find(w => w.id === p.wallId);
        check(cityPlacementFits187(model, p.transform, wall, []) !== null, 'Placement escaped original collision polygon');
        check(p.minimumClearance >= .15 - 1e-5, 'Footprint clearance below 0.15');
        const mesh = root.children.find(m => m.name === 'City187 / native ' + p.group + ' court and lane architecture');
        check(mesh && !mesh.castShadow && mesh.userData.arkOwned, 'Geometry ownership or shadow budget changed');
        const uv = mesh.geometry.attributes.uv.array, indices = mesh.geometry.index.array;
        for (let i = 0; i < model.uv.length; i++) check(Math.abs(uv[p.vertexStart * 2 + i] - model.uv[i]) < 1e-6, 'Original model UV changed');
        for (let i = 0; i < model.indices.length; i++) check(indices[p.indexStart + i] - p.vertexStart === model.indices[i], 'Original model topology changed');
      }
      const ground = root.getObjectByName('Arena / road foundations').material;
      const shader = { uniforms: {}, vertexShader: THREE.ShaderLib.standard.vertexShader, fragmentShader: THREE.ShaderLib.standard.fragmentShader };
      ground.onBeforeCompile(shader); const enabled = shader.uniforms.cityEnabled187;
      check(enabled.value === 1 && enabled === CITY_SURFACES187.enabledUniform, 'Shared enabled uniform not bound');
      const shaderKinds = [[THREE.MeshBasicMaterial, 'basic'], [THREE.MeshLambertMaterial, 'lambert'], [THREE.MeshPhongMaterial, 'phong'], [THREE.MeshStandardMaterial, 'standard']];
      for (const [Material, kind] of shaderKinds) {
        const material = new Material(); material.name = 'Actual Three r150 ' + kind + ' fixture';
        // Production turf consumes map_fragment. Keep that transformation in the
        // fixture so an implementation that merely falls back to map would fail.
        material.onBeforeCompile = original => {
          original.fragmentShader = original.fragmentShader.replace('#include <map_fragment>', 'diffuseColor.rgb=vec3(.123); // ORIGINAL_SOURCE_ALBEDO187');
        };
        cityGroundMaterial187(material);
        const compiled = { uniforms: {}, vertexShader: THREE.ShaderLib[kind].vertexShader, fragmentShader: THREE.ShaderLib[kind].fragmentShader };
        if (kind === 'basic') check(!compiled.fragmentShader.includes('roughnessmap_fragment'), 'Basic fixture unexpectedly contains PBR roughness');
        material.onBeforeCompile(compiled);
        check(compiled.fragmentShader.indexOf('vec4 cityArt187=') > compiled.fragmentShader.indexOf('ORIGINAL_SOURCE_ALBEDO187'), 'Native paint is overwritten by original albedo for ' + kind);
        check(compiled.uniforms.cityEnabled187 === CITY_SURFACES187.enabledUniform, 'Cached mode gate not shared by ' + kind);
        check(compiled.vertexShader.includes('cityWorld187=(modelMatrix'), 'World coordinates missing for ' + kind);
      }
      const unsupported = new THREE.MeshBasicMaterial(); unsupported.name = 'Unexpected source shader fixture'; cityGroundMaterial187(unsupported);
      let meaningfulError = false;
      try { unsupported.onBeforeCompile({ uniforms: {}, vertexShader: '', fragmentShader: '' }); }
      catch (error) { meaningfulError = error.message.includes(unsupported.name) && error.message.includes('MeshBasicMaterial'); }
      check(meaningfulError, 'Unsupported source material was silently skipped or not identified');
      citySetSurfaceEnabled187(false); check(enabled.value === 0, 'Existing cached shader did not turn off');
      CITY187.mode = 'off'; check(citySurfaces187(makeSurfaceTestRoot187()) === null, 'Off mode created new geometry');
      CITY187.mode = 'sample'; const sample = citySurfaces187(makeSurfaceTestRoot187());
      check(sample.placements.length > 0 && sample.placements.length < all.placements.length, 'Sample mode did not restrict coverage');
      check(!sample.placements.some(p => p.role.startsWith('highground-native')), 'Sample reintroduced native square columns');
      const atlas = CITY_SURFACES187.texture;
      CITY187.mode = 'all'; const rebuilt = citySurfaces187(makeSurfaceTestRoot187());
      check(CITY_SURFACES187.texture === atlas && CITY187.textures.get('pavingAtlas') === atlas, 'Shared atlas allocated per rebuild');
      check(rebuilt.placements.length === all.placements.length, 'Placement selection changed between identical rebuilds');
      check(JSON.stringify(MAP) === baseMap, 'Decorative function mutated map data');
      check(SANCTUARY183.canvas.toDataURL() === baseAtlas, 'Original highground atlas was modified');
      for (const [key, bytes] of originalImages) check(CITY187.materials.get(key).map.image.toDataURL() === bytes, 'Original native source texture was modified');
      const square = { points: [{ x: -2, z: -2 }, { x: 2, z: -2 }, { x: 2, z: 2 }, { x: -2, z: 2 }] };
      const model = CITY187.models.get('S_playground_Low_356'), safe = { x: 0, z: 0, y: 0, yaw: 0, sx: 1, sy: 1, sz: 1 };
      check(cityPlacementFits187(model, safe, square, []) !== null, 'Safe placement rejected');
      check(cityPlacementFits187(model, { ...safe, x: 1.7 }, square, []) === null, 'Outside footprint accepted');
      check(cityPlacementFits187(model, safe, square, [[{ x: -.1, z: -.1 }, { x: .1, z: -.1 }, { x: .1, z: .1 }, { x: -.1, z: .1 }]]) === null, 'Grass/facility exclusion failed');
      const notch = { points: [{x:-2,z:-2},{x:2,z:-2},{x:2,z:2},{x:.02,z:2},{x:.02,z:-.1},{x:-.02,z:-.1},{x:-.02,z:2},{x:-2,z:2}] };
      check(cityPlacementFits187(model, safe, notch, []) === null, 'Concave wall notch was spanned');
      return { passed: true, all, sample: { drawCalls: sample.drawCalls, placements: sample.placements.length },
        testCases: ['complete projected footprint', 'original native UV and topology', 'three distinct lane sets', 'original round highground columns restored', 'grass and structure exclusion', 'concave notch rejection', 'shared shader disable on old map', 'sample/all/off', 'no extra ground draw call', 'no new shadows', 'map and old atlas unchanged', 'shared atlas rebuild identity', 'actual Three r150 Basic/Lambert/Phong/Standard shader sources with consumed map fragment', 'unsupported material error includes name and type', 'native white-grey palette preserves original luminance and carving contrast', 'CPU sharpening leaves alpha unchanged', 'original native texture canvas untouched', 'restored round-column plinth colours unchanged', 'unreplaced columns and sealed gap pedestal retain original colours', 'old plinth geometry and UV retained', 'real Canvas disjoint miter coverage at 1024 and 2048 for all roads', 'Canvas rejects deliberately missing and duplicate segment cells', 'production atlas invariant to reversed segment draw order outside subpixel seam antialias', 'roadside atlas is transparent outside original 12 WU lane ribbon', 'whole-road flat-fill regression fixture is detected', 'real WebGL original roadside checker texture unchanged with production overlay enabled'],
        partitionCoverage, reorderedPixels, awayFromSeams, shoulder, glShoulders, changedShoulders, changedNative,
        png: CITY_SURFACES187.canvas.toDataURL(), headless: true, foregroundUsed: false, hardwareFPSBenchmark: false };
    });
    result.paving188 = await require('./test-city188-paving.cjs')(page, root);
    assert.deepEqual(errors, []); assert.equal(JSON.stringify(map), before);
    const dir = path.join(root, 'reports/sanctuary'); fs.mkdirSync(dir, { recursive: true });
    if (result.paving188.previewPNG) {
      fs.writeFileSync(path.join(dir, 'city188-paving-material-preview.png'), Buffer.from(result.paving188.previewPNG.split(',')[1], 'base64'));
      delete result.paving188.previewPNG;
    }
    fs.writeFileSync(path.join(dir, 'city187-surfaces-atlas.png'), Buffer.from(result.png.split(',')[1], 'base64')); delete result.png;
    fs.writeFileSync(path.join(dir, 'city187-surfaces-test.json'), JSON.stringify(result, null, 2));
    console.log(JSON.stringify({ passed: result.passed, placements: result.all.placements.length, columns: result.all.suppressedLegacyColumns.length,
      drawCalls: result.all.drawCalls, triangles: result.all.triangles, sample: result.sample, tests: result.testCases.length,
      paving188: result.paving188 }));
  } finally { await browser?.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
