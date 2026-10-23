// CITY187_SURFACES_BEGIN
// Native stage paving is baked once into the existing opaque ground passes.
// Every raised module remains inside an existing navigation obstacle.
const CITY_SURFACES187 = { texture: null, canvas: null, key: '', stamps: new Map(), lastReport: null,
  enabledUniform: { value: 0 }, halfUniform: { value: 147.2 }, roadPartitions: new Map() };

function citySetSurfaceEnabled187(enabled) {
  CITY_SURFACES187.enabledUniform.value = enabled ? 1 : 0;
  if (enabled && typeof MAP !== 'undefined') CITY_SURFACES187.halfUniform.value = MAP.halfX;
}

function cityNeutralStonePixel187(r, g, b) {
  // Luminance retains the original grooves, grain and carving. Only the warm
  // sandstone chroma is reduced; this is not an opaque white paint-over.
  const l = .2126 * r + .7152 * g + .0722 * b;
  const channel = n => Math.max(0, Math.min(255, Math.round(n)));
  return [channel(l + (r - l) * .08 - 1), channel(l + (g - l) * .08 + .4), channel(l + (b - l) * .08 + 2.4)];
}

function citySharpenCanvas187(canvas) {
  // One bounded CPU pass compensates for packing all three roads and courts
  // into a 2048 atlas. Alpha and its transparent neighbours stay unchanged;
  // no texture taps, transparent layer or per-frame sharpening are added.
  const ctx = canvas.getContext('2d'), image = ctx.getImageData(0, 0, canvas.width, canvas.height), data = image.data;
  const original = new Uint8ClampedArray(data), stride = canvas.width * 4, luma = i => .2126 * original[i] + .7152 * original[i + 1] + .0722 * original[i + 2];
  for (let y = 1; y < canvas.height - 1; y++) for (let x = 1; x < canvas.width - 1; x++) {
    const i = (y * canvas.width + x) * 4;
    if ([i, i - 4, i + 4, i - stride, i + stride].some(p => original[p + 3] < 250)) continue;
    const detail = luma(i) - (luma(i - 4) + luma(i + 4) + luma(i - stride) + luma(i + stride)) * .25;
    const gain = Math.max(-14, Math.min(14, detail * .58));
    data[i] = original[i] + gain; data[i + 1] = original[i + 1] + gain; data[i + 2] = original[i + 2] + gain;
  }
  ctx.putImageData(image, 0, 0);
}

function cityEdgeDistance187(p, points) {
  let best = Infinity;
  for (let i = 0; i < points.length; i++) {
    const a = points[i], b = points[(i + 1) % points.length], dx = b.x - a.x, dz = b.z - a.z;
    const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.z - a.z) * dz) / (dx * dx + dz * dz || 1)));
    best = Math.min(best, Math.hypot(p.x - a.x - t * dx, p.z - a.z - t * dz));
  }
  return best;
}

function cityNearestLane187(p, map = MAP) {
  let best = null;
  for (const lane of map.lanes || []) for (let i = 1; i < lane.points.length; i++) {
    const a = lane.points[i - 1], b = lane.points[i], dx = b.x - a.x, dz = b.z - a.z, length = Math.hypot(dx, dz);
    const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.z - a.z) * dz) / (length * length || 1)));
    const x = a.x + dx * t, z = a.z + dz * t, distance = Math.hypot(p.x - x, p.z - z);
    if (!best || distance < best.distance) best = { lane: lane.id, x, z, distance, yaw: Math.atan2(dz, dx) };
  }
  return best;
}

function cityProjection187(model, t) {
  const co = Math.cos(t.yaw), si = Math.sin(t.yaw), b = model.bounds;
  const point = (x, z) => ({ x: t.x + co * x * t.sx - si * z * t.sz, z: t.z + si * x * t.sx + co * z * t.sz });
  return [point(b.min[0], b.min[2]), point(b.max[0], b.min[2]), point(b.max[0], b.max[2]), point(b.min[0], b.max[2])];
}

function cityPolygonsOverlap187(a, b) {
  if (a.some(p => Arena160.inside(p, b)) || b.some(p => Arena160.inside(p, a))) return true;
  const cross = (p, q, r) => (q.x - p.x) * (r.z - p.z) - (q.z - p.z) * (r.x - p.x);
  for (let i = 0; i < a.length; i++) for (let j = 0; j < b.length; j++) {
    const p = a[i], q = a[(i + 1) % a.length], r = b[j], s = b[(j + 1) % b.length];
    const a0 = cross(p, q, r), a1 = cross(p, q, s), b0 = cross(r, s, p), b1 = cross(r, s, q);
    if (a0 * a1 < -1e-12 && b0 * b1 < -1e-12) return true;
    // Touching a grass/facility protection boundary also rejects a placement.
    if (cityEdgeDistance187(p, b) < 1e-6 || cityEdgeDistance187(r, a) < 1e-6) return true;
  }
  return false;
}

