'use strict';
// Isolated geometry-only proof: shorten convex stair corners by at most .43 WU.
// It deliberately does not change actual collision; assess that bounded visual
// inset before considering installation. Only one test wall is modified.
const assert=require('node:assert/strict'),vm=require('node:vm');
const BEGIN='// CHURCH186_WALLS_BEGIN',END='// CHURCH186_WALLS_END',MARK='/* EDGE_ROUND_EXPERIMENT */';
const old='    sides(ps, .035, foundation);';
const next=`    ${MARK}
    let rounded199=ps;
    if(w.id==='sr-wall-035'){
      const contained=p=>Arena160.inside(p,ps)||ps.some((a,i)=>Arena160.segment(p,a,ps[(i+1)%ps.length])<1e-7);
      const out=[];let trimmed=0;
      for(let i=0;i<ps.length;i++){
        const a=ps[(i+ps.length-1)%ps.length],v=ps[i],b=ps[(i+1)%ps.length],la=Math.hypot(a.x-v.x,a.z-v.z),lb=Math.hypot(b.x-v.x,b.z-v.z);
        if(la<1e-5||lb<1e-5){out.push(v);continue;}
        const cross=(a.x-v.x)*(b.z-v.z)-(a.z-v.z)*(b.x-v.x);
        if(Math.abs(cross)<1e-6){out.push(v);continue;}
        const d=Math.min(.43,la/3,lb/3),p={x:v.x+(a.x-v.x)*d/la,z:v.z+(a.z-v.z)*d/la},q={x:v.x+(b.x-v.x)*d/lb,z:v.z+(b.z-v.z)*d/lb};
        if([.125,.25,.375,.5,.625,.75,.875].every(t=>contained({x:p.x+(q.x-p.x)*t,z:p.z+(q.z-p.z)*t}))){out.push(p,q);trimmed++;}else out.push(v);
      }
      rounded199=out;
      const distance=(p,poly)=>Math.min(...poly.map((a,i)=>Arena160.segment(p,a,poly[(i+1)%poly.length])));
      const maxBoundary=(from,to)=>{let max=0;for(let i=0;i<from.length;i++){const p=from[i],q=from[(i+1)%from.length],steps=Math.max(1,Math.ceil(Math.hypot(q.x-p.x,q.z-p.z)/.05));for(let k=0;k<=steps;k++)max=Math.max(max,distance({x:p.x+(q.x-p.x)*k/steps,z:p.z+(q.z-p.z)*k/steps},to));}return max;};
      const maxOriginal=maxBoundary(ps,rounded199),maxNew=maxBoundary(rounded199,ps);
      if(maxOriginal>.43+1e-6||maxNew>.43+1e-6)throw Error('Edge bevel error bound exceeded');
      report.edgeRoundExperiment={wallId:w.id,trimmed,maxOriginal,maxNew,original:ps.length,rounded:rounded199.length,collisionChanged:false,previewOnly:true};
    }
    sides(rounded199, .035, foundation);`;
function patchRuntime(source){const a=source.indexOf(BEGIN),b=source.indexOf(END,a);assert(a>=0&&b>a&&source.indexOf(BEGIN,a+1)<0);let block=source.slice(a,b);if(block.includes(MARK))return source;assert.equal(block.split(old).length,2,'unexpected boundary');block=block.replace(old,next);const top='    for (const cell of forestCells185(ps, 2.4, 2.4, seed)) {';assert.equal(block.split(top).length,2);block=block.replace(top,'    for (const cell of forestCells185(rounded199, 2.4, 2.4, seed)) {');const out=source.slice(0,a)+block+source.slice(b);new vm.Script(out);return out;}
module.exports={patchRuntime,BEGIN,END,MARK};
