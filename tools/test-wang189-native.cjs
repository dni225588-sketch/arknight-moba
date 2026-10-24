'use strict';
// Executes the native adapter with the installed Three r150 and the real native
// particle-system factory. No renderer, foreground browser, or game writes.
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const root = path.resolve(__dirname, '..');
const THREE = require(path.join(root, 'game/assets/72c8a8302444fb39cb8e04be1f556b2fdca798e606a99b4b37c8cfe3e3ee3272.js'));
const html = fs.readFileSync(path.join(root, 'game/moba_single.html'), 'utf8');
const linked = html.match(/src=["'](assets\/runtime-05-[^"']+)["']/)[1];
const runtimeBytes = fs.readFileSync(path.join(root, 'game', linked));
const runtime = runtimeBytes.toString('utf8');
const moduleSource = fs.readFileSync(path.join(root, 'art-source/wang189/native.js'), 'utf8');
function literal(name) {
  const token = 'const ' + name + '=', start = runtime.indexOf(token) + token.length;
  assert(start >= token.length, name + ' is installed');
  let depth = 0, quote = null, escape = false;
  for (let i = start; i < runtime.length; i++) {
    const c = runtime[i];
    if (quote) {
      if (escape) escape = false;
      else if (c === '\\') escape = true;
      else if (c === quote) quote = null;
      continue;
    }
    if (c === '"' || c === "'") { quote = c; continue; }
    if (c === '{') depth++;
    else if (c === '}' && !--depth) return vm.runInNewContext('(' + runtime.slice(start, i + 1) + ')');
  }
  throw Error('Unterminated ' + name);
}
const assets = literal('ASSETS23');
const original = { data: { wang: assets.data.wang }, meshes: assets.meshes, alphaFromRGB: [] };
const sourceLayers = original.data.wang[2].phases.cast;
assert.equal(sourceLayers.length, 35, 'Test reads the real 35-layer R source');
const factoryStart = runtime.indexOf('function nNewSystem10(');
const factoryEnd = runtime.indexOf('function nSpawnParticle10(', factoryStart);
assert(factoryStart >= 0 && factoryEnd > factoryStart, 'Installed native factory located');
const actualFactory = runtime.slice(factoryStart, factoryEnd);
function make() {
  const shared = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1);
  let textureDisposals = 0, systemDisposals = 0, factoryCalls = 0;
  shared.addEventListener('dispose', () => textureDisposals++);
  const native = { systems: [], groups: [], events: [], dropped: 0, maxSystems: 220, maxParticles: 2200 };
  const arena = new THREE.Group();
  const released = new Set();
  const context = vm.createContext({ THREE, ORIGINAL_FX10: original, NATIVE10: native, fxArena: arena,
    gameTime: 21, nAllowed10: () => true,
    context30: (hero, slot, point, owner) => ({ hero, slot, point, ownerRef: owner, origin: { x: owner.x, z: owner.z } }),
    nTexture10: () => shared,
    NATIVE_VS10: 'attribute vec4 tint10;attribute float frame10;varying vec2 vUv10;void main(){vUv10=uv;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.0);}',
    NATIVE_FS10: 'uniform sampler2D map10;varying vec2 vUv10;void main(){vec4 p=texture2D(map10,vUv10);if(p.a<.01){gl_FragColor=p;return;}gl_FragColor=p;}',
    nObserveMaterial173: () => {},
    nGeometry173(key, cap) {
      const data = original.meshes[key];
      const g = data ? new THREE.BufferGeometry() : new THREE.PlaneGeometry(1, 1);
      if (data) {
        g.setAttribute('position', new THREE.Float32BufferAttribute(data.v.flat(), 3));
        g.setAttribute('uv', new THREE.Float32BufferAttribute(data.uv.flat(), 2));
        g.setIndex(data.tri);
      }
      g.setAttribute('tint10', new THREE.InstancedBufferAttribute(new Float32Array(cap * 4), 4));
      g.setAttribute('frame10', new THREE.InstancedBufferAttribute(new Float32Array(cap), 1));
      return g;
    },
    nDispose10(s) {
      assert(!released.has(s), 'Each system must be released exactly once');
      released.add(s); systemDisposals++;
      s.mesh.removeFromParent(); s.mesh.dispose?.(); s.geo.dispose(); s.mat.dispose();
      const index = s.g.systems.indexOf(s); if (index >= 0) s.g.systems.splice(index, 1);
    }
  });
  vm.runInContext(actualFactory + '\nconst factory189=nNewSystem10;nNewSystem10=function(...a){factoryCount189();return factory189(...a);};',
    vm.createContext(Object.assign(context, { factoryCount189: () => factoryCalls++ })));
  vm.runInContext(moduleSource + '\nthis.api={play:wangNative189,tick:wangNativeTick189,stop:wangNativeStop189,clear:wangNativeClear189,state:WANG_NATIVE189,shader:wangNativeShader189};', context);
  const board = { id: 'b1', owner: 'w1', x: 7, z: -11, half: 13, start: 21, end: 29 };
  const player = { id: 'w1', hero: 'wang', team: 'A', x: 0, z: 0 };
  const snap = { time: 21, boards167: [board] };
  return { context, api: context.api, native, shared, arena, board, player, snap,
    counts: () => ({ textureDisposals, systemDisposals, factoryCalls }) };
}
const checks = [];
function test(name, fn) { fn(); checks.push({ name, passed: true }); }
function play(f) { return f.api.play(f.player, f.board, { id: 6 }, f.snap); }
function close(a, b) { assert(Math.abs(a - b) < 1e-8, a + ' != ' + b); }
function vec(v) { return Array.from(v.toArray()); }

