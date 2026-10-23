/* Tested, dependency-free render-contour helper. Does not mutate its input.
 * The original collision footprint remains the low 0.10 WU plinth contour.
 * The returned points have exactly the original count/order, for arenaRibbon161.
 * No collision or map data should be replaced with these render-only points.
 */
function sanctuarySmoothContour183(source, options = {}) {
  const cfg = {
    inset: options.inset ?? .42,
    minimumSetback: options.minimumSetback ?? .35,
    passes: options.passes ?? 4,
    maxShift: options.maxShift ?? 1.15,
    minimumAreaRatio: options.minimumAreaRatio ?? .50,
    maxBacktracks: options.maxBacktracks ?? 9
  };
  const fail = message => { throw Error('Sanctuary183 contour: ' + message); };
  if (!Array.isArray(source) || source.length < 3 || source.some(p => !Number.isFinite(p.x) || !Number.isFinite(p.z))) fail('invalid original polygon');
  if (!(cfg.inset >= .35 && cfg.inset <= .55 && cfg.minimumSetback > 0 && cfg.minimumSetback <= cfg.inset)) fail('invalid inset/setback');
  if (!Number.isInteger(cfg.passes) || cfg.passes < 0 || cfg.passes > 8 || !Number.isInteger(cfg.maxBacktracks) || cfg.maxBacktracks < 1 || cfg.maxBacktracks > 12) fail('invalid iteration limit');
  const original = source.map(p => ({ x: p.x, z: p.z })), count = original.length, epsilon = 1e-8;
  const area = ps => ps.reduce((sum, a, i) => { const b = ps[(i + 1) % ps.length]; return sum + a.x * b.z - b.x * a.z; }, 0) * .5;
  const signedArea = area(original), sign = Math.sign(signedArea);
  if (!sign) fail('zero original area');
  const cross = (a, b) => a.x * b.z - a.z * b.x;
  const sub = (a, b) => ({ x: a.x - b.x, z: a.z - b.z });
  const mix = (a, b, t) => ({ x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t });
  const pointDistance = (p, a, b) => {
    const v = sub(b, a), q = sub(p, a), length2 = v.x * v.x + v.z * v.z;
    const t = Math.max(0, Math.min(1, (q.x * v.x + q.z * v.z) / (length2 || 1)));
    return Math.hypot(p.x - a.x - v.x * t, p.z - a.z - v.z * t);
  };
  const edgeDistance = p => Math.min(...original.map((a, i) => pointDistance(p, a, original[(i + 1) % count])));
  const inside = p => {
    if (edgeDistance(p) < epsilon) return true;
    let value = false;
    for (let i = 0, j = count - 1; i < count; j = i++) {
      const a = original[i], b = original[j];
      if ((a.z > p.z) !== (b.z > p.z) && p.x < (b.x - a.x) * (p.z - a.z) / (b.z - a.z) + a.x) value = !value;
    }
    return value;
  };
  // Segment intersection parameters, including collinear overlaps. Splitting at
  // every original-edge crossing lets us test all open intervals, not just a
  // finite set of samples that could miss a short concave excursion.
  const cuts = (a, b, c, d) => {
    const r = sub(b, a), s = sub(d, c), q = sub(c, a), den = cross(r, s), scale = Math.max(1, Math.hypot(r.x, r.z) * Math.hypot(s.x, s.z));
    if (Math.abs(den) > epsilon * scale) {
      const t = cross(q, s) / den, u = cross(q, r) / den;
      return t >= -epsilon && t <= 1 + epsilon && u >= -epsilon && u <= 1 + epsilon ? [Math.max(0, Math.min(1, t))] : [];
    }
    if (Math.abs(cross(q, r)) > epsilon * Math.max(1, Math.hypot(r.x, r.z))) return [];
    const length2 = r.x * r.x + r.z * r.z;
    if (length2 < epsilon * epsilon) return pointDistance(a, c, d) < epsilon ? [0] : [];
    const projected = [c, d].map(p => ((p.x - a.x) * r.x + (p.z - a.z) * r.z) / length2);
    const lo = Math.max(0, Math.min(...projected)), hi = Math.min(1, Math.max(...projected));
    return lo <= hi + epsilon ? [Math.max(0, Math.min(1, lo)), Math.max(0, Math.min(1, hi))] : [];
  };
  const segmentDistance = (a, b, c, d) => cuts(a, b, c, d).length ? 0 : Math.min(pointDistance(a, c, d), pointDistance(b, c, d), pointDistance(c, a, b), pointDistance(d, a, b));
  const segmentInside = (a, b) => {
    if (!inside(a) || !inside(b)) return false;
    const all = [0, 1];
    for (let i = 0; i < count; i++) all.push(...cuts(a, b, original[i], original[(i + 1) % count]));
    all.sort((x, y) => x - y);
    const unique = all.filter((t, i) => i === 0 || t - all[i - 1] > epsilon);
    return unique.slice(1).every((t, i) => inside(mix(a, b, (unique[i] + t) * .5)));
  };
  const selfIntersects = ps => {
    for (let i = 0; i < count; i++) {
      const a = ps[i], b = ps[(i + 1) % count];
      if (Math.hypot(a.x - b.x, a.z - b.z) < 1e-6) return true;
      for (let j = i + 1; j < count; j++) {
        if (j === i + 1 || i === 0 && j === count - 1) continue;
        if (cuts(a, b, ps[j], ps[(j + 1) % count]).length) return true;
      }
    }
    return false;
  };
  const minimumClearance = ps => Math.min(...ps.map((a, i) => Math.min(...original.map((c, j) => segmentDistance(a, ps[(i + 1) % count], c, original[(j + 1) % count])))));
  const valid = ps => {
    if (Math.sign(area(ps)) !== sign || Math.abs(area(ps)) < Math.abs(signedArea) * cfg.minimumAreaRatio || selfIntersects(ps)) return false;
    if (ps.some((p, i) => Math.hypot(p.x - original[i].x, p.z - original[i].z) > cfg.maxShift + epsilon)) return false;
    if (!ps.every((a, i) => segmentInside(a, ps[(i + 1) % count]))) return false;
    // These are the actual two triangles emitted by arenaRibbon161. Their
    // projected diagonals must stay inside and their winding must not fold.
    // Validating only the upper ring would miss a twisted connecting strip.
    for (let i = 0; i < count; i++) {
      const j = (i + 1) % count, a = original[i], b = original[j], c = ps[j], d = ps[i];
      if (!segmentInside(a, d) || !segmentInside(a, c)) return false;
      if (cross(sub(c, a), sub(b, a)) * sign > epsilon || cross(sub(d, a), sub(c, a)) * sign > epsilon) return false;
    }
    return minimumClearance(ps) >= cfg.minimumSetback - epsilon;
  };
  // Same-index miter inset. We validate all resulting edges and fall back with a
  // clear error rather than silently returning an unsafe outward crossing.
  let points = original.map((p, i) => {
    const a = original[(i + count - 1) % count], b = original[(i + 1) % count];
    const l0 = Math.hypot(p.x - a.x, p.z - a.z), l1 = Math.hypot(b.x - p.x, b.z - p.z);
    if (l0 < epsilon || l1 < epsilon) fail('duplicate original vertices');
    const n0 = { x: -(p.z - a.z) / l0 * sign, z: (p.x - a.x) / l0 * sign };
    const n1 = { x: -(b.z - p.z) / l1 * sign, z: (b.x - p.x) / l1 * sign };
    const den = Math.max(.4, 1 + n0.x * n1.x + n0.z * n1.z);
    return { x: p.x + (n0.x + n1.x) * cfg.inset / den, z: p.z + (n0.z + n1.z) * cfg.inset / den };
  });
  if (!valid(points)) fail('safe inset failed; keep existing rendering or use a separately reviewed fallback');
  const start = points.map(p => ({ ...p }));
  let accepted = 0, damped = 0, rejected = 0;
  // Sequential vertex changes avoid throwing away a complete smoothing pass
  // because one concave corner cannot move. Each accepted state is valid.
  for (let pass = 0; pass < cfg.passes; pass++) {
    for (let i = 0; i < count; i++) {
      const p = points[i], a = points[(i + count - 1) % count], b = points[(i + 1) % count];
      const goal = { x: p.x * .5 + a.x * .25 + b.x * .25, z: p.z * .5 + a.z * .25 + b.z * .25 };
      if (Math.hypot(goal.x - p.x, goal.z - p.z) < 1e-5) continue;
      let changed = false;
      for (let step = 0; step < cfg.maxBacktracks; step++) {
        const next = mix(p, goal, Math.pow(.5, step));
        if (!inside(next) || edgeDistance(next) < cfg.minimumSetback - epsilon || Math.hypot(next.x - original[i].x, next.z - original[i].z) > cfg.maxShift + epsilon) continue;
        const candidate = points.slice(); candidate[i] = next;
        if (!valid(candidate)) continue;
        points = candidate; accepted++; if (step) damped++; changed = true; break;
      }
      if (!changed) rejected++;
    }
  }
  if (!valid(points)) fail('postcondition failed');
  const diagnostics = {
    originalVertices: count, upperVertices: points.length, sameIndex: true,
    originalArea: Math.abs(signedArea), upperArea: Math.abs(area(points)),
    areaRatio: Math.abs(area(points) / signedArea), nominalInset: cfg.inset,
    minimumSetback: minimumClearance(points),
    maxShift: Math.max(...points.map((p, i) => Math.hypot(p.x - original[i].x, p.z - original[i].z))),
    smoothingTravel: points.reduce((sum, p, i) => sum + Math.hypot(p.x - start[i].x, p.z - start[i].z), 0),
    acceptedVertexChanges: accepted, dampedVertexChanges: damped, rejectedVertexChanges: rejected,
    entireEdgesInside: true, sameIndexRibbonInside: true, ribbonTriangleFolds: false,
    selfIntersections: false, originalFootprintUntouched: true,
    exactFootprintHeight: .10, intendedUpperHeight: .48,
    containmentMethod: 'split at every original boundary intersection; test every resulting interval; exact segment minimum distance'
  };
  return { points, diagnostics };
}

// Choose a new column center against the UPPER contour, never only the original
// collision footprint. radius must include the widest column base/capital.
function sanctuaryColumnFitsContour183(column, upperPoints, margin = .10) {
  const { x, z, radius } = column;
  if (![x, z, radius, margin].every(Number.isFinite) || radius <= 0 || margin < 0 || !Array.isArray(upperPoints) || upperPoints.length < 3) return false;
  let inside = false, nearest = Infinity;
  for (let i = 0, j = upperPoints.length - 1; i < upperPoints.length; j = i++) {
    const a = upperPoints[i], b = upperPoints[j], dx = b.x - a.x, dz = b.z - a.z;
    if ((a.z > z) !== (b.z > z) && x < (b.x - a.x) * (z - a.z) / (b.z - a.z) + a.x) inside = !inside;
    const t = Math.max(0, Math.min(1, ((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz || 1)));
    nearest = Math.min(nearest, Math.hypot(x - a.x - dx * t, z - a.z - dz * t));
  }
  return inside && nearest >= radius + margin - 1e-7;
}

if (typeof module !== 'undefined' && module.exports) module.exports = { sanctuarySmoothContour183, sanctuaryColumnFitsContour183 };
