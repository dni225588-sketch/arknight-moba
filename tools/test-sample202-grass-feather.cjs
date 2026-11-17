'use strict';
// Real Three geometry + full existing density suite, with selected-sample
// bounds/alpha and unmodified-footprint checks. No production file is changed.
const fs=require('node:fs'),path=require('node:path'),Module=require('node:module'),assert=require('node:assert/strict');
const file=path.join(__dirname,'test-grass199-density.cjs');let wrapper=fs.readFileSync(file,'utf8');
const marker='const m=new Module(';assert.equal(wrapper.split(marker).length,2);
const more=String.raw`
const oldSource="source = require('../art-source/network199/grass-density.cjs').patchRuntime(fs.readFileSync(path.join(root, 'art-source/city187/grass188.js'), 'utf8'));";
const newSource="source = require('../art-source/sample202/grass-blend-soft.cjs').patchRuntime(require('../art-source/network199/grass-density.cjs').patchRuntime(fs.readFileSync(path.join(root, 'art-source/city187/grass188.js'), 'utf8')));";
assert.equal(s.split(oldSource).length,2);s=s.replace(oldSource,newSource);
const batchA=s.indexOf('function arenaBatch161() {'),batchB=s.indexOf('const mapDecor =',batchA);assert(batchA>=0&&batchB>batchA);
const batch=String.raw\x60function arenaBatch161(){
 const b={p:[],c:[],u:[]};
 b.tri=(a,d,e,col)=>{for(const v of [a,d,e]){b.p.push(...v);b.c.push(...col);b.u.push(v[0]/8,-v[2]/8);}};
 b.poly=(ps,y,col)=>{const g=new THREE.ShapeGeometry(new THREE.Shape(ps.map(p=>new THREE.Vector2(p.x,-p.z)))),p=g.attributes.position,idx=g.index;for(let i=0;i<(idx?idx.count:p.count);i+=3){const get=j=>{const k=idx?idx.getX(i+j):i+j;return[p.getX(k),y,-p.getY(k)];};b.tri(get(0),get(1),get(2),col);}g.dispose();};
 b.mesh=(parent,mat,name)=>{if(!b.p.length)return null;const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(b.p,3));g.setAttribute('color',new THREE.Float32BufferAttribute(b.c,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(b.u,2));g.computeBoundingSphere();const m=new THREE.Mesh(g,mat);m.name=name;parent.add(m);return m;};return b;
}
\x60;
s=s.slice(0,batchA)+batch+s.slice(batchB);
const here='profiles.pc = build(false);';assert.equal(s.split(here).length,2);
s=s.replace(here,here+String.raw\x60
check('feather overlay is within exact western brush and retains old footprint opacity',()=>{
 const root=evaluate('GRASS188.active.root'),meta=root.userData.grassFeather202;assert(meta&&meta.renderOnly);assert.equal(meta.brushCount,1);assert(meta.triangles>0&&meta.triangles<5000);
 const geo=evaluate('GRASS188.floor.geometry'),pos=geo.attributes.position,col=geo.attributes.color,poly=config.map.brushes.find(b=>b.id==='sr-grass-018').points28;assert.equal(col.itemSize,4);assert.equal(root.children.length,2);
 let vertices=0,base=0,minAlpha=1,maxAlpha=0;
 for(let i=0;i<pos.count;i++){
  const alpha=col.getW(i);assert(alpha>=0&&alpha<=.66);
  if(Math.abs(pos.getY(i)-.074)<.00001){const p={x:pos.getX(i),z:pos.getZ(i)},edge=Math.min(...poly.map((a,j)=>segment(p,a,poly[(j+1)%poly.length])));
    assert(inside(p,poly)||edge<.0001,'overlay vertex outside actual brush');vertices++;minAlpha=Math.min(minAlpha,alpha);maxAlpha=Math.max(maxAlpha,alpha);
  }else{assert(Math.abs(alpha*.45-.11)<.00001);base++;}
 }
 assert.equal(vertices,meta.triangles*3);assert(base>0&&minAlpha<.001&&maxAlpha>.2);
 console.log(JSON.stringify({sampleBrushes:meta.brushCount,addedTriangles:meta.triangles,minAlpha,maxAlpha,oldFootprintVertices:base}));
});\x60);
`;
wrapper=wrapper.replace(marker,more.replaceAll('\\x60','`')+marker);
const m=new Module(file,module);m.filename=file;m.paths=module.paths;m._compile(wrapper,file);
