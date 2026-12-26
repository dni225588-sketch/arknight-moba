'use strict';
const assert = require('node:assert/strict');

function mapArt001BuildToe(outer, inner, foundation, batch) {
  const expected = forestArea185(outer) - forestArea185(inner);
  const points = [...outer, ...inner];
  const faces = THREE.ShapeUtils.triangulateShape(outer.map(p => new THREE.Vector2(p.x, p.z)), [inner.map(p => new THREE.Vector2(p.x, p.z))]);
  const cross = (a, b, c) => (b.x-a.x)*(c.z-a.z)-(b.z-a.z)*(c.x-a.x);
  const actual = faces.reduce((sum, [a,b,c]) => sum+Math.abs(cross(points[a],points[b],points[c]))*.5, 0);
  if (expected < .002 || Math.abs(expected-actual) > Math.max(.002, expected*.00001)) return {applied:false, reason:'unseparated-contours',expected,actual};
  const distance = (p, ring) => {
    let best = Infinity;
    for (let index = 0; index < ring.length; index++) best = Math.min(best,Arena160.segment(p,ring[index],ring[(index+1)%ring.length]));
    return best;
  };
  let widest = 0;
  for (let index = 0; index < outer.length; index++) {
    const a = outer[index], b = outer[(index+1)%outer.length], count = Math.ceil(Math.hypot(b.x-a.x,b.z-a.z)/.22);
    for (let step=0;step<count;step++) widest=Math.max(widest,distance({x:a.x+(b.x-a.x)*step/count,z:a.z+(b.z-a.z)*step/count},inner));
  }
  const start = batch.positions.length / 3;
  points.forEach((p,index)=>{
    const crest = index >= outer.length;
    batch.positions.push(p.x,crest ? foundation : .043,p.z);
    batch.colors.push(...(crest ? [.40,.38,.31,.98] : [.32,.35,.30,.10]));
  });
  for (const [a,b,c] of faces) {
    if (cross(points[a],points[b],points[c]) > 0) batch.indices.push(start+a,start+c,start+b);
    else batch.indices.push(start+a,start+b,start+c);
  }
  return {applied:true,originalContactPoints:outer.length,crestPoints:inner.length,triangles:faces.length,surfaceArea:actual,
    maxSampledCrestSetback:widest,crestSetbackUpperBound:widest+.11,outerContactDeviation:0};
}

function mapArt001AttachToe(root, batch) {
  if (!batch.indices.length) return;
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(batch.positions,3));
  geometry.setAttribute('color',new THREE.Float32BufferAttribute(batch.colors,4));
  geometry.setIndex(batch.indices); geometry.computeVertexNormals(); geometry.computeBoundingSphere();
  const material = new THREE.MeshLambertMaterial({vertexColors:true,transparent:true,depthWrite:false});
  material.name='Sanctuary / dressed limestone contact bevel';
  const mesh = new THREE.Mesh(geometry,material); mesh.name='Sanctuary / tapered wall foot';
  mesh.receiveShadow=true; mesh.castShadow=false; mesh.renderOrder=-20;
  mesh.userData.arkOwned=true; root.add(mesh);
}

function operations() {
  const mark = 'function churchWalls186(root) {';
  const start = '  const mobile = typeof forestMobile185';
  const outline = '    sides(ps, .035, foundation);\n    for (const cell of forestCells185(ps, 2.4, 2.4, seed)) {';
  const cap = '    report.walls.push({ id: w.id, foundation, closedFootprint: true, originalPoints: ps.length,';
  const finish = "  mesh(native, 'native'); mesh(footing, 'foundation');";
  return [[mark, mapArt001BuildToe.toString()+'\n'+mapArt001AttachToe.toString()+'\n'+mark],
    [start, '  const wallToes001 = {positions:[],colors:[],indices:[]};\n'+start],
    [outline,`    const wallFoot001 = MAP.id === 'sanctuary-forest-185' && !!MAP.layout185 ? mapArt001BuildToe(ps, edge, foundation, wallToes001) : null;
    if (!wallFoot001?.applied) sides(ps, .035, foundation);
    for (const cell of forestCells185(wallFoot001?.applied ? edge : ps, 2.4, 2.4, seed)) {`],
    [cap, cap+' ...(wallFoot001 ? {wallFoot001} : {}),'],
    [finish,finish+'\n  mapArt001AttachToe(root,wallToes001);']];
}

function rewrite(text, undo) {
  const pairs = operations();
  if (undo) pairs.reverse();
  for(const pair of pairs) {
    const [before,after]=undo?pair.reverse():pair;
    assert.equal(text.split(before).length,2,'Unique church wall seam required: '+before.slice(0,65));
    text=text.replace(before,()=>after);
  }
  return text;
}
module.exports={transform:text=>rewrite(text,false),strip:text=>rewrite(text,true)};