function cityPlacementFits187(model, t, wall, exclusions = [], margin = .15) {
  if (!wall?.points?.length || [t.sx, t.sy, t.sz].some(s => !Number.isFinite(s) || s <= 0)) return null;
  const rectangle = cityProjection187(model, t), polygon = wall.points;
  let clearance = Infinity;
  // Sample complete rectangle edges, rather than only model vertices: an empty
  // concave notch must not be spanned by a visually blocked doorway or railing.
  for (let edge = 0; edge < rectangle.length; edge++) {
    const a = rectangle[edge], b = rectangle[(edge + 1) % rectangle.length];
    const count = Math.max(2, Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / .12));
    for (let i = 0; i <= count; i++) {
      const p = { x: a.x + (b.x - a.x) * i / count, z: a.z + (b.z - a.z) * i / count };
      const d = cityEdgeDistance187(p, polygon);
      if (!Arena160.inside(p, polygon) || d < margin - 1e-6) return null;
      clearance = Math.min(clearance, d);
    }
  }
  // A polygon boundary entering the rectangle catches notches narrower than the
  // sampling interval, including a backwards edge between two contained corners.
  for (const p of polygon) if (Arena160.inside(p, rectangle)) return null;
  if (exclusions.some(e => cityPolygonsOverlap187(rectangle, e.points || e))) return null;
  const co = Math.cos(t.yaw), si = Math.sin(t.yaw);
  for (let i = 0; i < model.positions.length; i += 3) {
    const x = model.positions[i] * t.sx, z = model.positions[i + 2] * t.sz;
    const p = { x: t.x + co * x - si * z, z: t.z + si * x + co * z };
    if (!Arena160.inside(p, polygon) || cityEdgeDistance187(p, polygon) < margin - 1e-5) return null;
  }
  return { rectangle, clearance };
}

function cityNativeStamp187(id) {
  if (CITY_SURFACES187.stamps.has(id)) return CITY_SURFACES187.stamps.get(id);
  const model = CITY187.models.get(id);
  if (!model) throw Error('City187 missing original paving module: ' + id);
  const texture = CITY187.material(model.group).map, source = texture?.image;
  if (!source?.width || !source?.height) throw Error('City187 paving texture is unavailable: ' + id);
  const canvas = document.createElement('canvas'), size = MOBILE_BOOT177 ? 128 : 256;
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d'), pattern = ctx.createPattern(source, 'repeat'), bounds = model.bounds;
  ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
  // Keep original UV values, including repeat/out-of-range coordinates. Project
  // only upward faces; side-wall artwork never becomes the middle of a floor.
  let triangles = 0;
  const order = [];
  for (let i = 0; i < model.indices.length; i += 3) {
    const ids = model.indices.slice(i, i + 3);
    const p = ids.map(n => model.positions.slice(n * 3, n * 3 + 3));
    const projected = (p[1][2] - p[0][2]) * (p[2][0] - p[0][0]) - (p[1][0] - p[0][0]) * (p[2][2] - p[0][2]);
    if (Math.abs(projected) < 1e-9 || ids.reduce((n, v) => n + model.normals[v * 3 + 1], 0) / 3 < .70) continue;
    order.push({ ids, height: p.reduce((n, v) => n + v[1] / 3, 0) });
  }
  order.sort((a, b) => a.height - b.height);
  for (const { ids } of order) {
    const dest = ids.map(i => [(model.positions[i * 3] - bounds.min[0]) / bounds.size[0] * size,
      (model.positions[i * 3 + 2] - bounds.min[2]) / bounds.size[2] * size]);
    const src = ids.map(i => [model.uv[i * 2] * source.width,
      (texture.flipY === false ? model.uv[i * 2 + 1] : 1 - model.uv[i * 2 + 1]) * source.height]);
    const sx1 = src[1][0] - src[0][0], sy1 = src[1][1] - src[0][1], sx2 = src[2][0] - src[0][0], sy2 = src[2][1] - src[0][1];
    const determinant = sx1 * sy2 - sx2 * sy1;
    if (Math.abs(determinant) < 1e-8) continue;
    const dx1 = dest[1][0] - dest[0][0], dy1 = dest[1][1] - dest[0][1], dx2 = dest[2][0] - dest[0][0], dy2 = dest[2][1] - dest[0][1];
    const a = (dx1 * sy2 - dx2 * sy1) / determinant, c = (dx2 * sx1 - dx1 * sx2) / determinant;
    const b = (dy1 * sy2 - dy2 * sy1) / determinant, d = (dy2 * sx1 - dy1 * sx2) / determinant;
    const e = dest[0][0] - a * src[0][0] - c * src[0][1], f = dest[0][1] - b * src[0][0] - d * src[0][1];
    ctx.save(); ctx.beginPath(); dest.forEach((p, i) => i ? ctx.lineTo(...p) : ctx.moveTo(...p)); ctx.closePath(); ctx.clip();
    ctx.transform(a, b, c, d, e, f); ctx.fillStyle = pattern;
    const xs = src.map(p => p[0]), ys = src.map(p => p[1]);
    ctx.fillRect(Math.min(...xs) - 1, Math.min(...ys) - 1, Math.max(...xs) - Math.min(...xs) + 2, Math.max(...ys) - Math.min(...ys) + 2);
    ctx.restore(); triangles++;
  }
  if (!triangles) throw Error('City187 paving module has no upward UV triangles: ' + id);
  const pixels = ctx.getImageData(0, 0, size, size), rgba = pixels.data;
  for (let i = 0; i < rgba.length; i += 4) {
    if (!rgba[i + 3]) continue;
    const rgb = cityNeutralStonePixel187(rgba[i], rgba[i + 1], rgba[i + 2]);
    rgba[i] = rgb[0]; rgba[i + 1] = rgb[1]; rgba[i + 2] = rgb[2];
  }
  ctx.putImageData(pixels, 0, 0);
  const stamp = { canvas, modelId: id, group: model.group, sourceTriangles: triangles, originalUV: true, palette: 'neutral-limestone-preserved-luminance-v1' };
  CITY_SURFACES187.stamps.set(id, stamp); return stamp;
}

