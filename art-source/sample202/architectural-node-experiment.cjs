'use strict';
// Isolated visual experiment: one building inside an existing blocked island.
const assert=require('node:assert/strict'),vm=require('node:vm');
const BEGIN='// JUNGLE188_BEGIN',END='// JUNGLE188_END',ANCHOR='  if (!batch.index.length) return null;',MARK='/* ARCHITECTURAL_NODE_EXPERIMENT */';
const EXTRA=`  ${MARK}
  if(new URLSearchParams(location.search).get('architectureSample')==='1'){
    const entry=wards.find(e=>e.wall.id==='sr-wall-035');
    if(entry){
      const hull={bounds:{min:[-2.44,0,-1.76],max:[2.44,5.2,1.76]},positions:[]},b=entry.row.bounds,candidates=[];
      for(let z=b.z0+1.5;z<b.z1-1.5;z+=.65)for(let x=b.x0+1.5;x<b.x1-1.5;x+=.65){
        const p={x,z};if(Arena160.inside(p,entry.wall.points))candidates.push({...p,clearance:cityEdgeDistance187(p,entry.wall.points)});
      }
      candidates.sort((a,b)=>b.clearance-a.clearance);let chosen=null;
      for(const p of candidates){for(const yaw of [Math.PI/2]){
        const t={x:p.x,z:p.z,yaw,sx:1,sy:1,sz:1},proof=cityPlacementFits187(hull,t,entry.wall,protectedAreas.map(points=>({points})),.15);
        if(!proof)continue;
        // Roof regions are the clipped non-overlapping original roof faces.
        // Full area coverage catches tiny holes and corners missed by grids.
        const box=cityBox188(proof.rectangle),want=Math.abs(cityArea188(proof.rectangle));let covered=0;
        for(const region of entry.regions){if(!cityBoxesMeet188(box,region.box))continue;const hit=cityClipConvex188(proof.rectangle,region.points);if(hit.length>=3)covered+=Math.abs(cityArea188(hit));}
        const safe=Math.abs(covered-want)<Math.max(1e-6,want*1e-6);
        if(safe){chosen={...p,proof,yaw,coveredArea:covered,footprintArea:want};break;}
      }if(chosen)break;}
      if(chosen){
        const y0=entry.old.solidBodyHeight+report.roofHeight.bevelTopOffset+.025,vertexStart=batch.p.length/3,indexStart=batch.index.length,components=[];
        const geometry=new THREE.BoxGeometry(1,1,1),p=geometry.attributes.position,n=geometry.attributes.normal,idx=geometry.index;
        const obj=new THREE.Object3D(),normalMatrix=new THREE.Matrix3(),v=new THREE.Vector3(),nv=new THREE.Vector3();let parts=0;
        function element(x,y,z,w,h,d,c,rotation=0){
          const co=Math.cos(chosen.yaw),si=Math.sin(chosen.yaw);x*=.75;z*=1.30;w*=.75;d*=1.30;
          obj.position.set(chosen.x+co*x-si*z,y0+y,chosen.z+si*x+co*z);obj.rotation.set(0,-chosen.yaw,rotation,'YXZ');obj.scale.set(w,h,d);obj.updateMatrix();normalMatrix.getNormalMatrix(obj.matrix);
          const start=batch.p.length/3;
          for(let i=0;i<p.count;i++){
            v.set(p.getX(i),p.getY(i),p.getZ(i)).applyMatrix4(obj.matrix);nv.set(n.getX(i),n.getY(i),n.getZ(i)).applyMatrix3(normalMatrix).normalize();
            const footprint={x:v.x,z:v.z};
            if(!Arena160.inside(footprint,entry.wall.points)||cityEdgeDistance187(footprint,entry.wall.points)<.15-1e-6||!entry.regions.some(r=>Arena160.inside(footprint,r.points)||cityEdgeDistance187(footprint,r.points)<2e-5))throw Error('Architecture component escaped blocked island '+JSON.stringify({footprint,dist:cityEdgeDistance187(footprint,entry.wall.points),part:{x,y,z,w,h,d,rotation}}));
            const textureV=Math.abs(n.getY(i))>.5?p.getZ(i):p.getY(i);
            batch.p.push(v.x,v.y,v.z);batch.n.push(nv.x,nv.y,nv.z);batch.uv.push(.405+(p.getX(i)+.5)*.04,.64+(textureV+.5)*.04);batch.c.push(...c);
          }
          const firstIndex=batch.index.length;for(let i=0;i<idx.count;i++)batch.index.push(start+idx.getX(i));
          components.push({kind:'procedural',vertexStart:start,vertexCount:p.count,indexStart:firstIndex,indexCount:idx.count,position:obj.position.toArray(),scale:obj.scale.toArray(),yaw:chosen.yaw,rotation,color:c});parts++;
        }
        function nativeRelief(m,x,y,z,w,h,d,c){
          if(!m||m.group!=='unreal')throw Error('Original relief material differs from jungle batch');
          const co=Math.cos(chosen.yaw),si=Math.sin(chosen.yaw),ox=x*.75,oz=z*1.30;
          const sx=w*.75/m.bounds.size[0],sy=h/m.bounds.size[1],sz=d*1.30/m.bounds.size[2];
          const px=chosen.x+co*ox-si*oz,pz=chosen.z+si*ox+co*oz,py=y0+y-(m.bounds.min[1]+m.bounds.max[1])*.5*sy;
          obj.position.set(px,py,pz);obj.rotation.set(0,-chosen.yaw,0,'YXZ');obj.scale.set(sx,sy,sz);obj.updateMatrix();normalMatrix.getNormalMatrix(obj.matrix);
          const start=batch.p.length/3,firstIndex=batch.index.length;
          for(let i=0;i<m.positions.length;i+=3){
            v.set(m.positions[i],m.positions[i+1],m.positions[i+2]).applyMatrix4(obj.matrix);nv.set(m.normals[i],m.normals[i+1],m.normals[i+2]).applyMatrix3(normalMatrix).normalize();
            const footprint={x:v.x,z:v.z};if(!Arena160.inside(footprint,entry.wall.points)||cityEdgeDistance187(footprint,entry.wall.points)<.15-1e-6||!entry.regions.some(r=>Arena160.inside(footprint,r.points)||cityEdgeDistance187(footprint,r.points)<2e-5))throw Error('Native relief escaped blocked island');
            batch.p.push(v.x,v.y,v.z);batch.n.push(nv.x,nv.y,nv.z);batch.uv.push(m.uv[i/3*2],m.uv[i/3*2+1]);batch.c.push(...c);
          }
          for(const k of m.indices)batch.index.push(start+k);
          components.push({kind:'native',modelId:m.id,vertexStart:start,vertexCount:m.positions.length/3,indexStart:firstIndex,indexCount:m.indices.length,position:obj.position.toArray(),scale:obj.scale.toArray(),yaw:chosen.yaw,rotation:0,color:c});parts++;
        }
        const nativeRail=CITY187.models.get('S_outworld_railing1_12');
        const pale=[.82,.87,.88],mid=[.57,.64,.66],shade=[.31,.39,.42],gold=[.65,.55,.34];
        // A narrow dark stone contact course provides grounded contrast while
        // remaining within the exact preflight footprint.
        element(0,.015,0,6.46,.03,2.68,shade);
        element(0,.16,0,6.4,.32,2.6,pale);element(0,.38,0,6.1,.16,2.35,shade);element(0,.52,0,5.95,.16,2.2,mid);
        element(0,2.08,0,5.55,2.96,1.16,mid);
        for(const sign of [-1,1]){
          const front=sign*.61;
          // Original carved balustrade in front of a solid stone backplate,
          // rather than three dark rectangles that read as doors/windows.
          nativeRelief(nativeRail,0,2.18,sign*.69,4.85,1.45,.18,pale);
          for(const x of [-2.70,-.88,.88,2.70]){
            element(x,2.13,sign*.70,.22,3.25,.34,pale);
            element(x,.61,sign*.70,.38,.24,.46,mid);element(x,3.69,sign*.70,.38,.24,.46,mid);
          }
        }
        element(0,3.72,0,5.9,.18,1.82,shade);element(0,3.89,0,6.05,.18,1.90,pale);
        element(0,4.08,0,5.6,.20,1.70,mid);element(0,4.23,0,5.9,.12,1.82,gold);element(0,4.37,0,5.55,.16,1.65,pale);
        // The camera is elevated: articulate the roof plane as well as the
        // facade so the node reads as a small civic building, not a white lid.
        element(0,4.49,0,5.16,.08,1.32,shade);element(0,4.56,0,4.92,.06,1.06,mid);
        for(const z of [-.48,.48])element(0,4.61,z,4.88,.07,.055,gold);
        for(const x of [-1.55,0,1.55]){element(x,4.64,0,1.18,.10,.70,shade);element(x,4.71,0,.94,.05,.47,pale);element(x,4.75,0,.13,.04,.42,gold);}
        for(const x of [-2.55,2.55]){element(x,4.68,0,.40,.55,.40,mid);element(x,4.98,0,.52,.12,.52,pale);}
        geometry.dispose();
        report.architectureNode202={wallId:entry.wall.id,position:{x:chosen.x,z:chosen.z},yaw:chosen.yaw,clearance:chosen.proof.clearance,rectangle:chosen.proof.rectangle,coveredArea:chosen.coveredArea,footprintArea:chosen.footprintArea,parts,geometrySource:'procedural BoxGeometry and native S_outworld_railing1_12',materialSource:'existing cityJungleMaterial188; procedural uses selected source stone UV region; native retains source UV',vertexStart,vertexCount:batch.p.length/3-vertexStart,indexStart,indexCount:batch.index.length-indexStart,components,renderOnly:true};
      } else report.architectureNode202={wallId:entry.wall.id,placed:false,reason:'no fully contained footprint'};
    }
  }
`;
function patchRuntime(s){const a=s.indexOf(BEGIN),b=s.indexOf(END,a);assert(a>=0&&b>a);let block=s.slice(a,b);if(block.includes(MARK))return s;assert.equal(block.split(ANCHOR).length,2);block=block.replace(ANCHOR,EXTRA+ANCHOR);const result=s.slice(0,a)+block+s.slice(b);new vm.Script(result);return result;}
module.exports={patchRuntime,MARK,BEGIN,END};
