'use strict';
// Three short test sections on a single wall, with the same conservative bound.
// Retains large turns and the authoritative collision polygon unchanged.
const assert=require('node:assert/strict'),vm=require('node:vm'),base=require('./edge-diagonal-experiment.cjs');
const MARK='/* EDGE_DIAGONAL_MULTI_EXPERIMENT */';
function patchRuntime(source){
 if(source.includes(MARK))return source;
 let s=base.patchRuntime(source),a=s.indexOf('      if(ps.length!==46||'),b=s.indexOf('      const distance=(p,poly)=>',a);assert(a>=0&&b>a);
 const replacement=`      ${MARK}
      if(ps.length!==46||Math.abs(ps[4].x+66.97082108)>.0001||Math.abs(ps[32].x+82.48597259)>.0001)throw Error('Unexpected sample polygon; do not reshape');
      const ranges=[[4,10],[32,37],[38,42]],output=[];let cursor=0;
      for(const [start,end] of ranges){
        output.push(...ps.slice(cursor,start+1));const a=ps[start],b=ps[end],dx=b.x-a.x,dz=b.z-a.z,len=Math.hypot(dx,dz),nx=-dz/len,nz=dx/len;
        const offsets=ps.slice(start,end+1).map(p=>(p.x-a.x)*nx+(p.z-a.z)*nz),shift=(Math.min(...offsets)+Math.max(...offsets))/2,h=.20;
        output.push({x:a.x+nx*shift+dx/len*h,z:a.z+nz*shift+dz/len*h},{x:b.x+nx*shift-dx/len*h,z:b.z+nz*shift-dz/len*h});cursor=end;
      }
      output.push(...ps.slice(cursor));diagonal199=output;
`;
 s=s.slice(0,a)+replacement+s.slice(b);s=s.replace('segment:[4,10]','segment:[[4,10],[32,37],[38,42]]');new vm.Script(s);return s;
}
module.exports={patchRuntime,MARK};