function cityClipMiter187(points, origin, axis, keepAfter) {
  const sign = keepAfter ? 1 : -1, distance = p => ((p.x - origin.x) * axis.x + (p.z - origin.z) * axis.z) * sign;
  const result = [];
  for (let i = 0; i < points.length; i++) {
    const a = points[i], b = points[(i + 1) % points.length], da = distance(a), db = distance(b);
    if (da >= 0) result.push({ x: a.x, z: a.z });
    if ((da >= 0) !== (db >= 0)) {
      const t = da / (da - db); result.push({ x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t });
    }
  }
  return result.filter((p, i) => !i || Math.hypot(p.x - result[i - 1].x, p.z - result[i - 1].z) > 1e-8);
}

function cityLaneDomains187(lane, half, laneWidth = 12) {
  const points = lane.points.filter((p, i, ps) => !i || Math.hypot(p.x - ps[i - 1].x, p.z - ps[i - 1].z) > 1e-6);
  const segments = [], joints = [];
  let station = 0;
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1], b = points[i], dx = b.x - a.x, dz = b.z - a.z, length = Math.hypot(dx, dz);
    segments.push({ index: i - 1, a, b, length, station, yaw: Math.atan2(dz, dx), direction: { x: dx / length, z: dz / length } }); station += length;
  }
  for (let i = 1; i < segments.length; i++) {
    const before = segments[i - 1].direction, after = segments[i].direction;
    const bx = before.x + after.x, bz = before.z + after.z, length = Math.hypot(bx, bz);
    // Our authored roads never reverse direction at a joint. The fallback still
    // gives an explicit partition for a user-edited, degenerate hairpin.
    const axis = length > 1e-6 ? { x: bx / length, z: bz / length } : { ...after };
    const dot = Math.max(-1, Math.min(1, before.x * after.x + before.z * after.z));
    joints.push({ point: { x: segments[i].a.x, z: segments[i].a.z }, axis, angle: Math.acos(dot),
      crossHalf: (laneWidth * .5 - .35) / Math.max(.5, Math.abs(axis.x * before.x + axis.z * before.z)) });
  }
  const bound = half + 1;
  let remaining = [{ x: -bound, z: -bound }, { x: bound, z: -bound }, { x: bound, z: bound }, { x: -bound, z: bound }];
  for (let i = 0; i < segments.length; i++) {
    const joint = joints[i];
    // Split the remaining domain, rather than drawing overlapping extended
    // rectangles. The cells are disjoint and their union is the whole board;
    // the authoritative road polygon supplies the final outer clipping edge.
    segments[i].points = joint ? cityClipMiter187(remaining, joint.point, joint.axis, false) : remaining;
    if (joint) remaining = cityClipMiter187(remaining, joint.point, joint.axis, true);
    const segment = segments[i], normal = { x: -segment.direction.z, z: segment.direction.x }, halfWidth = laneWidth * .5;
    const low = { x: segment.a.x - normal.x * halfWidth, z: segment.a.z - normal.z * halfWidth };
    const high = { x: segment.a.x + normal.x * halfWidth, z: segment.a.z + normal.z * halfWidth };
    segment.corridor = cityClipMiter187(cityClipMiter187(segment.points, low, normal, true), high, normal, false);
  }
  return { lane: lane.id, laneWidth, segments, joints };
}

