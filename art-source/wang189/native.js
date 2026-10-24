// Ground projection for Wang's original R opening effect. The source layout is
// X=0..4, Y=-2..2, centred at (2,0). Never route this through the generic hit
// selector: its texture deduplication removes entire corners of this layout.
const WANG_NATIVE189 = { groups: new Map(), trace: [], maxLayers: 35, maxPerLayer: 12 };

function wangNativeTrace189(row) {
  WANG_NATIVE189.trace.push(row);
  if (WANG_NATIVE189.trace.length > 32) WANG_NATIVE189.trace.shift();
}

function wangNativeCap189(r) {
  const emitted = Math.ceil(Math.max(0, r.rate || 0) * Math.max(.1, r.life?.max || 1)) +
    (r.bursts || []).reduce((n, b) => n + Math.max(0, b.n || 0), 0);
  return Math.max(1, Math.min(WANG_NATIVE189.maxPerLayer, r.maxP || 36, emitted || 2));
}

function wangNativePose189(g) {
  const state = g.wangNative189;
  g.root.position.set(state.x, state.y, state.z);
  g.root.quaternion.setFromAxisAngle(new THREE.Vector3(1, 0, 0), -Math.PI / 2);
  // X/Y define the board footprint; compress original Z depth to a shallow
  // relief rather than turning the original ring meshes into tall walls.
  g.root.scale.set(state.half / 2, state.half / 2, .15);
}

