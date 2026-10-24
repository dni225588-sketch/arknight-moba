// VERDANT185_FOREST_BEGIN
// Original sanctuary-ruin wall meshes. These replace the former mountain crowns,
// while the collision polygons, lanes, camps and high-ground gates remain data.
const FOREST185 = { revision: 'sanctuary-courtyards-colonnades-v3', lastReport: null };

function forestEnabled185() {
  return !!MAP.layout185 && MAP.arena160 &&
    typeof MAP_ART184 !== 'undefined' && MAP_ART184.isNew() &&
    typeof VERDANT185 !== 'undefined' && VERDANT185.ready;
}

function forestMobile185() {
  return typeof MOBILE_BOOT177 !== 'undefined' ? !!MOBILE_BOOT177 :
    typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;
}

function forestArea185(ps) {
  return ps.reduce((n, a, i) => { const b = ps[(i + 1) % ps.length]; return n + a.x * b.z - b.x * a.z; }, 0) / 2;
}

function forestClean185(points) {
  let ps = points.filter((p, i) => !i || Math.hypot(p.x - points[i - 1].x, p.z - points[i - 1].z) > 1e-5);
  if (ps.length > 2 && Math.hypot(ps[0].x - ps.at(-1).x, ps[0].z - ps.at(-1).z) < 1e-5) ps.pop();
  for (let pass = 0; pass < 3 && ps.length > 3; pass++) {
    const next = ps.filter((b, i) => {
      const a = ps[(i + ps.length - 1) % ps.length], c = ps[(i + 1) % ps.length];
      const cross = (b.x - a.x) * (c.z - b.z) - (b.z - a.z) * (c.x - b.x);
      const forward = (b.x - a.x) * (c.x - b.x) + (b.z - a.z) * (c.z - b.z);
      return Math.abs(cross) > 1e-6 || forward < 0;
    });
    if (next.length < 3 || next.length === ps.length) break;
    ps = next;
  }
  if (forestArea185(ps) < 0) ps.reverse();
  return ps;
}

function forestClip185(ps, axis, value, positive) {
  const out = [];
  for (let i = 0; i < ps.length; i++) {
    const a = ps[i], b = ps[(i + 1) % ps.length], da = a[axis] - value, db = b[axis] - value;
    const ia = positive ? da >= -1e-7 : da <= 1e-7, ib = positive ? db >= -1e-7 : db <= 1e-7;
    if (ia) out.push(a);
    if (ia !== ib) {
      const t = da / (da - db), p = { x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t };
      p[axis] = value; out.push(p);
    }
  }
  return out;
}

function forestCells185(ps, width, depth, seed) {
  // Clip triangulated footprints, then cancel their internal edges. This also
  // handles concave L/U outlines and disconnected pieces of a single cell.
  const triangles = THREE.ShapeUtils.triangulateShape(ps.map(p => new THREE.Vector2(p.x, p.z)), [])
    .map(ids => ids.map(i => ps[i]));
  const cells = [], xs = ps.map(p => p.x), zs = ps.map(p => p.z);
  const minX = Math.min(...xs), maxX = Math.max(...xs), minZ = Math.min(...zs), maxZ = Math.max(...zs);
  const key = p => Math.round(p.x * 1e5) + ',' + Math.round(p.z * 1e5);
  for (let iz = Math.floor(minZ / depth); iz <= Math.floor(maxZ / depth); iz++) {
    const shift = (iz & 1) * width * .5;
    for (let ix = Math.floor((minX - shift) / width); ix <= Math.floor((maxX - shift) / width); ix++) {
      const x0 = ix * width + shift, z0 = iz * depth, edges = new Map();
      for (const tri of triangles) {
        let part = tri;
        for (const [axis, bound, positive] of [['x', x0, true], ['x', x0 + width, false], ['z', z0, true], ['z', z0 + depth, false]]) {
          part = forestClip185(part, axis, bound, positive); if (part.length < 3) break;
        }
        if (part.length < 3 || Math.abs(forestArea185(part)) < 1e-6) continue;
        if (forestArea185(part) < 0) part.reverse();
        for (let i = 0; i < part.length; i++) {
          const a = part[i], b = part[(i + 1) % part.length], ka = key(a), kb = key(b);
          if (ka === kb) continue;
          if (edges.has(kb + '|' + ka)) edges.delete(kb + '|' + ka);
          else edges.set(ka + '|' + kb, { a, b, ka, kb });
        }
      }
      const outgoing = new Map();
      for (const e of edges.values()) { if (!outgoing.has(e.ka)) outgoing.set(e.ka, []); outgoing.get(e.ka).push(e); }
      const remaining = new Set(edges.values());
      while (remaining.size) {
        const first = remaining.values().next().value, loop = [], start = first.ka;
        let e = first, closed = false;
        for (let guard = 0; e && guard <= edges.size; guard++) {
          loop.push(e.a); remaining.delete(e);
          if (e.kb === start) { closed = true; break; }
          e = outgoing.get(e.kb)?.find(next => remaining.has(next));
        }
        const clean = forestClean185(loop);
        if (closed && clean.length >= 3 && forestArea185(clean) > .12) cells.push({ points: clean, ix, iz, seed });
      }
    }
  }
  return cells;
}

