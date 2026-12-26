'use strict';
// Local sample only. One short staircase is replaced by a bounded-error line.
// Authoritative collision stays unchanged; error in both directions is audited.
const assert=require('node:assert/strict'),vm=require('node:vm');
const BEGIN='// CHURCH186_WALLS_BEGIN',END='// CHURCH186_WALLS_END',MARK='/* EDGE_DIAGONAL_EXPERIMENT */';
const old='    sides(ps, .035, foundation);';
const next=`    ${MARK}
    let diagonal199=ps;
    if(w.id==='sr-wall-035'){
      if(ps.length!==46||Math.abs(ps[4].x+66.97082108)>.0001||Math.abs(ps[10].x+61.79910391)>.0001)throw Error('Unexpected sample polygon; do not reshape');
      const a=ps[4],b=ps[10],dx=b.x-a.x,dz=b.z-a.z,len=Math.hypot(dx,dz),nx=-dz/len,nz=dx/len;
      const offsets=ps.slice(4,11).map(p=>(p.x-a.x)*nx+(p.z-a.z)*nz),shift=(Math.min(...offsets)+Math.max(...offsets))/2;
      const h=.20,p={x:a.x+nx*shift+dx/len*h,z:a.z+nz*shift+dz/len*h},q={x:b.x+nx*shift-dx/len*h,z:b.z+nz*shift-dz/len*h};
      diagonal199=[...ps.slice(0,5),p,q,...ps.slice(10)];
      const distance=(p,poly)=>Math.min(...poly.map((a,i)=>Arena160.segment(p,a,poly[(i+1)%poly.length])));
      const maxBoundary=(from,to)=>{let max=0;for(let i=0;i<from.length;i++){const p=from[i],q=from[(i+1)%from.length],steps=Math.max(1,Math.ceil(Math.hypot(q.x-p.x,q.z-p.z)/.025));for(let k=0;k<=steps;k++)max=Math.max(max,distance({x:p.x+(q.x-p.x)*k/steps,z:p.z+(q.z-p.z)*k/steps},to));}return max;};
      const maxOriginal=maxBoundary(ps,diagonal199),maxNew=maxBoundary(diagonal199,ps);
      const orient=(a,b,c)=>(b.x-a.x)*(c.z-a.z)-(b.z-a.z)*(c.x-a.x);
      for(let i=0;i<diagonal199.length;i++)for(let j=i+1;j<diagonal199.length;j++){
        if(j===i+1||i===0&&j===diagonal199.length-1)continue;
        const a=diagonal199[i],b=diagonal199[(i+1)%diagonal199.length],c=diagonal199[j],d=diagonal199[(j+1)%diagonal199.length];
        if(orient(a,b,c)*orient(a,b,d)<-1e-10&&orient(c,d,a)*orient(c,d,b)<-1e-10)throw Error('sample polygon self-intersects');
      }
      if(maxOriginal>.417||maxNew>.417)throw Error('Edge diagonal error bound exceeded: '+maxOriginal+'/'+maxNew);
      report.edgeDiagonalExperiment={wallId:w.id,segment:[4,10],maxOriginal,maxNew,original:ps.length,smoothed:diagonal199.length,collisionChanged:false,previewOnly:true};
    }
    sides(diagonal199, .035, foundation);`;
function patchRuntime(source){const a=source.indexOf(BEGIN),b=source.indexOf(END,a);assert(a>=0&&b>a&&source.indexOf(BEGIN,a+1)<0);let block=source.slice(a,b);if(block.includes(MARK))return source;assert.equal(block.split(old).length,2);block=block.replace(old,next);const top='    for (const cell of forestCells185(ps, 2.4, 2.4, seed)) {';assert.equal(block.split(top).length,2);block=block.replace(top,'    for (const cell of forestCells185(diagonal199, 2.4, 2.4, seed)) {');const out=source.slice(0,a)+block+source.slice(b);new vm.Script(out);return out;}
module.exports={patchRuntime,BEGIN,END,MARK};
