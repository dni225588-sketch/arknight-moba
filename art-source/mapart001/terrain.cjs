'use strict';

const assert = require('node:assert/strict');

function mapArt001Sanctuary(map) {
  return map?.id === 'sanctuary-forest-185' && !!map.layout185;
}

function mapArt001Stone(ctx, points, fill, edge, width = .14) {
  ctx.beginPath();
  points.forEach(([x, z], index) => index ? ctx.lineTo(x, z) : ctx.moveTo(x, z));
  ctx.closePath();
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (edge) { ctx.lineWidth = width; ctx.strokeStyle = edge; ctx.stroke(); }
}

function mapArt001Rose(ctx, core, accent) {
  ctx.save(); ctx.translate(core.x, core.z);
  const disk = (radius, width, color) => {
    ctx.beginPath(); ctx.arc(0, 0, radius, 0, Math.PI * 2);
    ctx.strokeStyle = color; ctx.lineWidth = width; ctx.stroke();
  };
  disk(16.15, .72, '#82918c'); disk(16.64, .16, '#b7a17c'); disk(13.65, .28, '#acaaa0');
  for (let index = 0; index < 12; index++) {
    ctx.save(); ctx.rotate(index * Math.PI / 6);
    ctx.beginPath(); ctx.moveTo(0, 3.1); ctx.bezierCurveTo(1.2, 6.2, 3.4, 10, 0, 13.40);
    ctx.bezierCurveTo(-3.4, 10, -1.2, 6.2, 0, 3.1); ctx.closePath();
    ctx.fillStyle = index % 2 ? '#a5aca1' : accent; ctx.globalAlpha = .63; ctx.fill();
    ctx.globalAlpha = .90; ctx.strokeStyle = '#9c9176'; ctx.lineWidth = .16; ctx.stroke();
    mapArt001Stone(ctx, [[0, 13.8], [.48, 14.9], [0, 15.65], [-.48, 14.9]], '#b4a27c', null);
    ctx.restore();
  }
  ctx.restore();
}

function mapArt001Procession(ctx, map) {
  if (!mapArt001Sanctuary(map)) return;
  for (const surface of map.surfaces28.filter(surface => surface.kind === 'base')) {
    const blue = surface.points.reduce((sum, point) => sum + point.x + point.z, 0) < 0;
    const core = blue ? map.allyBase : map.enemyBase;
    const accent = blue ? '#839f9e' : '#ab9389';
    ctx.save(); ctx.beginPath(); surface.points.forEach((point, index) => index ? ctx.lineTo(point.x, point.z) : ctx.moveTo(point.x, point.z)); ctx.closePath(); ctx.clip();
    ctx.save(); ctx.translate(core.x, core.z); ctx.rotate(Math.PI / 4);
    for (let row = -6; row <= 6; row++) for (let column = -6; column <= 6; column++) {
      const x = column * 8, z = row * 8;
      if (x * x + z * z < 16.8 * 16.8) continue;
      ctx.save(); ctx.translate(x, z);
      for (let corner = 0; corner < 4; corner++) {
        ctx.rotate(Math.PI * .5);
        mapArt001Stone(ctx, [[.13, .13], [1.48, .13], [.13, 1.48]], (row + column) % 2 ? '#a6aba1' : accent, null);
      }
      mapArt001Stone(ctx, [[0, -.6], [.6, 0], [0, .6], [-.6, 0]], '#bda980', '#a49c82', .1);
      ctx.restore();
    }
    ctx.restore(); mapArt001Rose(ctx, core, accent); ctx.restore();
  }
  for (const lane of map.lanes) {
    const surface = map.surfaces28.find(row => row.kind === 'road' && row.layout185?.lane === lane.id);
    if (!surface) continue;
    ctx.save(); ctx.beginPath(); surface.points.forEach((point, index) => index ? ctx.lineTo(point.x, point.z) : ctx.moveTo(point.x, point.z)); ctx.closePath(); ctx.clip();
    const half = map.laneW * .5, mid = lane.id === 'mid', top = lane.id === 'top';
    const accent = mid ? '#9e8965' : top ? '#879a96' : '#8f96a0';
    for (const segment of cityLaneDomains187(lane, map.halfX, map.laneW).segments) {
      if (segment.corridor.length < 3) continue;
      ctx.save(); ctx.beginPath(); segment.corridor.forEach((point, index) => index ? ctx.lineTo(point.x, point.z) : ctx.moveTo(point.x, point.z)); ctx.closePath(); ctx.clip();
      ctx.translate(segment.a.x, segment.a.z); ctx.rotate(segment.yaw);
      for (const sign of [-1, 1]) {
        ctx.save(); ctx.scale(1, sign);
        ctx.fillStyle = '#8b9694'; ctx.fillRect(-10, half - 1.65, segment.length + 20, .72);
        ctx.fillStyle = '#bdb49b'; ctx.fillRect(-10, half - 1.48, segment.length + 20, .17);
        const spacing = mid ? 7.2 : top ? 9.6 : 8.4;
        for (let x = -(segment.station % spacing) - spacing; x < segment.length + spacing; x += spacing) {
          ctx.save(); ctx.translate(x, half - 1.28);
          if (mid) mapArt001Stone(ctx, [[-2.1, 0], [0, -.92], [2.1, 0], [0, .56]], '#b9ad8b', '#8d8978', .13);
          else if (top) mapArt001Stone(ctx, [[-1.5, .16], [-.84, -.68], [1.5, -.68], [.84, .16]], accent, null);
          else {
            for (const offset of [-.54, .54]) mapArt001Stone(ctx, [[offset-.6, .06], [offset, -.68], [offset+.35, -.68], [offset-.24, .06]], accent, null);
          }
          ctx.restore();
        }
        ctx.restore();
      }
      ctx.restore();
    }
    ctx.restore();
  }
}