function forestInset185(ps, amount) {
  const result = ps.map((p, i) => {
    const a = ps[(i + ps.length - 1) % ps.length], b = ps[(i + 1) % ps.length];
    const al = Math.hypot(p.x - a.x, p.z - a.z) || 1, bl = Math.hypot(b.x - p.x, b.z - p.z) || 1;
    const nx = -(p.z - a.z) / al - (b.z - p.z) / bl, nz = (p.x - a.x) / al + (b.x - p.x) / bl;
    const len = Math.hypot(nx, nz) || 1;
    let distance = amount / Math.max(.4, (nx / len * (-(b.z - p.z) / bl) + nz / len * ((b.x - p.x) / bl)));
    let out = p;
    for (let attempt = 0; attempt < 8; attempt++) {
      out = { x: p.x + nx / len * distance, z: p.z + nz / len * distance };
      if (Arena160.inside(out, ps)) break;
      distance *= .5;
    }
    return Arena160.inside(out, ps) ? out : { ...p };
  });
  const contained = p => Arena160.inside(p, ps) || ps.some((a, i) => Arena160.segment(p, a, ps[(i + 1) % ps.length]) < 1e-6);
  const validEdge = (a, b) => [.2, .4, .6, .8].every(t => contained({ x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t }));
  let valid = forestArea185(result) > .05 && result.every((p, i) => contained(p) && validEdge(p, result[(i + 1) % result.length]));
  if (valid) {
    const triangles = THREE.ShapeUtils.triangulateShape(result.map(p => new THREE.Vector2(p.x, p.z)), []);
    valid = triangles.every(ids => contained({ x: ids.reduce((n, i) => n + result[i].x, 0) / 3, z: ids.reduce((n, i) => n + result[i].z, 0) / 3 }));
    // Concave inset corners can also cross the bevel strip itself.
    valid &&= result.every((p, i) => {
      const j = (i + 1) % ps.length;
      return contained({ x: (ps[i].x + result[j].x + ps[j].x) / 3, z: (ps[i].z + result[j].z + ps[j].z) / 3 }) &&
        contained({ x: (ps[i].x + p.x + result[j].x) / 3, z: (ps[i].z + p.z + result[j].z) / 3 });
    });
  }
  return valid ? result : ps.map(p => ({ ...p }));
}

