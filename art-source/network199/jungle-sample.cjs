'use strict';
// Isolated art sample: add native sculpted nodes on two existing jungle roofs.
// Enabled only with jungleSample=1; no change to gameplay geometry or legacy map.
const assert=require('node:assert/strict'),vm=require('node:vm');
const MARK='/* JUNGLE_SAMPLE_199_01 */',ANCHOR='  if (!batch.index.length) return null;';
const insert=`  ${MARK}
  if (new URLSearchParams(location.search).get('jungleSample') === '1') {
    const ids = new Set(['sr-wall-035', 'sr-wall-036']);
    const sampleInlays = [];
    const facadeBatch={p:[],n:[],uv:[],tangent:[],index:[]},facades=[];
    const carved = CITY187.models.get('S_outworld_pillar_18');
    const base = CITY187.models.get('S_outworld_stonebase_5');
    const railing = CITY187.models.get('S_outworld_railing1_12');
    const terrace = CITY187.models.get('S_playground_high_73');
    const facade = CITY187.models.get('S_Outworld_WallC_1');
    if (!carved || !base || !railing || !terrace || !facade) throw Error('Jungle sample: original stone elements unavailable');
    for (const entry of wards) {
      if (!ids.has(entry.wall.id)) continue;
      const b = entry.row.bounds, ps = entry.old.solidBodyPoints, candidates = [];
      // Low-contrast architectural inlays follow existing roof triangles;
      // clipping to the already-eroded roof respects holes and blocked edges.
      // These sit in the existing native stone draw batch, not on walkable floor.
      const x0=b.x0+1.2,x1=b.x1-1.2,z0=b.z0+1.2,z1=b.z1-1.2,w=.22;
      if(x1>x0+2&&z1>z0+2){
        const strips=[cityRect188(x0,z0,x1,z0+w),cityRect188(x0,z1-w,x1,z1),
          cityRect188(x0,z0,x0+w,z1),cityRect188(x1-w,z0,x1,z1),
          cityRect188(x0+.30,z0+.30,x1-.30,z0+.36),cityRect188(x0+.30,z1-.36,x1-.30,z1-.30)];
        for(let si=0;si<strips.length;si++)for(const region of entry.regions){
          if(!cityBoxesMeet188(cityBox188(strips[si]),region.box))continue;
          const cut=cityClipConvex188(strips[si],region.points);
          if(cut.length<3||Math.abs(cityArea188(cut))<1e-6)continue;
          const samples=cut.flatMap((p,i)=>{const q=cut[(i+1)%cut.length];return [p,{x:(p.x+q.x)/2,z:(p.z+q.z)/2}];});
          const clearance=Math.min(...samples.map(p=>cityEdgeDistance187(p,entry.wall.points)));
          if(clearance<.15-2e-5||samples.some(p=>!Arena160.inside(p,entry.wall.points)&&cityEdgeDistance187(p,entry.wall.points)>2e-5))throw Error('Jungle sample inlay escaped inset collision roof');
          polygon(cut.map(p=>({...p,y:entry.old.solidBodyHeight+.145,nx:0,ny:1,nz:0,u:.425,v:.66})),si<4?[.32,.39,.44]:[.60,.55,.43]);
          sampleInlays.push({wallId:entry.wall.id,projection:cut,minimumClearance:clearance});
        }
      }
      for (let z = b.z0 + 1; z < b.z1 - 1; z += 1.1) for (let x = b.x0 + 1; x < b.x1 - 1; x += 1.1) {
        const p = { x, z }; if (!Arena160.inside(p, ps)) continue;
        const clearance = cityEdgeDistance187(p, ps); if (clearance < 1.0) continue;
        candidates.push({ x, z, clearance });
      }
      // Compose a complete raised native-stone pavilion with two piers,
      // a carved parapet and a foreground seat resting on its terrace.
      // Preflight all projected components against existing protected geometry
      // before emitting any mesh; intentional vertical stacking is permitted.
      candidates.sort((p,q)=>q.clearance-p.clearance||p.z-q.z||p.x-q.x);
      const components=[
        {m:terrace,dx:0,dz:0,target:[5.5,.85,3.2],lift:0,role:'sample-pavilion-terrace'},
        {m:carved,dx:-2.05,dz:-.8,target:[.9,2.5,.9],lift:.85,role:'sample-pavilion-pier'},
        {m:carved,dx:2.05,dz:-.8,target:[.9,2.5,.9],lift:.85,role:'sample-pavilion-pier'},
        {m:facade,dx:0,dz:-.7,target:[3.5,2.6,.25],lift:.85,role:'sample-pavilion-facade',church:true},
        {m:railing,dx:0,dz:-1.20,target:[2.7,1.25,.30],lift:.85,role:'sample-pavilion-parapet'},
        {m:base,dx:0,dz:.75,target:[2.8,.85,1.0],lift:.85,role:'sample-pavilion-plinth'}
      ];
      const inRoof=p=>entry.regions.some(r=>Arena160.inside(p,r.points)||cityEdgeDistance187(p,r.points)<2e-5);
      let selected=null;
      for(const p of candidates){
        for(const yaw of [0,Math.PI/2]){
          const plans=[];let valid=true;const co=Math.cos(yaw),si=Math.sin(yaw);
          for(const c of components){
            const sx=c.target[0]/c.m.bounds.size[0],sy=c.target[1]/c.m.bounds.size[1],sz=c.target[2]/c.m.bounds.size[2];
            const y=entry.old.solidBodyHeight+report.roofHeight.bevelTopOffset+c.lift-c.m.bounds.min[1]*sy-.025;
            const t={x:p.x+co*c.dx-si*c.dz,z:p.z+si*c.dx+co*c.dz,y,yaw,sx,sy,sz};
            const proof=cityPlacementFits187(c.m,t,entry.wall,protectedAreas.map(points=>({points})),.15);
            if(!proof){valid=false;break;}
            for(let i=0;i<proof.rectangle.length&&valid;i++){
              const a=proof.rectangle[i],b=proof.rectangle[(i+1)%proof.rectangle.length],n=Math.max(2,Math.ceil(Math.hypot(b.x-a.x,b.z-a.z)/.1));
              for(let j=0;j<=n;j++)if(!inRoof({x:a.x+(b.x-a.x)*j/n,z:a.z+(b.z-a.z)*j/n})){valid=false;break;}
            }
            if(!valid)break;plans.push({c,t,proof});
          }
          if(valid){selected=plans;break;}
        }
        if(selected)break;
      }
      if(selected){
       const protectedCount=protectedAreas.length;
       for(const {c,t,proof} of selected){
        if(c.church){
          // This original church facade uses its original church material and
          // UVs; it cannot be placed in the unrelated unreal-material batch.
          const start=facadeBatch.p.length/3,co=Math.cos(t.yaw),si=Math.sin(t.yaw);
          for(let i=0;i<c.m.positions.length;i+=3){
            const x=c.m.positions[i]*t.sx,z=c.m.positions[i+2]*t.sz;
            facadeBatch.p.push(t.x+co*x-si*z,t.y+c.m.positions[i+1]*t.sy,t.z+si*x+co*z);
            const nx=c.m.normals[i]/t.sx,ny=c.m.normals[i+1]/t.sy,nz=c.m.normals[i+2]/t.sz,len=Math.hypot(nx,ny,nz)||1;
            facadeBatch.n.push((co*nx-si*nz)/len,ny/len,(si*nx+co*nz)/len);
            const k=i/3*4,tx=c.m.tangents[k]*t.sx,ty=c.m.tangents[k+1]*t.sy,tz=c.m.tangents[k+2]*t.sz,tl=Math.hypot(tx,ty,tz)||1;
            facadeBatch.tangent.push((co*tx-si*tz)/tl,ty/tl,(si*tx+co*tz)/tl,c.m.tangents[k+3]);
          }
          facadeBatch.uv.push(...c.m.uv);for(const index of c.m.indices)facadeBatch.index.push(start+index);
          facades.push({wallId:entry.wall.id,modelId:c.m.id,projection:proof.rectangle,minimumClearance:proof.clearance});
          continue;
        }
        const begin=batch.c.length;
        if(!place(c.m,t,entry,c.role))throw Error('Jungle pavilion preflight diverged from emitted geometry');
        // Stacked components overlap in projection by design. Keep pre-existing
        // protection throughout; reserve the terrace after all components.
        protectedAreas.length=protectedCount;
        // Same native stone map: give the rail a cool dark inset and the
        // plinth a quieter ash tone; piers remain pale for clean silhouettes.
        const tint=c.role==='sample-pavilion-parapet'?[.42,.50,.56]:c.role==='sample-pavilion-facade'?[.60,.66,.70]:c.role==='sample-pavilion-plinth'?[.72,.77,.80]:c.role==='sample-pavilion-terrace'?[.73,.78,.81]:[.87,.91,.94];
        for(let i=begin;i<batch.c.length;i+=3){batch.c[i]=tint[0];batch.c[i+1]=tint[1];batch.c[i+2]=tint[2];}
       }
       protectedAreas.push(selected[0].proof.rectangle);
      }
    }
    if(facadeBatch.index.length){
      // Extend the matching original-church native module batch before first
      // render; geometry remains owned by the current map and is disposed with it.
      const native=root.getObjectByName('Church186 / original church modules');
      if(!native?.geometry||native.material!==CITY187.material('church'))throw Error('Jungle sample matching church batch unavailable');
      const g=native.geometry,oldCount=g.attributes.position.count;
      const append=(name,extra,size)=>{const attr=g.attributes[name];if(!attr||attr.itemSize!==size)throw Error('Jungle sample missing church attribute '+name);g.setAttribute(name,new THREE.Float32BufferAttribute([...attr.array,...extra],size));};
      append('position',facadeBatch.p,3);append('normal',facadeBatch.n,3);append('uv',facadeBatch.uv,2);
      if(g.attributes.tangent)append('tangent',facadeBatch.tangent,4);
      const existing=Array.from(g.index.array);g.setIndex(existing.concat(facadeBatch.index.map(i=>i+oldCount)));g.computeBoundingBox();g.computeBoundingSphere();
      report.originalChurchGeometryChanged=true;
    }
    report.sample199 = { walls:[...ids], ornaments:report.ornaments.filter(o=>o.role.startsWith('sample-')).length, inlays:sampleInlays, facades, extraDrawCalls:0, nativeBatchExtended:!!facadeBatch.index.length, extraTriangles:facadeBatch.index.length/3 };
  }
`;
function patchRuntime(source){if(source.includes(MARK))return source;const a=source.indexOf('// JUNGLE188_BEGIN'),b=source.indexOf('// JUNGLE188_END',a);assert(a>=0&&b>a,'Unique jungle block required');let block=source.slice(a,b);assert.equal(block.split(ANCHOR).length,2,'Jungle geometry anchor changed');block=block.replace(ANCHOR,insert+ANCHOR);const old='root.add(mesh); report.drawCalls = 1;';assert.equal(block.split(old).length,2);block=block.replace(old,'root.add(mesh); report.drawCalls = 1 + (report.sample199?.extraDrawCalls || 0);');const output=source.slice(0,a)+block+source.slice(b);new vm.Script(output);return output;}
module.exports={patchRuntime,MARK};