function wangNativeShader189(mat, b) {
  // Wrap main, including branches that return early, without replacing any
  // original UV, tint, dissolve, blend, or particle curve calculations.
  const main = /void\s+main\s*\(\s*(?:void\s*)?\)\s*\{/;
  if (!main.test(mat.vertexShader) || !main.test(mat.fragmentShader)) return false;
  mat.vertexShader = 'varying vec2 wangWorld189;\n' +
    mat.vertexShader.replace(main, 'void wangVertexMain189(){') +
    '\nvoid main(){wangVertexMain189();wangWorld189=(modelMatrix*instanceMatrix*vec4(position,1.)).xz;}';
  mat.fragmentShader = 'varying vec2 wangWorld189;uniform vec2 wangCenter189;uniform float wangHalf189;uniform float wangHalo189;\n' +
    mat.fragmentShader.replace(main, 'void wangFragmentMain189(){') +
    '\nvoid main(){wangFragmentMain189();vec2 d=abs(wangWorld189-wangCenter189);float distance189=max(d.x,d.y);' +
    'float coverage189=1.-smoothstep(wangHalf189,wangHalf189+wangHalo189,distance189);' +
    'gl_FragColor*=coverage189;if(gl_FragColor.a<.001)discard;}';
  mat.uniforms.wangCenter189 = { value: new THREE.Vector2(b.x, b.z) };
  mat.uniforms.wangHalf189 = { value: b.half };
  mat.uniforms.wangHalo189 = { value: .35 };
  mat.needsUpdate = true;
  return true;
}

function wangNativeStop189(g, reason = 'stop') {
  if (!g?.wangNative189 || g.wangNative189.stopped) return;
  const state = g.wangNative189;
  state.stopped = true;
  g.stop = true;
  for (const s of [...g.systems]) {
    const index = NATIVE10.systems.indexOf(s);
    if (index >= 0) NATIVE10.systems.splice(index, 1);
    // The native release path owns instance buffers/materials/geometry. It
    // deliberately does not dispose shared original textures.
    nDispose10(s);
  }
  const index = NATIVE10.groups.indexOf(g);
  if (index >= 0) NATIVE10.groups.splice(index, 1);
  g.root.removeFromParent();
  if (WANG_NATIVE189.groups.get(state.boardId) === g) WANG_NATIVE189.groups.delete(state.boardId);
  wangNativeTrace189({ action: 'stop', boardId: state.boardId, reason });
}

function wangNative189(p, b, event, snap) {
  if (!p || !b || !b.id || ![b.x, b.z, b.half, b.end].every(Number.isFinite) || !(b.half > 0)) return null;
  if (snap && Number.isFinite(snap.time) && b.end <= snap.time) return null;
  const previous = WANG_NATIVE189.groups.get(b.id);
  if (previous) return previous;
  const source = ORIGINAL_FX10.data.wang?.[2]?.phases?.cast;
  if (!source?.length || source.length > WANG_NATIVE189.maxLayers) return null;
  const c = context30('wang', 2, { x: b.x, z: b.z }, p);
  if (!c) return null;
  c.visible167 = true;
  c.wangBoard189 = b.id;
  if (!nAllowed10(c)) return null;
  const required = source.reduce((n, r) => n + wangNativeCap189(r), 0);
  const reserved = NATIVE10.systems.reduce((n, s) => n + s.cap, 0);
  const particleLimit = Math.min(2200, NATIVE10.maxParticles || 2200);
  // Reserve the whole bounded effect before allocating. In a saturated scene
  // the persistent board remains visible; do not build half a native opening
  // or raise the global limits for every other combat effect.
  if (NATIVE10.systems.length + source.length > NATIVE10.maxSystems || reserved + required > particleLimit) {
    wangNativeTrace189({ action: 'budget', boardId: b.id, layers: source.length, particles: required });
    return null;
  }
  const root = new THREE.Group();
  root.name = 'Wang189 / grounded native R opening';
  root.userData.wangBoard189 = b.id;
  const g = { root, c, phase: 'cast', anchor: null, systems: [], scale: b.half / 2,
    point: { x: b.x, z: b.z }, stop: false,
    wangNative189: { boardId: b.id, owner: b.owner, x: b.x, y: .24, z: b.z, half: b.half,
      end: b.end, stopped: false, eventId: event?.id ?? null, names: source.map(r => r.name) } };
  g.wangNative189.stop = reason => wangNativeStop189(g, reason);
  wangNativePose189(g);
  fxArena.add(root);
  NATIVE10.groups.push(g);
  try {
    for (const r of source) {
      const adapted = { ...r, maxP: wangNativeCap189(r),
        transformChain: [{ p: [-2, 0, 0], r: [0, 0, 0, 1], s: [1, 1, 1] }, ...(r.transformChain || [])] };
      const system = nNewSystem10(adapted, g, c, false);
      if (!system || !wangNativeShader189(system.mat, b)) throw Error('Wang R native layer allocation failed: ' + r.name);
      system.mesh.renderOrder = 24;
    }
  } catch (error) {
    wangNativeStop189(g, 'allocation-failed');
    wangNativeTrace189({ action: 'error', boardId: b.id, message: String(error.message || error) });
    return null;
  }
  WANG_NATIVE189.groups.set(b.id, g);
  NATIVE10.events.push({ hero: 'wang', slot: 2, phase: 'cast', board189: b.id,
    layers: g.systems.length, time: typeof gameTime === 'number' ? gameTime : snap?.time || 0,
    textures: [...new Set(source.map(r => r.tex))] });
  if (NATIVE10.events.length > 500) NATIVE10.events.shift();
  wangNativeTrace189({ action: 'born', boardId: b.id, layers: g.systems.length,
    names: g.wangNative189.names.slice(), center: [b.x, .24, b.z], half: b.half,
    originalCenter: [2, 0, 0], particles: required });
  return g;
}

// Call after the original nTick10: its generic billboards copy the camera
// quaternion on every frame, while this particular effect belongs to the floor.
function wangNativeTick189(snap) {
  const boards = Array.isArray(snap?.boards167) ? new Set(snap.boards167.map(b => b.id)) : null;
  for (const g of [...WANG_NATIVE189.groups.values()]) {
    const state = g.wangNative189;
    if (state.stopped || !g.systems.length || !NATIVE10.groups.includes(g)) wangNativeStop189(g, 'finished');
    else if (Number.isFinite(snap?.time) && snap.time >= state.end || boards && !boards.has(state.boardId)) wangNativeStop189(g, 'board-ended');
    else wangNativePose189(g);
  }
}

function wangNativeClear189() {
  for (const g of [...WANG_NATIVE189.groups.values()]) wangNativeStop189(g, 'clear');
}

function wangNativeState189() {
  return { groups: [...WANG_NATIVE189.groups.values()].map(g => ({
    boardId: g.wangNative189.boardId, owner: g.wangNative189.owner,
    center: g.root.position.toArray(), scale: g.root.scale.toArray(), quaternion: g.root.quaternion.toArray(),
    half: g.wangNative189.half, end: g.wangNative189.end, stopped: g.wangNative189.stopped,
    sourceLayers: g.wangNative189.names.length, liveLayers: g.systems.length,
    names: g.wangNative189.names.slice()
  })), trace: WANG_NATIVE189.trace.slice() };
}