function forestMaterial185(role) {
  const texture = role === 'stone' ? VERDANT185.stoneTexture : role === 'moss' ? VERDANT185.mossTexture : null;
  const material = new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true,
    map: texture || null, roughness: role === 'metal' ? .76 : .98, metalness: role === 'metal' ? .36 : 0, side: THREE.DoubleSide });
  material.name = 'Forest185 / ' + role;
  material.userData.forest185 = { role, authoredMacroGeometry: true };
  if (role === 'stone' || role === 'moss') {
    material.onBeforeCompile = shader => {
      shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 forestWorld185;\nvarying vec3 forestNormal185;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nforestWorld185=(modelMatrix*vec4(transformed,1.0)).xyz;\nforestNormal185=normalize(mat3(modelMatrix)*normal);');
      shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 forestWorld185;\nvarying vec3 forestNormal185;');
      if (role === 'stone') shader.fragmentShader = shader.fragmentShader.replace('#include <map_fragment>', `
#ifdef USE_MAP
vec3 fn185=abs(normalize(forestNormal185));
vec3 fw185=pow(fn185,vec3(6.0));fw185/=max(dot(fw185,vec3(1.0)),.00001);
vec3 sample185=texture2D(map,forestWorld185.zy/15.0).rgb*fw185.x+
texture2D(map,forestWorld185.xz/15.0).rgb*fw185.y+texture2D(map,forestWorld185.xy/15.0).rgb*fw185.z;
// Quiet cut-stone variation, not a high-contrast crack photograph.
float lum185=dot(sample185,vec3(.2126,.7152,.0722));
vec3 quiet185=mix(vec3(.45),vec3(lum185),.38);
diffuseColor.rgb*=quiet185;
#endif
`);
      if (role === 'moss') shader.fragmentShader = shader.fragmentShader.replace('#include <map_fragment>', `
#ifdef USE_MAP
vec3 meadow185=texture2D(map,forestWorld185.xz/17.0).rgb;
diffuseColor.rgb*=mix(vec3(.42,.56,.19),meadow185,.40);
#endif
`);
    };
    material.customProgramCacheKey = () => 'forest185-macro-' + role + '-sanctuary-v3';
  }
  return material;
}

