'use strict';
// Exploration only: recolor existing clipped native coping on one obstacle.
// No new geometry, texture, object, collision or per-frame work.
const assert=require('node:assert/strict'),vm=require('node:vm');
const BEGIN='// JUNGLE188_BEGIN',END='// JUNGLE188_END',MARK='/* WEST_STONECOURT_SAMPLE202 */';
const ANCHOR="  const g = new THREE.BufferGeometry();\n  g.setAttribute('position', new THREE.Float32BufferAttribute(batch.p, 3));";
const BODY=`  ${MARK}
  const sampleTiles202=report.nativeTiles.filter(t=>t.wallId==='sr-wall-036');
  if(sampleTiles202.length){
    // Broad cool slate panels with occasional pale dressed limestone, using
    // the source MT-10 grain and its already clipped native UV triangles.
    const bounds=report.walls.find(w=>w.id==='sr-wall-036').bounds;
    for(const tile of sampleTiles202){
      const {x,z}=tile.transform, u=(x-bounds.x0)/Math.max(.01,bounds.x1-bounds.x0),v=(z-bounds.z0)/Math.max(.01,bounds.z1-bounds.z0);
      const edge=Math.min(u,1-u,v,1-v),n=Math.round(x/4.4),m=Math.round(z/3.2),accent=((n-m)%7+7)%7===0;
      const color=edge<.06?[.69,.74,.75]:accent?[.57,.63,.65]:[.32,.39,.42];
      for(let i=tile.vertexStart;i<tile.vertexStart+tile.vertexCount;i++){batch.c[i*3]=color[0];batch.c[i*3+1]=color[1];batch.c[i*3+2]=color[2];}
    }
    report.sampleStonecourt202={wallId:'sr-wall-036',tiles:sampleTiles202.length,renderOnly:true};
  }
`+ANCHOR;
function patchRuntime(source){const a=source.indexOf(BEGIN),b=source.indexOf(END,a);assert(a>=0&&b>a&&source.indexOf(BEGIN,a+1)<0,'Unique jungle block required');let block=source.slice(a,b);if(block.includes(MARK))return source;assert.equal(block.split(ANCHOR).length,2,'Unique native batch boundary');block=block.replace(ANCHOR,BODY);const out=source.slice(0,a)+block+source.slice(b);new vm.Script(out);return out;}
module.exports={patchRuntime,MARK,BEGIN,END};