test('All 35 spatial layers survive and source data/UV/curves remain unchanged', () => {
  const f = make(), before = JSON.stringify(original), g = play(f);
  assert(g); assert.equal(g.systems.length, 35);
  assert.deepEqual(Array.from(g.systems, s => s.r.name), Array.from(sourceLayers, r => r.name));
  assert(g.systems.some(s => s.r.pos[0] === 0 && s.r.pos[1] === -2));
  assert(g.systems.some(s => s.r.pos[0] === 4 && s.r.pos[1] === 2));
  for (let i = 0; i < 35; i++) {
    const r = sourceLayers[i], adapted = g.systems[i].r;
    for (const key of ['uvrect', 'texenv', 'mflt', 'mcol', 'sizeCurve', 'color', 'life', 'bursts', 'delay']) assert.equal(adapted[key], r[key]);
    assert.equal(adapted.transformChain.length, r.transformChain.length + 1);
  }
  assert.equal(JSON.stringify(original), before);
  f.api.clear(); assert.equal(f.counts().textureDisposals, 0);
});

test('Original centre and four corners map exactly to the authoritative 26 square', () => {
  const f = make(), g = play(f); g.root.updateMatrixWorld(true);
  const map = (x, y, z = 0) => new THREE.Vector3(x - 2, y, z).applyMatrix4(g.root.matrixWorld);
  const center = map(2, 0); close(center.x, 7); close(center.z, -11); close(center.y, .24);
  for (const [x, y] of [[0, -2], [4, -2], [4, 2], [0, 2]]) {
    const p = map(x, y); close(Math.abs(p.x - f.board.x), 13); close(Math.abs(p.z - f.board.z), 13); close(p.y, .24);
  }
  const ring = g.systems.find(s => s.r.name === 'huan_hei');
  const centerWorld = new THREE.Vector3().applyMatrix4(ring.transform).applyMatrix4(g.root.matrixWorld);
  close(centerWorld.x, f.board.x); close(centerWorld.z, f.board.z);
  assert.equal(g.root.scale.z, .15);
  f.api.clear();
});

test('Geometry, original shader UV math, and shared texture handles stay native', () => {
  const f = make(), g = play(f);
  for (const s of g.systems) {
    assert(s.mat.vertexShader.includes('vUv10=uv'));
    assert(s.mat.fragmentShader.includes('vec4 p=texture2D(map10,vUv10)'));
    assert(s.mat.fragmentShader.includes('wangFragmentMain189();'));
    assert(s.mat.vertexShader.includes('modelMatrix*instanceMatrix'));
    assert.equal(s.mat.uniforms.map10.value, f.shared);
    if (s.r.mesh) assert.equal(s.geo.attributes.position.count, original.meshes[s.r.mesh].v.length);
    assert.deepEqual(vec(s.mat.uniforms.wangCenter189.value), [7, -11]);
    assert.equal(s.mat.uniforms.wangHalf189.value, 13);
    assert.equal(s.mat.uniforms.wangHalo189.value, .35);
  }
  f.api.clear();
});

test('Original fragment branches that return early still receive the board clip', () => {
  const f = make(), g = play(f), fs = g.systems[0].mat.fragmentShader;
  assert(fs.includes('void wangFragmentMain189(){'));
  assert(fs.includes('gl_FragColor=p;return;'));
  assert(fs.indexOf('void main(){wangFragmentMain189();') > fs.indexOf('return;'));
  assert(fs.includes('gl_FragColor*=coverage189;'));
  f.api.clear();
});

test('Local layer transforms are centred without corrupting nested rotations', () => {
  const f = make(), g = play(f);
  for (const s of g.systems) {
    const expected = new THREE.Matrix4().makeTranslation(-2, 0, 0);
    const source = sourceLayers[g.systems.indexOf(s)];
    for (const t of source.transformChain) expected.multiply(new THREE.Matrix4().compose(new THREE.Vector3(...t.p), new THREE.Quaternion(...t.r), new THREE.Vector3(...t.s)));
    s.transform.elements.forEach((n, i) => close(n, expected.elements[i]));
  }
  f.api.clear();
});