function cityPaintSurfaces187(map) {
  const side = MOBILE_BOOT177 ? 1024 : 2048;
  const pavingMode = typeof cityPavingMode188 === 'function' ? cityPavingMode188() : 'off';
  const key = JSON.stringify([map.id, CITY187.mode, pavingMode, side, map.halfX, map.surfaces28, map.lanes, map.allyBase, map.enemyBase]);
  if (CITY_SURFACES187.key === key) return CITY_SURFACES187.canvas;
  const canvas = CITY_SURFACES187.canvas || document.createElement('canvas'); canvas.width = canvas.height = side;
  const ctx = canvas.getContext('2d'), k = side / (map.halfX * 2), half = map.halfX;
  CITY_SURFACES187.roadPartitions = new Map();
  ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
  ctx.clearRect(0, 0, side, side); ctx.save(); ctx.translate(half * k, half * k); ctx.scale(k, k);
  const path = points => { ctx.beginPath(); points.forEach((p, i) => i ? ctx.lineTo(p.x, p.z) : ctx.moveTo(p.x, p.z)); ctx.closePath(); };
  const stroke = (points, width, colour) => { ctx.beginPath(); points.forEach((p, i) => i ? ctx.lineTo(p.x, p.z) : ctx.moveTo(p.x, p.z)); ctx.lineWidth = width; ctx.strokeStyle = colour; ctx.lineJoin = 'round'; ctx.lineCap = 'butt'; ctx.stroke(); };
  const ring = (x, z, radius, width, colour) => { ctx.beginPath(); ctx.arc(x, z, radius, 0, Math.PI * 2); ctx.lineWidth = width; ctx.strokeStyle = colour; ctx.stroke(); };
  const white = cityNativeStamp187('S_playground_Low_356'), inset = cityNativeStamp187('S_playground_Low_349');
  const panel = cityNativeStamp187('S_playground_high_73'), broad = cityNativeStamp187('S_playground_lowg146'), grid = cityNativeStamp187('S_playground_highG33');
  const tile = (stamp, x, z, w, h, wash = .10) => {
    ctx.fillStyle = '#dce1e3'; ctx.fillRect(x, z, w, h);
    ctx.drawImage(stamp.canvas, x + .04, z + .04, w - .08, h - .08);
    ctx.fillStyle = 'rgba(239,241,240,' + wash + ')'; ctx.fillRect(x + .04, z + .04, w - .08, h - .08);
  };
  for (const surface of map.surfaces28.filter(s => s.kind === 'base')) {
    const team = surface.points.reduce((n, p) => n + p.x + p.z, 0) < 0 ? 0 : 1;
    if (CITY187.mode === 'sample' && team) continue;
    const core = team ? map.enemyBase : map.allyBase;
    ctx.save(); path(surface.points); ctx.clip();
    ctx.fillStyle = '#e1e5e6'; ctx.fillRect(-half, -half, half * 2, half * 2);
    for (let row = -26; row <= 26; row++) for (let col = -20; col <= 20; col++) {
      const x = core.x + col * 6.4 + (row & 1) * 3.2, z = core.z + row * 4.6;
      if (x < -half - 7 || x > half || z < -half - 5 || z > half) continue;
      const cx = x + 3.2, cz = z + 2.3;
      if (!Arena160.inside({ x: cx, z: cz }, surface.points) && cityEdgeDistance187({ x: cx, z: cz }, surface.points) > 6) continue;
      tile((row + col) % 5 === 0 ? inset : white, x, z, 6.4, 4.6, .13);
    }
    // Restore the established core medallion, including its team bearing. This
    // is a new runtime atlas; the original highground atlas remains untouched.
    if (SANCTUARY183.canvas) {
      ctx.save(); ctx.beginPath(); ctx.arc(core.x, core.z, 14.0, 0, Math.PI * 2); ctx.clip();
      if (team) { ctx.scale(-1, -1); }
      ctx.drawImage(SANCTUARY183.canvas, team * SANCTUARY183.atlasSide, 0, SANCTUARY183.atlasSide, SANCTUARY183.atlasSide,
        -151.2, -151.2, 100, 100); ctx.restore();
    }
    const towers = (team ? map.towersE : map.towersA).filter(t => t.tier28 === 'inhibitor');
    for (const gate of towers) {
      const dx = gate.x - core.x, dz = gate.z - core.z, length = Math.hypot(dx, dz), yaw = Math.atan2(dz, dx);
      ctx.save(); ctx.translate(core.x, core.z); ctx.rotate(yaw);
      ctx.fillStyle = '#909ca4'; ctx.fillRect(14, -4.95, length - 1.0, 9.90);
      ctx.fillStyle = '#e8ebea'; ctx.fillRect(14, -4.47, length - 1.0, 8.94);
      for (let d = 14; d < length + 12; d += 5.2) tile(d > length - 3 ? panel : white, d, -4.30, 5.2, 8.60, .11);
      for (const sign of [-1, 1]) {
        ctx.fillStyle = '#5e6e78'; ctx.fillRect(14, sign * 4.73 - .105, length - 1, .21);
        ctx.fillStyle = '#b4a582'; ctx.fillRect(14, sign * 4.36 - .045, length - 1, .09);
      }
      // Thresholds are printed stone bands, not additional steps or blockers.
      ctx.fillStyle = '#9eaab0'; ctx.fillRect(length + 7.5, -4.95, .85, 9.9);
      ctx.fillStyle = '#bfaf8d'; ctx.fillRect(length + 8.00, -4.95, .12, 9.9);
      ctx.restore();
    }
    path(surface.points); ctx.lineWidth = 1.45; ctx.strokeStyle = '#9aa7af'; ctx.stroke();
    path(surface.points); ctx.lineWidth = .64; ctx.strokeStyle = '#e4e8e8'; ctx.stroke();
    ctx.restore();
  }
  const samples = { top: { x: -15, z: -123 }, mid: { x: -30, z: -32 }, bot: { x: -123, z: -10 } };
  for (const surface of map.surfaces28.filter(s => s.kind === 'road')) {
    const laneId = surface.layout185?.lane || cityNearestLane187(surface.points[0], map)?.lane;
    const lane = map.lanes.find(l => l.id === laneId); if (!lane) continue;
    ctx.save(); path(surface.points); ctx.clip();
    if (CITY187.mode === 'sample') { const p = samples[laneId]; ctx.beginPath(); ctx.rect(p.x - 27, p.z - 27, 54, 54); ctx.clip(); }
    // The authored road surface also includes broad roadside courts. They are
    // deliberately transparent here: replacing them with a flat bright field
    // erases the existing blue-grey stone and clips to white under scene light.
    const partition = cityLaneDomains187(lane, half, map.laneW); CITY_SURFACES187.roadPartitions.set(laneId, partition);
    for (const segment of partition.segments) {
      if (segment.corridor.length < 3) continue;
      const { a, length, yaw, station: walked } = segment;
      const unit = laneId === 'top' ? 7.8 : laneId === 'mid' ? 5.8 : 3.8;
      ctx.save(); path(segment.corridor); ctx.clip(); ctx.translate(a.x, a.z); ctx.rotate(yaw);
      for (let d = -unit - walked % unit; d < length + unit; d += unit) for (let row = -2; row < 2; row++) {
        const w = unit, h = laneId === 'bot' ? 3.8 : 5.7;
        const stamp = laneId === 'top' ? broad : laneId === 'mid' ? ((Math.floor((walked + d) / unit) & 3) === 0 ? panel : white) : (row & 1 ? grid : inset);
        tile(stamp, d + (laneId === 'bot' && row & 1 ? unit / 2 : 0), row * h, w, h, laneId === 'bot' ? .16 : .12);
      }
      // Two narrow framing courses replace the repeated giant four-square
      // diamond pattern. The central fighting space has no high-contrast decal.
      for (const sign of [-1, 1]) {
        ctx.fillStyle = '#7b8a93'; ctx.fillRect(-unit, sign * 5.2 - .32, length + unit * 2, .64);
        ctx.fillStyle = '#c6cdd0'; ctx.fillRect(-unit, sign * 5.2 - .09, length + unit * 2, .18);
        ctx.fillStyle = '#b3a589'; ctx.fillRect(-unit, sign * 5.6 - .045, length + unit * 2, .09);
      }
      if (laneId === 'mid') {
        ctx.fillStyle = '#9ca9af'; ctx.fillRect(-unit, -.14, length + unit * 2, .28);
        ctx.fillStyle = '#cfcbc0'; ctx.fillRect(-unit, -.045, length + unit * 2, .09);
      }
      ctx.restore();
    }
    for (const joint of partition.joints) {
      if (joint.angle < .04) continue;
      const n = { x: -joint.axis.z, z: joint.axis.x }, p = joint.point, reach = joint.crossHalf;
      const across = [{ x: p.x - n.x * reach, z: p.z - n.z * reach }, { x: p.x + n.x * reach, z: p.z + n.z * reach }];
      stroke(across, .20, '#aab5bb'); stroke(across, .065, '#d4dadd');
    }
    for (const tower of [...map.towersA, ...map.towersE].filter(t => t.lane === laneId && t.tier28 !== 'inhibitor')) {
      // Low contrast architectural setting, deliberately unlike an attack ring.
      // Rings retain the original stone underneath, including towers standing
      // just outside the 12 WU ribbon; no solid white disc replaces that floor.
      ring(tower.x, tower.z, 4.72, .25, '#8999a3'); ring(tower.x, tower.z, 4.29, .09, '#b4a582');
    }
    ctx.restore();
  }
  ctx.restore();
  if (typeof cityMaskPaving188 === 'function') cityMaskPaving188(ctx, map, side);
  citySharpenCanvas187(canvas); CITY_SURFACES187.canvas = canvas; CITY_SURFACES187.key = key;
  if (!CITY_SURFACES187.texture) {
    const texture = new THREE.CanvasTexture(canvas); texture.name = 'City187 / native stage paving atlas';
    // Explicit linear texture with sRGB decoding in our shared ground shader.
    texture.encoding = THREE.LinearEncoding; texture.flipY = true;
    texture.wrapS = texture.wrapT = THREE.ClampToEdgeWrapping;
    texture.minFilter = THREE.LinearMipmapLinearFilter; texture.magFilter = THREE.LinearFilter;
    texture.anisotropy = Math.min(MOBILE_BOOT177 ? 4 : 8, renderer.capabilities.getMaxAnisotropy());
    texture.userData.heroShared179 = true; texture.userData.artShared180 = true; texture.userData.cityShared187 = true;
    CITY_SURFACES187.texture = texture;
    CITY187.textures.set('pavingAtlas', texture);
    if (typeof ARENA_HERO179 !== 'undefined') ARENA_HERO179.tiles.set('city187/paving', texture);
  }
  CITY_SURFACES187.texture.needsUpdate = true; return canvas;
}