function mapArt001Cloister(ctx, map) {
  const tile = document.createElement('canvas'); tile.width = tile.height = 256;
  const face = tile.getContext('2d');
  face.fillStyle = '#77877d'; face.fillRect(0, 0, 256, 256);
  const colors = ['#b4b8a9', '#aeb8ae', '#b6b9ad', '#a8b3a9'];
  for (let row = 0; row < 4; row++) for (let column = 0; column < 4; column++) {
    const seed = (row * 71 + column * 29 + row * column * 13) % 79;
    face.save(); face.translate(column * 64, row * 64);
    const outline = [[10, 1], [54, 1], [63, 10], [63, 54], [54, 63], [10, 63], [1, 54], [1, 10]];
    mapArt001Stone(face, outline, colors[seed % 4], '#9ca69a', .95);
    face.save(); face.clip(); face.globalCompositeOperation = 'multiply'; face.globalAlpha = .32;
    face.drawImage(SANCTUARY183.slab.image, 79 + seed * 4, 97 + seed * 3, 200, 200, 0, 0, 64, 64); face.restore();
    face.beginPath(); face.moveTo(2, 51); face.lineTo(2, 10); face.lineTo(10, 2); face.lineTo(52, 2);
    face.strokeStyle = '#c1c5b6'; face.lineWidth = .9; face.stroke();
    if (seed % 5 === 1) {
      face.beginPath(); face.moveTo(36, 1); face.lineTo(34, 8); face.lineTo(38, 14); face.lineTo(36, 23);
      face.strokeStyle = '#98a498'; face.lineWidth = .85; face.stroke();
    }
    face.restore();
  }
  for (let row = 0; row <= 4; row++) for (let column = 0; column <= 4; column++) {
    face.save(); face.translate(column * 64, row * 64);
    mapArt001Stone(face, [[0, -9.5], [9.5, 0], [0, 9.5], [-9.5, 0]], (row + column) % 2 ? '#81938b' : '#929984', '#a1aa99', .8);
    face.restore();
  }
  const size = 18.0, extent = (map.halfX + map.halfZ) * (256 / size);
  ctx.save(); ctx.rotate(Math.PI / 7); ctx.scale(size / 256, size / 256);
  ctx.globalAlpha = .77; ctx.fillStyle = ctx.createPattern(tile, 'repeat'); ctx.fillRect(-extent, -extent, extent * 2, extent * 2); ctx.restore();
}