function forestWalls185(root) {
  const mobile = forestMobile185(), stone = arenaBatch161(), metal = arenaBatch161(), moss = arenaBatch161(), recess = arenaBatch161();
  for (const batch of [stone, metal, moss, recess]) {
    const emit = batch.tri;
    batch.tri = (a, b, c, color, uv) => {
      const ab = new THREE.Vector3().fromArray(b).sub(new THREE.Vector3().fromArray(a)), ac = new THREE.Vector3().fromArray(c).sub(new THREE.Vector3().fromArray(a));
      if (ab.cross(ac).lengthSq() < 1e-12) return;
      emit(a, b, c, color, uv);
    };
  }
  const stats = { revision: FOREST185.revision, walls: 0, blocks: 0, groves: 0, mushrooms: 0, columns: 0, altars: 0, recessPanels: 0, wallSegments: 0, mossCaps: 0,
    triangles: 0, drawCalls: 0, maxHeight: 0, preservedWalls: [], collisionChanged: false, noPerFrameWork: true, mobile, wallRecords: [] };
  const sRGB = hex => { const c = new THREE.Color(hex); return [c.r, c.g, c.b]; };
  const mul = (c, a) => c.map(v => v * a);
  const stoneBase = [.31, .32, .33], darkStone = [.18, .19, .20];
  const gold = sRGB('#a9986b'), shadowStone = [.095, .125, .145];
  const polygonTop = (batch, ps, y, color) => {
    for (const ids of THREE.ShapeUtils.triangulateShape(ps.map(p => new THREE.Vector2(p.x, p.z)), [])) {
      const [a, b, c] = ids.map(i => [ps[i].x, y, ps[i].z]);
      batch.tri(a, c, b, color);
    }
  };
  const ringWall = (batch, lower, upper, y0, y1, color) => {
    for (let i = 0; i < lower.length; i++) {
      const j = (i + 1) % lower.length, a = [lower[i].x, y0, lower[i].z], b = [lower[j].x, y0, lower[j].z];
      const c = [upper[j].x, y1, upper[j].z], d = [upper[i].x, y1, upper[i].z];
      batch.tri(a, c, b, color); batch.tri(a, d, c, color);
    }
  };
  const block = (ps, bottom, top, seed, color = stoneBase) => {
    const lower = forestInset185(ps, .045), crown = forestInset185(lower, .15 + (seed % 5) * .014);
    const bevel = Math.min(.23, (top - bottom) * .16);
    ringWall(stone, lower, lower, bottom, top - bevel, mul(color, .83));
    ringWall(stone, lower, crown, top - bevel, top, mul(color, .95));
    polygonTop(stone, crown, top, color);
    stats.blocks++; stats.maxHeight = Math.max(stats.maxHeight, top);
    return crown;
  };
  const square = (x, z, rx, rz = rx) => [{x:x-rx,z:z-rz},{x:x+rx,z:z-rz},{x:x+rx,z:z+rz},{x:x-rx,z:z+rz}];
  const octagon = (x, z, radius) => Array.from({length:8},(_,i) => ({x:x+Math.cos(Math.PI/8+i*Math.PI/4)*radius,z:z+Math.sin(Math.PI/8+i*Math.PI/4)*radius}));
  const band = (ps, y, thick = .065) => {
    ringWall(metal, ps, ps, y, y + thick, gold);
  };
  const insetPanel = (x, y, z, halfWidth, tall, facing) => {
    // A closed dark stone inlay, not a hole through the wall. Narrow projecting
    // stone jambs and an arched lintel provide a legible sanctuary motif.
    const flat = (dx, dy) => facing === 'north' ? [x+dx,y+dy,z] : [x,y+dy,z+dx];
    const outer=[[-halfWidth,0],[halfWidth,0],[halfWidth,tall*.72],[0,tall],[-halfWidth,tall*.72]];
    for(let i=1;i+1<outer.length;i++) recess.tri(flat(...outer[0]),flat(...outer[i]),flat(...outer[i+1]),shadowStone);
    for(let i=0;i<outer.length;i++) {
      const a=outer[i],b=outer[(i+1)%outer.length], ax=a[0]*.83,ay=tall*.08+a[1]*.82,bx=b[0]*.83,by=tall*.08+b[1]*.82;
      metal.tri(flat(...a),flat(...b),flat(bx,by),mul(gold,.85));
      metal.tri(flat(...a),flat(bx,by),flat(ax,ay),mul(gold,.85));
    }
    stats.recessPanels++;
  };
  const column = (x,z,ground,height,seed) => {
    const radial=mobile?12:16;
    const round=(r,phase=0) => Array.from({length:radial},(_,i)=>({x:x+Math.cos(i/radial*Math.PI*2+phase)*r,z:z+Math.sin(i/radial*Math.PI*2+phase)*r}));
    const neck=ground+height, base=ground+.47;
    block(square(x,z,1.35),ground-.05,ground+.20,seed,mul(stoneBase,.86));
    block(octagon(x,z,1.36),ground+.17,ground+.38,seed+1,stoneBase);
    ringWall(stone,round(1.15),round(1.04),ground+.36,base,mul(stoneBase,1.04));
    const shaft=round(1.04),upper=round(.89);
    ringWall(stone,shaft,upper,base,neck-.23,mul(stoneBase,.97));
    // Thin vertical fluting recessed against the curved shaft: regular stone
    // ridges create a column, without the star-shaped outline of a rock mesh.
    if(!mobile) for(let i=0;i<10;i++) {
      const angle=i*Math.PI/5,side=.035;
      const a=[x+Math.cos(angle-side)*1.042,base+.10,z+Math.sin(angle-side)*1.042];
      const b=[x+Math.cos(angle+side)*1.042,base+.10,z+Math.sin(angle+side)*1.042];
      const c=[x+Math.cos(angle+side)*.895,neck-.32,z+Math.sin(angle+side)*.895];
      const d=[x+Math.cos(angle-side)*.895,neck-.32,z+Math.sin(angle-side)*.895];
      recess.tri(a,b,c,mul(shadowStone,1.2));recess.tri(a,c,d,mul(shadowStone,1.2));
    }
    ringWall(stone,upper,round(1.15),neck-.23,neck-.08,mul(stoneBase,1.03));
    ringWall(stone,round(1.15),round(1.15),neck-.08,neck+.11,stoneBase);
    band(round(1.155),neck-.045,.045);
    ringWall(stone,round(1.15),round(1.04),neck+.11,neck+.21,stoneBase);
    polygonTop(stone,round(1.04),neck+.21,mul(stoneBase,.90));
    // Small dark tablet framed in stone and bronze on the plinth front.
    insetPanel(x,ground+.22,z-1.05,.26,.51,'north');
    stats.columns++;stats.maxHeight=Math.max(stats.maxHeight,neck+.21);
  };
  const altar = (x,z,ground,seed) => {
    block(square(x,z,2.65,1.96),ground-.08,ground+.22,seed,mul(stoneBase,.87));
    block(square(x,z,2.38,1.70),ground+.18,ground+.48,seed+1,stoneBase);
    block(square(x,z,1.90,1.22),ground+.44,ground+1.13,seed+2,mul(stoneBase,.92));
    block(square(x,z,2.12,1.43),ground+1.06,ground+1.39,seed+3,stoneBase);
    // One thin, aged metal border and a quiet recessed tablet replace clutter.
    band(square(x,z,2.10,1.41),ground+1.18,.055);
    const tablet=square(x,z,1.50,.87);
    polygonTop(recess,tablet,ground+1.397,mul(shadowStone,2));
    ringWall(metal,tablet,forestInset185(tablet,.075),ground+1.399,ground+1.399,gold);
    stats.altars++;
  };

  for (const w of MAP.walls23 || []) {
    if (!w.points?.length) continue;
    if (typeof sanctuaryColumnWall183 === 'function' && sanctuaryColumnWall183(root, w)) { stats.preservedWalls.push(w.id); continue; }
    if (w.sanctuarySeal183 || ['sr-wall-044', 'sr-wall-045'].includes(w.id) ||
      typeof buildingFootprint167 === 'function' && buildingFootprint167(w)) { stats.preservedWalls.push(w.id); continue; }
    if (typeof CHURCH186 !== 'undefined' && CHURCH186.enabled() && CHURCH186.covers(w)) continue;
    const world = forestClean185(w.points.map(p => ({ x: p.x, z: p.z })));
    if (world.length < 3 || forestArea185(world) < .1) continue;
    // Legacy height is consulted solely for existing facility seat levels.
    arenaWallHeight163(w, world[0].x, world[0].z);
    const legacy = arenaWallHeight163.cache179?.get(w), flip = legacy?.flip || 1;
    const seed = legacy?.seed || arenaWallSeed163(w), ps = forestClean185(world.map(p => ({ x: p.x * flip, z: p.z * flip })));
    const hash = (a, b = 0, tag = 0) => {
      let n = (seed ^ Math.imul(a + 149, 374761393) ^ Math.imul(b + 331, 668265263) ^ Math.imul(tag + 1, 2246822519)) >>> 0;
      n = Math.imul(n ^ n >>> 13, 1274126177) >>> 0; return ((n ^ n >>> 16) >>> 0) / 4294967296;
    };
    const toWorld = points => points.map(p => ({ x: p.x * flip, z: p.z * flip }));
    const foundation = .50 + hash(0, 0, 1) * .10;
    const rim = forestInset185(world, .12);
    ringWall(stone, world, world, .035, foundation - .18, darkStone);
    ringWall(stone, world, rim, foundation - .18, foundation, mul(stoneBase, .83));
    polygonTop(stone, rim, foundation, mul(stoneBase, .85));
    if (typeof arenaWallAO162 === 'function') arenaWallAO162(root, world, foundation);
    const width = 8.7 + hash(0, 0, 3) * 1.1, depth = 7.1 + hash(0, 0, 4) * 1.1;
    const pads = (legacy?.pads || []).map(p => ({ ...p })), cells = forestCells185(ps, width, depth, seed);
    const roofs = [];
    for (const cell of cells) {
      const area = forestArea185(cell.points); if (area < .9) continue;
      const inFootprint = p => Arena160.inside(p, ps) || ps.some((a, i) => Arena160.segment(p, a, ps[(i + 1) % ps.length]) < 1e-5);
      if (!cell.points.every(inFootprint)) continue;
      const xs = cell.points.map(p => p.x), zs = cell.points.map(p => p.z);
      const minX = Math.min(...xs), maxX = Math.max(...xs), minZ = Math.min(...zs), maxZ = Math.max(...zs);
      if (Math.min(maxX - minX, maxZ - minZ) < .48) continue;
      // Low continuous courtyard paving preserves the complete collision
      // outline; vertical architecture is authored separately at its edge.
      const top=foundation+.012;
      const color=mul(stoneBase,.87+hash(cell.ix,cell.iz,6)*.055);
      const cellWorld=toWorld(cell.points),courseSeed=seed+cell.ix*37+cell.iz*19;
      const crown=forestInset185(cellWorld,.055);
      polygonTop(stone,crown,top,color);
      roofs.push({points:cellWorld,crown,top,seat:false,cell});
    }
    // Existing sanctuary instruments retain their authored seat heights, on
    // compact stepped architectural plinths rather than entire raised tiles.
    for(const pad of pads) {
      const px=pad.x*flip,pz=pad.z*flip;
      const seat=square(px,pz,pad.rx+.10,pad.rz+.10);
      if(!seat.every(p=>Arena160.inside(p,world)))continue;
      block(seat,foundation-.02,Math.max(foundation+.20,pad.h-.17),seed+47,mul(stoneBase,.88));
      block(forestInset185(seat,.045),Math.max(foundation+.20,pad.h-.17),pad.h,seed+48,stoneBase);
      roofs.push({points:seat,crown:seat,top:pad.h,seat:true});
    }
    const height = (x, z) => {
      let h = foundation;
      for (const roof of roofs) if (Arena160.inside({ x, z }, roof.points)) h = Math.max(h, roof.top);
      return h;
    };
    const clearance = (x, z) => Math.min(...world.map((a, i) => Arena160.segment({ x, z }, a, world[(i + 1) % world.length])));
    const footprintSafe = points => points.every((p,i) => Arena160.inside(p,world) && clearance(p.x,p.z)>.08 &&
      [.25,.5,.75].every(t=>Arena160.inside({x:p.x+(points[(i+1)%points.length].x-p.x)*t,z:p.z+(points[(i+1)%points.length].z-p.z)*t},world)));
    const awayFromPads = p => !pads.some(q=>Math.hypot(p.x*flip-q.x,p.z*flip-q.z)<Math.max(q.rx,q.rz)+2.1);
    const edgeCandidates=[];
    for(let i=0;i<world.length;i++) {
      const a=world[i],b=world[(i+1)%world.length],dx=b.x-a.x,dz=b.z-a.z,len=Math.hypot(dx,dz);
      if(len<2.8)continue;
      const ux=dx/len,uz=dz/len,nx=-uz,nz=ux;
      const pieces=Math.max(1,Math.ceil(len/6.0)),step=len/pieces;
      for(let k=0;k<pieces;k++) {
        const d=(k+.5)*step,cx=a.x+ux*d+nx*.93,cz=a.z+uz*d+nz*.93;
        const half=Math.max(.56,step*.5-.13),thick=.61;
        const rect=forestClean185([{x:cx-ux*half-nx*thick,z:cz-uz*half-nz*thick},{x:cx+ux*half-nx*thick,z:cz+uz*half-nz*thick},{x:cx+ux*half+nx*thick,z:cz+uz*half+nz*thick},{x:cx-ux*half+nx*thick,z:cz-uz*half+nz*thick}]);
        if(!footprintSafe(rect)||!awayFromPads({x:cx,z:cz}))continue;
        const h=foundation+2.10+Math.floor(hash(i,k,17)*3)*.22;
        const mid=foundation+(h-foundation)*.49;
        block(rect,foundation+.15,mid,seed+i+k,mul(stoneBase,.90));
        block(rect,mid+.035,h,seed+i+k+1,stoneBase);
        const cap=forestInset185(rect,.025);
        ringWall(stone,cap,cap,h-.025,h+.12,mul(stoneBase,1.02));
        polygonTop(stone,cap,h+.12,mul(stoneBase,1.06));
        stats.maxHeight=Math.max(stats.maxHeight,h+.12);
        if(k===0&&len>8)band(forestInset185(cap,.003),h+.015,.045);
        stats.wallSegments++;
        edgeCandidates.push({x:cx+nx*1.05,z:cz+nz*1.05,d:clearance(cx+nx*1.05,cz+nz*1.05)});
      }
    }
    const bounds=world.reduce((v,p)=>({minX:Math.min(v.minX,p.x),maxX:Math.max(v.maxX,p.x),minZ:Math.min(v.minZ,p.z),maxZ:Math.max(v.maxZ,p.z)}),{minX:Infinity,maxX:-Infinity,minZ:Infinity,maxZ:-Infinity});
    const candidates=[];
    for(let x=bounds.minX+1.8;x<bounds.maxX-1.8;x+=3.5) for(let z=bounds.minZ+1.8;z<bounds.maxZ-1.8;z+=3.5) {
      const p={x,z,d:clearance(x,z)};
      if(Arena160.inside(p,world)&&p.d>1.98&&awayFromPads(p))candidates.push(p);
    }
    const totalArea=forestArea185(world),wanted=totalArea>240?4:totalArea>120?3:totalArea>60?2:0;
    const placed=[];
    // Greedy separation follows the long axis of narrow courts and yields
    // opposed columns on wider ones, keeping an intentional colonnade rhythm.
    candidates.sort((a,b)=>b.d-a.d);
    while(placed.length<wanted&&candidates.length) {
      if(placed.length)candidates.sort((a,b)=>Math.min(...placed.map(p=>Math.hypot(b.x-p.x,b.z-p.z)))-Math.min(...placed.map(p=>Math.hypot(a.x-p.x,a.z-p.z))));
      const p=candidates.shift();
      if(placed.some(q=>Math.hypot(q.x-p.x,q.z-p.z)<5.5))continue;
      const footprint=square(p.x,p.z,1.39);
      if(!footprintSafe(footprint))continue;
      const y=foundation+.012;
      column(p.x,p.z,y,2.25+(placed.length%2)*.40+hash(placed.length,0,21)*.20,seed+35+placed.length*7);
      placed.push(p);
    }
    const altarCandidates=candidates.filter(p=>p.d>3.6&&placed.every(q=>Math.hypot(q.x-p.x,q.z-p.z)>5.2));
    if(totalArea>240&&altarCandidates.length&&hash(0,0,9)<.42) {
      const p=altarCandidates[0];
      if(footprintSafe(square(p.x,p.z,2.70,2.0)))altar(p.x,p.z,foundation+.012,seed+25);
    }
    stats.walls++; stats.wallRecords.push({ id: w.id, blocks: roofs.length, foundation, pads: pads.length, closedFootprint: true });
  }
  for (const [batch, role] of [[stone, 'stone'], [metal, 'metal'], [moss, 'moss'], [recess, 'recess']]) {
    if (!batch.p.length) continue;
    const material = forestMaterial185(role), mesh = batch.mesh(root, material, 'Forest185 / ' + role);
    mesh.castShadow = role !== 'moss' && (!mobile || role === 'stone'); mesh.receiveShadow = true;
    mesh.userData.forest185 = { decorativeOnly: true, grantsConcealment: false, collision: false };
    stats.drawCalls++; stats.triangles += batch.p.length / 9;
  }
  if (stats.walls) root.userData.forest185 = { ...(root.userData.forest185 || {}), ...stats };
  else delete root.userData.forest185;
  root.userData.wallDetails163 = { ...stats, geometryTriangles179: stats.triangles, revision179: FOREST185.revision };
  FOREST185.lastReport = stats;
  return root.userData.wallDetails163;
}

{
  const oldForestWalls185 = arenaWalls163;
  arenaWalls163 = function (root) {
    if (!forestEnabled185()) return oldForestWalls185(root);
    return forestWalls185(root);
  };
}
// VERDANT185_FOREST_END