function cityGroundMaterial187(material) {
  if (!material || material.userData.cityGround187) return;
  const compile = material.onBeforeCompile, priorKey = material.customProgramCacheKey();
  material.onBeforeCompile = function (shader) {
    compile.call(this, shader);
    shader.uniforms.cityPaving187 = { value: CITY_SURFACES187.texture };
    shader.uniforms.cityHalf187 = CITY_SURFACES187.halfUniform;
    shader.uniforms.cityEnabled187 = CITY_SURFACES187.enabledUniform;
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 cityWorld187;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\ncityWorld187=(modelMatrix*vec4(transformed,1.0)).xz;');
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 cityWorld187;uniform sampler2D cityPaving187;uniform float cityHalf187;uniform float cityEnabled187;');
    // MeshBasic/Lambert ground passes do not have roughnessmap_fragment. The
    // original turf shader also consumes map_fragment, so inserting after that
    // token can silently miss an entire ground pass. Alpha-test is shared by
    // Three r150 Basic/Phong/Lambert/Standard and follows all source albedo work.
    const anchor = '#include <alphatest_fragment>';
    if (!shader.fragmentShader.includes(anchor)) throw Error('City187 ground shader anchor changed: ' + (material.name || '(unnamed)') + ' / ' + material.type);
    shader.fragmentShader = shader.fragmentShader.replace(anchor, `
vec2 cityUV187=vec2((cityWorld187.x+cityHalf187)/(cityHalf187*2.0),1.0-(cityWorld187.y+cityHalf187)/(cityHalf187*2.0));
vec4 cityArt187=texture2D(cityPaving187,clamp(cityUV187,vec2(0.0),vec2(1.0)));
diffuseColor.rgb=mix(diffuseColor.rgb,pow(max(cityArt187.rgb,vec3(0.0)),vec3(2.2))*.83,cityArt187.a*cityEnabled187);
` + anchor);
  };
  material.userData.cityGround187 = true; material.customProgramCacheKey = () => priorKey + '/city187-native-paving-v1'; material.needsUpdate = true;
}

