// BOARD188_BEGIN
// The rectangular navigation extent contains a solid perimeter reserve. It is
// not an extra strip of playable floor. End visible terrain at the real plinth.
const CITY_BOARD188 = {
  enabled: { value: 0 }, keep: { value: null }, extent: { value: 1 },
  key: '', texture: null, contour: null, allocations: 0, lastReport: null
};
function cityBoardMode188() { return new URLSearchParams(location.search).get('board188') === 'off' ? 'off' : 'on'; }
function cityBoardActive188() { return cityBoardMode188() !== 'off' && cityActive187(); }
function citySetBoardEnabled188(enabled) {
  CITY_BOARD188.enabled.value = enabled ? 1 : 0;
}
function cityBoardContour188(root) {
  const boundary = root.userData.city187Boundary;
  if (!boundary) throw Error('Board188: actual city boundary must be built before floor edging');
  if (boundary.mode === 'all') {
    const loop = boundary.loops.find(row => row.width === 2.65);
    if (!loop?.points || loop.points.length < 3) throw Error('Board188: closed outer plinth contour missing');
    return { points: loop.points.map(p => ({ x: p.x, z: p.z })), fullSource: true, recomputed: false };
  }
  // A partial architectural review must not turn its open wall arc into an
  // enormous diagonal floor cut. Derive the complete identical support ring.
  const plan = cityBoundaryPlan187(MAP.walls23, MAP.halfX, MAP.halfZ, 'all');
  return { points: plan.loops.get(2.65).map(p => ({ x: p.x, z: p.z })), fullSource: true, recomputed: true };
}
function cityBoardFloorGeometry188(mesh, points, half) {
  mesh.updateMatrixWorld(true);
  const old = mesh.geometry;
  if (old.userData.heroShared179) throw Error('Board188: main floor unexpectedly uses shared geometry');
  const worldY = new THREE.Vector3().setFromMatrixPosition(mesh.matrixWorld).y;
  const inverse = mesh.matrixWorld.clone().invert(), position = [], uv = [], normals = [], index = [];
  const normal = new THREE.Vector3(old.attributes.normal.getX(0), old.attributes.normal.getY(0), old.attributes.normal.getZ(0));
  for (const point of points) {
    const p = new THREE.Vector3(point.x, worldY, point.z).applyMatrix4(inverse);
    position.push(p.x, p.y, p.z); uv.push((point.x + half) / (2 * half), (half - point.z) / (2 * half)); normals.push(normal.x, normal.y, normal.z);
  }
  for (const ids of THREE.ShapeUtils.triangulateShape(points.map(p => new THREE.Vector2(p.x, p.z)), [])) {
    const [a, b, c] = ids.map(i => points[i]), signed = (b.x - a.x) * (c.z - a.z) - (b.z - a.z) * (c.x - a.x);
    index.push(...(signed > 0 ? [ids[0], ids[2], ids[1]] : ids));
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geometry.setIndex(index);
  geometry.computeBoundingBox(); geometry.computeBoundingSphere();
  geometry.name = 'Board188 / actual floor clipped to original boundary support';
  geometry.userData.board188Floor = { source: 'city187Boundary.loops.width2.65', private: true, noNavigation: true };
  mesh.geometry = geometry; old.dispose();
  return { triangles: index.length / 3, vertices: points.length, originalDisposed: true, worldY };
}
function cityBoardMask188(points) {
  const key = JSON.stringify([MAP.id, MAP.halfX, MAP.halfZ, !!MOBILE_BOOT177, points]);
  if (CITY_BOARD188.key === key && CITY_BOARD188.texture) return CITY_BOARD188.texture;
  const size = MOBILE_BOOT177 ? 512 : 1024,
    extent = Math.ceil(Math.max(MAP.halfX, MAP.halfZ, ...points.flatMap(p => [Math.abs(p.x), Math.abs(p.z)])) + 2),
    canvas = document.createElement('canvas'); canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d'); ctx.fillStyle = '#000'; ctx.fillRect(0, 0, size, size);
  ctx.save(); ctx.translate(size / 2, size / 2); ctx.scale(size / (extent * 2), size / (extent * 2));
  ctx.beginPath(); points.forEach((p, i) => i ? ctx.lineTo(p.x, p.z) : ctx.moveTo(p.x, p.z)); ctx.closePath(); ctx.fillStyle = '#fff'; ctx.fill(); ctx.restore();
  const texture = new THREE.CanvasTexture(canvas); texture.name = 'Board188 / closed outer plinth keep mask';
  texture.encoding = THREE.LinearEncoding; texture.flipY = true; texture.wrapS = texture.wrapT = THREE.ClampToEdgeWrapping;
  texture.minFilter = texture.magFilter = THREE.LinearFilter; texture.generateMipmaps = false; texture.anisotropy = 1;
  texture.userData.heroShared179 = true; texture.userData.artShared180 = true; texture.userData.cityShared187 = true;
  texture.userData.board188 = { source: 'actual complete city187Boundary outer support', widthKey: 2.65, extent, size,
    channels: 'linear grayscale white=keep black=discard', worldUV: 'u=(x+extent)/(2*extent),v=1-(z+extent)/(2*extent)' };
  const previous = CITY_BOARD188.texture;
  CITY_BOARD188.texture = texture; CITY_BOARD188.keep.value = texture; CITY_BOARD188.extent.value = extent;
  CITY_BOARD188.key = key; CITY_BOARD188.contour = points.map(p => ({ ...p })); CITY_BOARD188.allocations++;
  CITY187.textures.set('boardKeep188', texture);
  // A changed custom-map contour replaces the single cache entry only after
  // old map teardown. Rebuilding the same map retains texture identity.
  if (previous) previous.dispose();
  return texture;
}
function cityBoardMaterial188(material) {
  if (material.userData.board188Clip) return;
  const compile = material.onBeforeCompile, key = material.customProgramCacheKey();
  material.userData.board188Clip = { compiled: false, renderOnly: true, sharedKeepMask: true, sourceUVUnchanged: true };
  material.onBeforeCompile = function (shader) {
    compile.call(this, shader);
    shader.uniforms.boardKeep188 = CITY_BOARD188.keep;
    shader.uniforms.boardExtent188 = CITY_BOARD188.extent;
    shader.uniforms.boardEnabled188 = CITY_BOARD188.enabled;
    const vertex = '#include <begin_vertex>', fragment = '#include <clipping_planes_fragment>';
    if (!shader.vertexShader.includes(vertex) || !shader.fragmentShader.includes(fragment)) throw Error('Board188: floor material shader contract changed: ' + material.name);
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 boardWorld188;')
      .replace(vertex, vertex + '\nboardWorld188=(modelMatrix*vec4(transformed,1.0)).xz;');
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 boardWorld188;uniform sampler2D boardKeep188;uniform float boardExtent188;uniform float boardEnabled188;')
      .replace(fragment, fragment + `
if(boardEnabled188>.5){
  vec2 boardUV188=vec2((boardWorld188.x+boardExtent188)/(boardExtent188*2.0),1.0-(boardWorld188.y+boardExtent188)/(boardExtent188*2.0));
  if(texture2D(boardKeep188,boardUV188).r<.5)discard;
}
`);
    material.userData.board188Clip.compiled = true;
  };
  material.customProgramCacheKey = () => key + '/board188-real-support-mask-v1'; material.needsUpdate = true;
}
function cityBoardFog188() {
  const fog = typeof FOG !== 'undefined' ? FOG.mesh : null;
  const report = { available: !!fog?.isMesh, pendingSystemsInit: !fog?.isMesh, renderOnly: true,
    canvasUnchanged: true, sourcesUnchanged: true, geometryUnchanged: true, visibilityUnchanged: true };
  if (fog?.isMesh) {
    const materials = Array.isArray(fog.material) ? fog.material : [fog.material];
    for (const material of materials) cityBoardMaterial188(material);
    fog.userData.board188Clip = true;
    Object.assign(report, { materialType: materials.map(m => m.type), materialHookInstalled: materials.every(m => !!m.userData.board188Clip),
      planeWidth: fog.geometry.parameters?.width, planeHeight: fog.geometry.parameters?.height, worldY: fog.position.y,
      source: 'existing scene-level FOG mesh; same closed outer support keep mask' });
  }
  if (CITY_BOARD188.lastReport) CITY_BOARD188.lastReport.fog = report;
  return report;
}
// On the first bootstrap the map can precede systemsInit, which allocates the
// independent scene-level fog plane. Hook once after that constructor too;
// fogTick, visibility decisions, texture updates and canvas pixels stay intact.
const cityBoardSystemsBase188 = systemsInit;
systemsInit = function () {
  const result = cityBoardSystemsBase188.apply(this, arguments);
  if (CITY_BOARD188.enabled.value && cityBoardActive188()) cityBoardFog188();
  return result;
};
function cityBoard188(root) {
  if (!cityBoardActive188()) { citySetBoardEnabled188(false); return null; }
  const floor = root.getObjectByName('Arena / hand-painted ground'), fascia = root.getObjectByName('Sanctuary185 / dressed platform fascia');
  if (!floor?.isMesh || !fascia?.isMesh) throw Error('Board188: original rectangular floor/fascia missing');
  const source = cityBoardContour188(root), points = source.points;
  const geometry = cityBoardFloorGeometry188(floor, points, MAP.halfX), texture = cityBoardMask188(points);
  const names = new Set(['Arena / hand-painted ground', 'Arena / road foundations', 'Arena / vector paving',
    'Arena / sparse turf and soil transition', 'Arena / defined river banks', 'Arena / gravel and wet banks',
    'River / painted depth and slow current', 'City188 / original-UV unreal paving', 'City188 / original-UV latelan paving']),
    meshes = [], materials = new Set();
  // Rivers can have the same name in several disconnected channels. Traverse
  // every actual terrain mesh rather than finding only the first named pass.
  root.traverse(mesh => {
    if (!mesh.isMesh || (!names.has(mesh.name) && !/^Arena \/ ambient contact \d+$/.test(mesh.name))) return;
    for (const material of Array.isArray(mesh.material) ? mesh.material : [mesh.material]) { cityBoardMaterial188(material); materials.add(material); }
    mesh.userData.board188Clip = true; meshes.push(mesh.name);
  });
  fascia.visible = false;
  // These obsolete shoulders were grounded on the removed rectangular outer
  // field. They are cosmetic facility groups, never walkable or combat objects.
  const retiredExteriorTerraces = [];
  root.traverse(object => {
    if (object.name !== 'Arena180 / exterior maintenance terrace') return;
    object.visible = false; retiredExteriorTerraces.push(object.name);
  });
  let minimapClipped = false;
  if (buildArena160.floor?.getContext) {
    // The current builder allocates a fresh minimap canvas, but do not rely on
    // that cache policy: never erase pixels from a shared source/profile map.
    const original = buildArena160.floor, canvas = document.createElement('canvas');
    canvas.width = original.width; canvas.height = original.height;
    const ctx = canvas.getContext('2d'), sx = canvas.width / (MAP.halfX * 2), sz = canvas.height / (MAP.halfZ * 2);
    ctx.drawImage(original, 0, 0);
    ctx.save(); ctx.globalCompositeOperation = 'destination-in'; ctx.translate(canvas.width / 2, canvas.height / 2); ctx.scale(sx, sz);
    ctx.beginPath(); points.forEach((p, i) => i ? ctx.lineTo(p.x, p.z) : ctx.moveTo(p.x, p.z)); ctx.closePath(); ctx.fillStyle = '#fff'; ctx.fill(); ctx.restore();
    buildArena160.floor = canvas; minimapClipped = true;
  }
  citySetBoardEnabled188(true);
  const report = { revision: 'board188-real-plinth-floor-edge-v1', source: 'city187Boundary outer closed support, width=2.65',
    mode: cityBoardMode188(), mapId: MAP.id, closedContour: points, recomputedFullContour: source.recomputed,
    exactMainFloorGeometry: geometry, originalSourcePavingBuffersUnchanged: true, clippedMeshes: meshes, patchedMaterials: materials.size,
    hiddenRectangularFascia: fascia.name, edgeSupport: 'existing closed city wall foundation, bottom=-2.42',
    hiddenExteriorTerraces: { count: retiredExteriorTerraces.length, names: retiredExteriorTerraces, cosmeticOnly: true, navigationChanged: false },
    keepMask: { size: texture.image.width, extent: CITY_BOARD188.extent.value, shared: true, allocations: CITY_BOARD188.allocations, mipmaps: false },
    newDrawCalls: 0, newLights: 0, newTextures: 1, collisionChanged: false, noCPUPerFrameWork: true, legacySwitchUniform: 'boardEnabled188=0', minimapClipped,
    minimapSourceUnchanged: true };
  root.userData.board188 = report; CITY_BOARD188.lastReport = report;
  report.fog = cityBoardFog188();
  return report;
}
// BOARD188_END