function mapArt001Gardens(ctx, map) {
  if (!mapArt001Sanctuary(map)) return;
  mapArt001Cloister(ctx, map);
  for (const camp of map.camps || []) {
    ctx.save(); ctx.translate(camp.x, camp.z);
    ctx.rotate((camp.team === 'E' ? Math.PI : 0) + Math.PI * .25);
    const bed = ctx.createRadialGradient(0, 0, 1, 0, 0, 11);
    bed.addColorStop(0, 'rgba(109,129,109,.68)'); bed.addColorStop(.60, 'rgba(128,140,123,.55)'); bed.addColorStop(1, 'rgba(143,147,132,0)');
    ctx.fillStyle = bed; ctx.fillRect(-11, -11, 22, 22);
    const accent = camp.kind === 'red' ? '#a08a76' : camp.kind === 'blue' ? '#739592' : '#859387';
    for (const sign of [-1, 1]) {
      ctx.save(); ctx.scale(sign, 1); ctx.globalAlpha = .83;
      for (let course = 0; course < 4; course++) {
        const x = course * .82, z = course * 1.9;
        mapArt001Stone(ctx, [[2.18+x, -6.8+z], [3.13+x, -6.8+z], [3.94+x, -5.04+z], [2.99+x, -5.04+z]], course % 2 ? '#b6b7a6' : accent, '#879388', .12);
      }
      ctx.restore();
    }
    ctx.restore();
  }
}

function operations() {
  const pairs = [];
  const replace = (before, after) => pairs.push([before, after]);
  const helpers = [mapArt001Sanctuary, mapArt001Stone, mapArt001Rose, mapArt001Procession, mapArt001Cloister, mapArt001Gardens].map(fn => fn.toString()).join('\n');
  replace('function cityMaskPaving188(ctx, map, side) {', helpers + '\nfunction cityMaskPaving188(ctx, map, side) {');
  const mark = '  const ring = (core, radius, width, colour)';
  replace(mark, '  mapArt001Procession(ctx, map);\n' + mark);
  const ground = '  const white = cityNativeStamp187(\'S_playground_Low_356\')';
  replace(ground, '  mapArt001Gardens(ctx, map);\n' + ground);
  const tile = 'const colour = edge ? [.58 + variation, .65 + variation, .70 + variation] : [.88 + variation, .94 + variation, .98 + variation];';
  replace(tile, `const colour = mapArt001Sanctuary(MAP) ? edge ? [.52 + variation,.61 + variation,.59 + variation] : r.lane === 'base' ? [.94 + variation,.88 + variation,.77 + variation] : r.lane === 'mid' ? [.97 + variation,.91 + variation,.79 + variation] : r.lane === 'top' ? [.84 + variation,.89 + variation,.83 + variation] : [.81 + variation,.86 + variation,.88 + variation] : ${tile.slice(14)}`);
  const palette = 'Object.entries(VERDANT_WATER184.palette)';
  replace(palette, "Object.entries(mapArt001Sanctuary(MAP) ? {shallow:'#729b8c',middle:'#326f72',deep:'#214e59',foam:'#b7d1c2',silt:'#596f58',sky:'#699899'} : VERDANT_WATER184.palette)");
  const waterMaterial = '  material.name = \'Verdant184 / clear jade shallows\';';
  replace(waterMaterial, waterMaterial + '\n  const sanctuaryReach001 = mapArt001Sanctuary(MAP);');
  const water = 'waterColor184=mix(waterColor184,verdantFoam184,waterFoam184);';
  replace(water, water + '\n${sanctuaryReach001 ? `float channel001 = abs(waterDistance184 - (.87 + .51 * waterNoiseB184));\nfloat seam001 = (1.0-smoothstep(.03,.26,channel001))*smoothstep(.43,.69,waterNoiseA184);\nfloat glint001 = waterCurveA184 * smoothstep(.48,.63,waterNoiseB184);\nwaterColor184=mix(waterColor184,verdantFoam184,(seam001*.13+glint001*.079)*(1.0-waterField184.g));` : ""}');
  replace("material.customProgramCacheKey = () => 'verdant184-jade-water-fine-refraction-v3';", "material.customProgramCacheKey = () => sanctuaryReach001 ? 'mapart001-verdigris-channel' : 'verdant184-jade-water-fine-refraction-v3';");
  return pairs;
}

function rewrite(text, undo) {
  const pairs = operations();
  if (undo) pairs.reverse();
  for (const pair of pairs) {
    const [before, after] = undo ? pair.reverse() : pair;
    assert.equal(text.split(before).length, 2, 'Unique map-art terrain anchor required: ' + before.slice(0, 100));
    text = text.replace(before, () => after);
  }
  return text;
}

module.exports = {transform: text => rewrite(text, false), strip: text => rewrite(text, true)};
