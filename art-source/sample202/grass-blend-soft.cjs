'use strict';
// Local visual exploration only. Geometry is triangulated from the exact
// existing functional brush polygon; no collision or vision is changed.
const assert=require('node:assert/strict'),vm=require('node:vm');
const MARK='/* WEST_GRASS_FEATHER_SAMPLE202 */',BEGIN='// GRASS188_BEGIN',END='// GRASS188_END';
function once(s,a,b,label){assert.equal(s.split(a).length,2,'Unique '+label+' required');return s.replace(a,b);}
const ORIGINAL="for (const b of polygons) shade.poly(b.points, .072, [1, 1, 1]);";
const SAMPLE=`${MARK}
    const alpha202 = new Map(), west202 = MAP.id === 'sanctuary-forest-185' ? (MAP.camps || []).filter(c => c.kind === 'red').sort((a,b)=>a.x-b.x)[0] : null;
    let brushCount202=0, triangles202=0;
    const segmentDistance202=(p,ps)=>Math.min(...ps.map((a,i)=>Arena160.segment(p,a,ps[(i+1)%ps.length])));
    for(const b of polygons){
      const ps=b.points,center=ps.reduce((s,q)=>({x:s.x+q.x/ps.length,z:s.z+q.z/ps.length}),{x:0,z:0});
      shade.poly(ps,.072,[1,1,1]);
      if(!west202||Math.hypot(center.x-west202.x,center.z-west202.z)>=14)continue;
      brushCount202++;
      // Refine only within triangles created by the true polygon triangulator.
      // This gives a feathered interior without ever painting outside the brush.
      const g=new THREE.ShapeGeometry(new THREE.Shape(ps.map(p=>new THREE.Vector2(p.x,-p.z)))), pos=g.attributes.position, idx=g.index;
      const point=k=>({x:pos.getX(k),z:-pos.getY(k)});
      for(let t=0;t<(idx?idx.count:pos.count);t+=3){
        const a=point(idx?idx.getX(t):t),c=point(idx?idx.getX(t+1):t+1),d=point(idx?idx.getX(t+2):t+2);
        const size=Math.max(Math.hypot(a.x-c.x,a.z-c.z),Math.hypot(c.x-d.x,c.z-d.z),Math.hypot(d.x-a.x,d.z-a.z));
        const n=Math.max(2,Math.min(8,Math.ceil(size/1.1))),at=(i,j)=>({x:a.x+(c.x-a.x)*i/n+(d.x-a.x)*j/n,z:a.z+(c.z-a.z)*i/n+(d.z-a.z)*j/n});
        const emit=(p,q,r)=>{
          const first=shade.p.length/3,vertices=[p,q,r];
          shade.tri(...vertices.map(v=>[v.x,.074,v.z]),[1.04,.76,.50]);
          vertices.forEach((v,i)=>{
            const edge=segmentDistance202(v,ps),fade=Math.max(0,Math.min(1,edge/.8));
            const variation=.84+.16*(.5+.5*Math.sin(v.x*1.1+v.z*1.4));
            alpha202.set(first+i,.66*fade*variation);
          });triangles202++;
        };
        for(let i=0;i<n;i++)for(let j=0;j<n-i;j++){
          emit(at(i,j),at(i+1,j),at(i,j+1));
          if(i+j<n-1)emit(at(i+1,j),at(i+1,j+1),at(i,j+1));
        }
      }g.dispose();
    }
    root.userData.grassFeather202={brushCount:brushCount202,triangles:triangles202,renderOnly:true};`;
const AFTER="const floor = shade.mesh(holder, shared.floorMaterial, 'Functional concealment / ground footprint 188');";
const ADD=AFTER+`
    if(floor){
      // alpha=.11/.45 preserves old footprint opacity outside the sample.
      const g=floor.geometry, rgb=g.getAttribute('color'),rgba=new Float32Array(rgb.count*4);
      for(let i=0;i<rgb.count;i++){
        rgba[i*4]=rgb.getX(i);rgba[i*4+1]=rgb.getY(i);rgba[i*4+2]=rgb.getZ(i);
        rgba[i*4+3]=alpha202.has(i)?alpha202.get(i):(.11/.45);
      }g.setAttribute('color',new THREE.Float32BufferAttribute(rgba,4));
    }`;
function patchRuntime(source){const a=source.indexOf(BEGIN),b=source.indexOf(END,a);assert(a>=0&&b>a&&source.indexOf(BEGIN,a+1)<0,'Unique grass block required');let block=source.slice(a,b);if(block.includes(MARK))return source;
 block=once(block,'opacity: .11, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetUnits: -2','opacity: .45, vertexColors: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetUnits: -2','footprint vertex alpha');
 block=once(block,ORIGINAL,SAMPLE,'footprint polygon');block=once(block,AFTER,ADD,'geometry alpha attribute');const result=source.slice(0,a)+block+source.slice(b);new vm.Script(result);return result;}
module.exports={patchRuntime,MARK,BEGIN,END};