test('Orientation remains on the floor after generic billboard tick and camera rotation', () => {
  const f = make(), g = play(f), originalQuaternion = g.root.quaternion.clone();
  for (const angle of [0, .9, 2.1, -1.3]) {
    g.root.quaternion.setFromEuler(new THREE.Euler(.7, angle, .3));
    f.api.tick(f.snap); close(g.root.quaternion.angleTo(originalQuaternion), 0);
  }
  assert.equal(f.counts().factoryCalls, 35, 'Ticks must not create new effects');
  f.api.clear();
});

test('Native allocation stays bounded and does not change global combat budgets', () => {
  const f = make(), g = play(f);
  assert.equal(f.native.maxSystems, 220); assert.equal(f.native.maxParticles, 2200);
  assert(g.systems.every(s => !s.loop && s.cap <= 12));
  assert(g.systems.reduce((n, s) => n + s.cap, 0) <= 60);
  assert.equal(f.api.state.trace.at(-1).layers, 35);
  f.api.clear();
});

test('Saturated system budget rejects the entire opening without taking other effects', () => {
  const f = make(); f.native.systems.push(...Array.from({ length: 186 }, () => ({ cap: 1 })));
  assert.equal(play(f), null); assert.equal(f.counts().factoryCalls, 0);
  assert.equal(f.native.systems.length, 186); assert.equal(f.native.groups.length, 0);
  assert.equal(f.api.state.trace.at(-1).action, 'budget');
});

test('Saturated particle budget rejects atomically without widening the global cap', () => {
  const f = make(); f.native.systems.push({ cap: 2190 });
  assert.equal(play(f), null); assert.equal(f.counts().factoryCalls, 0);
  assert.equal(f.native.systems[0].cap, 2190); assert.equal(f.native.maxParticles, 2200);
});

test('One board event creates one opening even if the snapshot/event is repeated', () => {
  const f = make(), g = play(f); assert.equal(play(f), g);
  assert.equal(f.native.groups.length, 1); assert.equal(f.counts().factoryCalls, 35);
  f.api.clear();
});

test('Board removal releases only its own native group and never shared textures', () => {
  const f = make(), foreign = { root: new THREE.Group(), systems: [] };
  f.native.groups.push(foreign); const g = play(f);
  f.api.tick({ time: 22, boards167: [] });
  assert.equal(f.native.groups.length, 1); assert.equal(f.native.groups[0], foreign);
  assert.equal(f.native.systems.length, 0); assert.equal(g.root.parent, null);
  assert.equal(f.counts().systemDisposals, 35); assert.equal(f.counts().textureDisposals, 0);
  f.api.stop(g); f.api.clear(); assert.equal(f.counts().systemDisposals, 35);
});

test('Authoritative expiry clears even when a stale board still appears in the list', () => {
  const f = make(), g = play(f); f.api.tick({ time: 29, boards167: [f.board] });
  assert.equal(g.wangNative189.stopped, true); assert.equal(f.native.systems.length, 0);
  assert.equal(f.api.state.groups.size, 0);
});

test('A layer failure rolls back the partially allocated opening safely', () => {
  const f = make(); vm.runInContext('const priorNative189=nNewSystem10;let failingNative189=0;nNewSystem10=function(...a){if(++failingNative189===5)return null;return priorNative189(...a);};', f.context);
  assert.equal(play(f), null); assert.equal(f.native.systems.length, 0);
  assert.equal(f.native.groups.length, 0); assert.equal(f.arena.children.length, 0);
  assert.equal(f.counts().systemDisposals, 4); assert.equal(f.counts().textureDisposals, 0);
});

test('Ended boards and hidden contexts allocate no systems', () => {
  const f = make(); f.snap.time = 29; assert.equal(play(f), null);
  f.snap.time = 21; f.context.nAllowed10 = () => false; assert.equal(play(f), null);
  assert.equal(f.counts().factoryCalls, 0);
});

test('Repeated board changes release every private allocation exactly once', () => {
  const f = make();
  for (let i = 0; i < 12; i++) {
    f.board = { ...f.board, id: 'b' + i }; f.snap.boards167 = [f.board];
    play(f); f.api.clear();
    assert.equal(f.native.groups.length, 0); assert.equal(f.native.systems.length, 0); assert.equal(f.arena.children.length, 0);
  }
  assert.equal(f.counts().systemDisposals, 420); assert.equal(f.counts().textureDisposals, 0);
});

console.log(JSON.stringify({ passed: checks.every(c => c.passed), runtime: linked,
  runtimeSHA256: crypto.createHash('sha256').update(runtimeBytes).digest('hex'),
  nativeModuleSHA256: crypto.createHash('sha256').update(moduleSource).digest('hex'),
  sourceLayers: sourceLayers.length, tests: checks.length, checks }, null, 2));