function cityBlendLegacyPlinth187(root, report) {
  const draft = root.userData.sanctuaryColumns183, plinth = root.getObjectByName('白庭 / 连续白石台基');
  const position = plinth?.geometry?.attributes?.position, colour = plinth?.geometry?.attributes?.color;
  const result = { mesh: plinth?.name || null, recolouredTriangles: 0, preservedTriangles: 0, completeNativeColumnIslands: [], geometryChanged: false,
    sharedMaterialChanged: false, floorApronBlended: false, extraDrawCalls: 0 };
  if (!draft?.footprints || !position || !colour || !plinth.userData.arkOwned) return result;
  const replaced = new Set(report.suppressedLegacyColumns);
  const footprints = draft.footprints.filter(f => {
    const indexes = draft.columns.map((c, i) => c.wallId === f.wallId ? i : -1).filter(i => i >= 0);
    return indexes.length && indexes.every(i => replaced.has(i));
  });
  result.completeNativeColumnIslands = footprints.map(f => f.wallId);
  if (!footprints.length) return result;
  const atlas = CITY_SURFACES187.canvas, pixels = atlas.getContext('2d').getImageData(0, 0, atlas.width, atlas.height).data;
  const indices = plinth.geometry.index;
  const sourceColour = (x, z) => {
    const px = Math.max(0, Math.min(atlas.width - 1, Math.round((x + MAP.halfX) / (MAP.halfX * 2) * (atlas.width - 1))));
    const py = Math.max(0, Math.min(atlas.height - 1, Math.round((z + MAP.halfZ) / (MAP.halfZ * 2) * (atlas.height - 1))));
    const offset = (py * atlas.width + px) * 4;
    return pixels[offset + 3] > 200 ? [pixels[offset], pixels[offset + 1], pixels[offset + 2]].map(v => Math.pow(v / 255, 2.2) * .94) : [.39, .43, .46];
  };
  const count = indices?.count ?? position.count;
  for (let i = 0; i < count; i += 3) {
    const ids = [0, 1, 2].map(j => indices ? indices.getX(i + j) : i + j);
    const centre = ids.reduce((p, n) => ({ x: p.x + position.getX(n) / 3, z: p.z + position.getZ(n) / 3 }), { x: 0, z: 0 });
    const owner = footprints.find(f => Arena160.inside(centre, f.points) || cityEdgeDistance187(centre, f.points) < .001);
    // The combined mesh also holds the four closed highground side gaps and
    // unreplaced column islands. Their exact colours remain byte-for-byte old.
    if (!owner || ids.some(n => position.getY(n) > .741)) { result.preservedTriangles++; continue; }
    for (const n of ids) {
      const y = position.getY(n);
      const stone = y <= .106 ? sourceColour(position.getX(n), position.getZ(n)) : y > .70 ? [.45, .49, .515] : [.37, .41, .44];
      colour.setXYZ(n, ...stone);
    }
    result.recolouredTriangles++;
  }
  colour.needsUpdate = true;
  result.floorApronBlended = result.recolouredTriangles > 0;
  plinth.userData.city187PlinthBlend = result;
  return result;
}

