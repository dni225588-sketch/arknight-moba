'use strict';
// Isolated sample only; no geometry outside the existing functional brush.
const assert=require('node:assert/strict'),vm=require('node:vm');
const MARK='/* WEST_GRASS_SOIL_SAMPLE202 */',BEGIN='// GRASS188_BEGIN',END='// GRASS188_END';
function once(s,a,b,label){assert.equal(s.split(a).length,2,'Unique '+label+' required');return s.replace(a,b);}
const ORIGINAL="for (const b of polygons) shade.poly(b.points, .072, [1, 1, 1]);";
const SAMPLE=`${MARK}
    // Select the actual western red camp; never touch the legacy map.
    const westRed = MAP.id === 'sanctuary-forest-185' ? (MAP.camps || []).filter(c => c.kind === 'red').sort((a,b)=>a.x-b.x)[0] : null;
    const selected = new Set();
    for (let i=0;i<polygons.length;i++) {
      const b=polygons[i], p=b.points, center=p.reduce((s,q)=>({x:s.x+q.x/p.length,z:s.z+q.z/p.length}),{x:0,z:0});
      const sample=!!westRed && Math.hypot(center.x-westRed.x,center.z-westRed.z)<23;
      if(sample)selected.add(i);
      shade.poly(p,.072,sample?[1.15,.72,.48]:[1,1,1]);
      // Two clipped tonal washes deepen contact without increasing draw calls.
      // Each layer uses the same true gameplay polygon and no depth writes.
      if(sample){shade.poly(p,.0735,[1.12,.70,.44]);shade.poly(p,.074,[1.08,.69,.42]);}
    }
    // Reuse the same transparent footprint batch. Existing spot centers are
    // >= .30 WU inside the true polygon and clear of solid obstacle centers.
    // Tiny triangular flecks have <= .13 WU radius, no new interaction area.
    let sampleFlecks=0;
    for(let i=0;i<plan.spots.length;i++){
      const p=plan.spots[i];if(!selected.has(p.brush)||i%3)continue;
      const a=Math.sin(p.x*2.1+p.z*.9)*Math.PI,r=.065+.055*(.5+.5*Math.sin(p.x+p.z*1.7));
      const point=(offset,scale)=>[p.x+Math.cos(a+offset)*r*scale,.073,p.z+Math.sin(a+offset)*r*scale];
      shade.tri(point(0,1),point(2.3,.9),point(4.2,.7),[.50,.49,.32]);sampleFlecks++;
    }
    root.userData.grassSoilSample202={brushes:[...selected],flecks:sampleFlecks,renderOnly:true};`;
function patchRuntime(source){const a=source.indexOf(BEGIN),b=source.indexOf(END,a);assert(a>=0&&b>a&&source.indexOf(BEGIN,a+1)<0,'Unique grass block required');let block=source.slice(a,b);if(block.includes(MARK))return source;
 block=once(block,"opacity: .11, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetUnits: -2","opacity: .11, vertexColors: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetUnits: -2",'footprint colors');
 block=once(block,ORIGINAL,SAMPLE,'footprint polygon');const result=source.slice(0,a)+block+source.slice(b);new vm.Script(result);return result;}
module.exports={patchRuntime,MARK,BEGIN,END};
