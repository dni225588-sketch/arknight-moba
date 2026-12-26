'use strict';
// Run the existing full geometry suite against the isolated sample, adding an
// independent check of every generated fleck vertex against gameplay data.
const fs=require('node:fs'),path=require('node:path'),Module=require('node:module'),assert=require('node:assert/strict');
const file=path.join(__dirname,'test-grass199-density.cjs');let wrapper=fs.readFileSync(file,'utf8');
const marker='const m=new Module(';assert.equal(wrapper.split(marker).length,2);
const more=String.raw`
const oldSource="source = require('../art-source/network199/grass-density.cjs').patchRuntime(fs.readFileSync(path.join(root, 'art-source/city187/grass188.js'), 'utf8'));";
const newSource="source = require('../art-source/sample202/grass-blend.cjs').patchRuntime(require('../art-source/network199/grass-density.cjs').patchRuntime(fs.readFileSync(path.join(root, 'art-source/city187/grass188.js'), 'utf8')));";
assert.equal(s.split(oldSource).length,2);s=s.replace(oldSource,newSource);
const triBoundary='  return {\n    poly(ps, y) {';
assert.equal(s.split(triBoundary).length,2);s=s.replace(triBoundary,'  return {\n    tri(a,b,c) { points.push(...a,...b,...c); },\n    poly(ps, y) {');
const here='profiles.pc = build(false);';assert.equal(s.split(here).length,2);
s=s.replace(here,here+String.raw\x60
check('sample adds only bounded flecks inside functional western brushes',()=>{
 const root=evaluate('GRASS188.active.root'),meta=root.userData.grassSoilSample202;
 assert(meta&&meta.renderOnly);assert.equal(meta.brushes.length,2);assert(meta.flecks>0&&meta.flecks<200);
 const pos=evaluate('GRASS188.floor.geometry').attributes.position,selected=meta.brushes.map(i=>config.map.brushes[i].points28);
 let vertices=0;
 for(let i=0;i<pos.count;i++)if(Math.abs(pos.getY(i)-.073)<.00001){
  const p={x:pos.getX(i),z:pos.getZ(i)};
  assert(selected.some(poly=>inside(p,poly)),'fleck outside actual brush');
  assert(config.solids.every(o=>Math.hypot(o.x-p.x,o.z-p.z)>=o.r),'fleck on collision solid');vertices++;
 }
 assert.equal(vertices,meta.flecks*3);assert.equal(root.children.length,2);
});\x60);
`;
wrapper=wrapper.replace(marker,more.replaceAll('\\x60','`')+marker);
const m=new Module(file,module);m.filename=file;m.paths=module.paths;m._compile(wrapper,file);