function citySurfaces187(root) {
  if (!root || !cityActive187()) return null;
  citySetSurfaceEnabled187(true);
  const report = { revision: 'city187-native-surfaces-neutral-v2', mode: CITY187.mode, collisionChanged: false, originalAtlasChanged: false,
    noPerFrameWork: true, additionalFloorDrawCalls: 0, drawCalls: 0, triangles: 0, placements: [], rejected: 0,
    sources: [], nativeUV: true, sharedMaterials: true, keptBrushes: (MAP.brushes || []).map(b => b.id),
    originalFacilities: (root.userData.church186?.walls || []).flatMap(w => w.preservedPads.map(p => ({ wallId: w.id, ...p }))),
    suppressedLegacyColumns: [], highgroundColumns: 'restored-white-cylinders183',
    exclusionPolicy: 'complete footprint + original vertices inside collision, 0.15 WU inward; grass and actual structures +0.5 WU' };
  cityPaintSurfaces187(MAP);
  for (const name of ['Arena / hand-painted ground', 'Arena / road foundations', 'Arena / vector paving']) {
    const mesh = root.getObjectByName(name); if (mesh) cityGroundMaterial187(mesh.material);
  }
  if (buildArena160.floor?.getContext) buildArena160.floor.getContext('2d').drawImage(CITY_SURFACES187.canvas, 0, 0, buildArena160.floor.width, buildArena160.floor.height);
  buildArena160.mini = null; if (typeof TACTICAL163 !== 'undefined') TACTICAL163.base = null;
  const rect = (x0, z0, x1, z1) => [{ x: x0, z: z0 }, { x: x1, z: z0 }, { x: x1, z: z1 }, { x: x0, z: z1 }];
  const exclusions = (MAP.brushes || []).map(b => ({ role: 'brush', id: b.id, points: b.points28 || rect(b.x - b.rx, b.z - b.rz, b.x + b.rx, b.z + b.rz) }));
  const actualStructures = [];
  scene.updateMatrixWorld(true);
  scene.traverse(object => {
    if (!['tower', 'core', 'fountain', 'fountain179'].includes(object.userData?.heroFacility179) && !object.userData?.fountainOwned179) return;
    const box = new THREE.Box3().setFromObject(object);
    if (box.isEmpty() || !Number.isFinite(box.min.x)) return;
    actualStructures.push({ role: 'actual-structure', name: object.name, points: rect(box.min.x - .5, box.min.z - .5, box.max.x + .5, box.max.z + .5) });
  });
  exclusions.push(...actualStructures);
  // Construction can precede tower instantiation. Conservative authored seats
  // remain protected as well as every currently instantiated structure box.
  for (const p of [...MAP.towersA, ...MAP.towersE, MAP.allyBase, MAP.enemyBase, ...(MAP.fountains28 || [])]) {
    const radius = p.radius ? p.radius + .5 : p === MAP.allyBase || p === MAP.enemyBase ? 9 : 5.0;
    exclusions.push({ role: 'authored-structure-seat', points: rect(p.x - radius, p.z - radius, p.x + radius, p.z + radius) });
  }
  for (const p of report.originalFacilities) exclusions.push({ role: 'original-wall-facility', points: rect(p.x - p.rx - .5, p.z - p.rz - .5, p.x + p.rx + .5, p.z + p.rz + .5) });
  report.actualStructureBoxes = actualStructures; report.exclusionCount = exclusions.length;
  const batches = new Map(), model = id => { const m = CITY187.models.get(id); if (!m) throw Error('City187 missing original decoration: ' + id); return m; };
  function place(m, t, wall, role) {
    const proof = cityPlacementFits187(m, t, wall, exclusions);
    if (!proof) { report.rejected++; return false; }
    const batch = batches.get(m.group) || { p: [], n: [], uv: [], index: [] }; batches.set(m.group, batch);
    const start = batch.p.length / 3, indexStart = batch.index.length, co = Math.cos(t.yaw), si = Math.sin(t.yaw);
    for (let i = 0; i < m.positions.length; i += 3) {
      const x = m.positions[i] * t.sx, z = m.positions[i + 2] * t.sz;
      batch.p.push(t.x + co * x - si * z, t.y + m.positions[i + 1] * t.sy, t.z + si * x + co * z);
      const nx = m.normals[i] / t.sx, ny = m.normals[i + 1] / t.sy, nz = m.normals[i + 2] / t.sz, l = Math.hypot(nx, ny, nz) || 1;
      batch.n.push((co * nx - si * nz) / l, ny / l, (si * nx + co * nz) / l);
    }
    batch.uv.push(...m.uv); for (const index of m.indices) batch.index.push(start + index);
    report.placements.push({ modelId: m.id, group: m.group, wallId: wall.id, role, transform: { ...t }, projection: proof.rectangle,
      minimumClearance: proof.clearance, vertexStart: start, vertexCount: m.positions.length / 3, indexStart, indexCount: m.indices.length });
    exclusions.push({ role: 'city-decoration', points: proof.rectangle }); return true;
  }
  // User-requested rollback: retain the original complete white column group,
  // including all instance matrices, carved plinths, material and LOD ownership.
  report.legacyPlinthBlend = cityBlendLegacyPlinth187(root, report);
  const samples = { top: { x: -15, z: -123 }, mid: { x: -30, z: -32 }, bot: { x: -123, z: -10 } };
  let used = 0;
  for (const wall of MAP.walls23) {
    if (!wall.points?.length || wall.sanctuarySeal183 || ['highground', 'perimeter'].includes(wall.layout185?.kind) || buildingFootprint167(wall)) continue;
    const centre = wall.points.reduce((s, p) => ({ x: s.x + p.x / wall.points.length, z: s.z + p.z / wall.points.length }), { x: 0, z: 0 });
    const lane = cityNearestLane187(centre); if (!lane || lane.distance > 25 || lane.distance < 7) continue;
    if (CITY187.mode === 'sample' && Math.hypot(centre.x - samples[lane.lane].x, centre.z - samples[lane.lane].z) > 35) continue;
    if (used >= (MOBILE_BOOT177 ? 26 : 38)) break;
    const id = lane.lane === 'top' ? 'S_outworld_pillar_18' : lane.lane === 'mid' ? 'S_outworld_stonebase_5' : 'S_outworld_langan164';
    const m = model(id), target = lane.lane === 'top' ? [1.45, 2.45, 1.45] : lane.lane === 'mid' ? [3.1, 1.0, 2.4] : [5.5, 1.25, .52];
    const candidates = [];
    const xs = wall.points.map(p => p.x), zs = wall.points.map(p => p.z);
    for (let x = Math.min(...xs) + 1.2; x <= Math.max(...xs) - 1.2; x += 1.8) for (let z = Math.min(...zs) + 1.2; z <= Math.max(...zs) - 1.2; z += 1.8) {
      const point = { x, z }, distance = Math.hypot(x - lane.x, z - lane.z);
      if (Arena160.inside(point, wall.points)) candidates.push({ x, z, score: distance });
    }
    candidates.sort((a, b) => a.score - b.score);
    const bodyY = root.userData.church186?.walls?.some(w => w.id === wall.id) ? 3.04 : arenaWallHeight163(wall, centre.x, centre.z);
    for (const p of candidates) {
      const t = { x: p.x, z: p.z, y: bodyY - .03, yaw: lane.yaw, sx: target[0] / m.bounds.size[0], sy: target[1] / m.bounds.size[1], sz: target[2] / m.bounds.size[2] };
      if (place(m, t, wall, lane.lane + '-lane-architectural-accent')) { used++; break; }
    }
  }
  for (const [group, batch] of batches) {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(batch.p, 3)); geometry.setAttribute('normal', new THREE.Float32BufferAttribute(batch.n, 3));
    geometry.setAttribute('uv', new THREE.Float32BufferAttribute(batch.uv, 2)); geometry.setIndex(batch.index); geometry.computeBoundingBox(); geometry.computeBoundingSphere();
    const mesh = new THREE.Mesh(geometry, CITY187.material(group)); mesh.name = 'City187 / native ' + group + ' court and lane architecture';
    mesh.userData.arkOwned = true; mesh.userData.city187 = { role: 'surfaces-native-decoration', sharedMaterial: true, collision: false, originalUV: true };
    mesh.castShadow = false; mesh.receiveShadow = true; root.add(mesh); report.drawCalls++; report.triangles += batch.index.length / 3;
  }
  report.sources = [...new Set([...report.placements.map(p => p.modelId), ...CITY_SURFACES187.stamps.keys()])];
  report.atlas = { size: [CITY_SURFACES187.canvas.width, CITY_SURFACES187.canvas.height], textureCount: 1, shared: true,
    originalSourceStamps: [...CITY_SURFACES187.stamps.values()].map(s => ({ id: s.modelId, group: s.group, upwardUVTriangles: s.sourceTriangles })),
    noTransparentOverlay: true, originalMedallionPreserved: true, threeGateAvenues: true,
    palette: 'neutral-limestone-preserved-luminance-v1', detail: 'one bounded CPU luma sharpening pass; alpha unchanged; no extra shader samples' };
  report.roadPartitions = [...CITY_SURFACES187.roadPartitions].map(([lane, p]) => ({ lane, laneWidth: p.laneWidth,
    policy: 'disjoint ordered angle-bisector miter cells; only the original lane-width ribbon replaces albedo; roadside stone preserved',
    segments: p.segments.map(s => ({ index: s.index, station: s.station, points: s.points, corridor: s.corridor })), cornerSeams: p.joints.filter(j => j.angle >= .04).length }));
  if (typeof cityPaving188 === 'function') {
    // A raised wall accent needs the old broad combat-seat margin. A floor at
    // y=.052 does not: prefer the actual model box and otherwise reserve just
    // its grounded base, so a small tower does not cut a 10-WU white square.
    const floorExclusions = exclusions.filter(e => ['actual-structure', 'original-wall-facility'].includes(e.role));
    for (const p of [...MAP.towersA, ...MAP.towersE, MAP.allyBase, MAP.enemyBase, ...(MAP.fountains28 || [])]) {
      if (actualStructures.some(box => Arena160.inside(p, box.points))) continue;
      const radius = p.radius ? p.radius + .5 : p === MAP.allyBase || p === MAP.enemyBase ? 5 : 2.5;
      floorExclusions.push({ role: 'floor-structure-base-fallback', points: rect(p.x - radius, p.z - radius, p.x + radius, p.z + radius) });
    }
    const paving = cityPaving188(root, floorExclusions);
    if (paving) { report.paving188 = paving; report.drawCalls += paving.drawCalls; report.triangles += paving.triangles; report.additionalFloorDrawCalls = paving.drawCalls; }
  }
  root.userData.city187Surfaces = report; CITY_SURFACES187.lastReport = report;
  if (report.drawCalls > 4) throw Error('City187 surface batch budget exceeded');
  return report;
}
// CITY187_SURFACES_END
