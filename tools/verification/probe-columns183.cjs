'use strict';
// Test-only helper. Require this from the real headless verifier and pass its
// expression to the existing run() eval hook; this module never starts a browser.
//
// const columns = require('./probe-columns183.cjs');
// report.columns183 = await run(columns.expression({ cycles: 4, warmup: 2 }));
// assert(report.columns183.passed);

function validateColumns183(meta, map, isBuilding) {
  const expected = '000 004 006 007 008 009 011 013 015 075 076 078 080 081 082 083 085 089'
    .split(' ').map(n => 'sr-wall-' + n);
  const must = (ok, text) => { if (!ok) throw Error('Columns183: ' + text); };
  const finite = n => typeof n === 'number' && Number.isFinite(n);
  const distance = (p, a, b) => {
    const x = b.x - a.x, z = b.z - a.z;
    const t = Math.max(0, Math.min(1, ((p.x-a.x)*x+(p.z-a.z)*z)/(x*x+z*z||1)));
    return Math.hypot(p.x-a.x-x*t, p.z-a.z-z*t);
  };
  const edgeDistance = (p, ps) => Math.min(...ps.map((a,i) => distance(p,a,ps[(i+1)%ps.length])));
  const inside = (p, ps) => {
    if (edgeDistance(p, ps) < 1e-7) return true;
    let yes = false;
    for (let i=0,j=ps.length-1;i<ps.length;j=i++) {
      const a=ps[i],b=ps[j];
      if ((a.z>p.z)!==(b.z>p.z) && p.x<(b.x-a.x)*(p.z-a.z)/(b.z-a.z)+a.x) yes=!yes;
    }
    return yes;
  };
  const orientation = (a,b,c) => (b.x-a.x)*(c.z-a.z)-(b.z-a.z)*(c.x-a.x);
  const crosses = (p, q) => p.some((a,i) => q.some((c,j) => {
    const b=p[(i+1)%p.length],d=q[(j+1)%q.length];
    return orientation(a,b,c)*orientation(a,b,d)<-1e-9 && orientation(c,d,a)*orientation(c,d,b)<-1e-9;
  }));
  const segmentDistance=(a,b,c,d)=>{
    if(orientation(a,b,c)*orientation(a,b,d)<-1e-9&&orientation(c,d,a)*orientation(c,d,b)<-1e-9)return 0;
    return Math.min(distance(a,c,d),distance(b,c,d),distance(c,a,b),distance(d,a,b));
  };
  const signedArea=ps=>ps.reduce((n,a,i)=>{const b=ps[(i+1)%ps.length];return n+a.x*b.z-b.x*a.z;},0)*.5;
  const selfCrosses=ps=>ps.some((a,i)=>ps.some((c,j)=>{
    if(j<=i||j===i+1||i===0&&j===ps.length-1)return false;
    const b=ps[(i+1)%ps.length],d=ps[(j+1)%ps.length];
    return orientation(a,b,c)*orientation(a,b,d)<-1e-9&&orientation(c,d,a)*orientation(c,d,b)<-1e-9;
  }));
  must(meta && Array.isArray(meta.footprints) && Array.isArray(meta.columns), 'missing real map metadata');
  must(meta.footprints.length===18, 'expected 18 continuous visible plinths');
  const ids=meta.footprints.map(f => f.wallId);
  must(new Set(ids).size===18 && expected.every(id => ids.includes(id)), 'wrong or duplicate wall IDs');
  must(meta.columns.length>=18 && meta.columns.length<=200, 'invalid column count');
  const walls=new Map((map.walls23||[]).map(w => [w.id,w]));
  const bases=(map.surfaces28||[]).filter(s => s.kind==='base');
  must(bases.length===2, 'expected both authoritative base surfaces');
  const rows=[];
  for (const footprint of meta.footprints) {
    const wall=walls.get(footprint.wallId);
    must(wall && !['sr-wall-044','sr-wall-045'].includes(wall.id), 'missing/outer wall '+footprint.wallId);
    must(!isBuilding(wall), 'tower/core footprint replaced: '+wall.id);
    must(Array.isArray(footprint.points) && footprint.points.length===wall.points.length, 'plinth does not preserve whole footprint '+wall.id);
    must(footprint.points.every((p,i) => finite(p.x)&&finite(p.z)&&Math.hypot(p.x-wall.points[i].x,p.z-wall.points[i].z)<1e-7), 'plinth contour differs from collision '+wall.id);
    must(finite(footprint.height)&&footprint.height>=.3&&footprint.height<=1.3, 'plinth must visibly identify complete collision '+wall.id);
    const upper=footprint.upperPoints;
    must(Array.isArray(upper)&&upper.length===wall.points.length&&upper.every(p=>finite(p.x)&&finite(p.z)), 'missing same-index upper contour '+wall.id);
    must(Math.sign(signedArea(upper))===Math.sign(signedArea(wall.points))&&!selfCrosses(upper), 'upper contour flips or self-intersects '+wall.id);
    must(Math.abs(signedArea(upper))>=Math.abs(signedArea(wall.points))*.499, 'upper contour collapsed '+wall.id);
    must(upper.every(p=>inside(p,wall.points))&&!crosses(upper,wall.points), 'upper contour leaves original footprint '+wall.id);
    const minUpperSetback=Math.min(...upper.map((a,i)=>Math.min(...wall.points.map((c,j)=>segmentDistance(a,upper[(i+1)%upper.length],c,wall.points[(j+1)%wall.points.length])))));
    must(minUpperSetback>=.3499, 'upper fascia was not safely inset '+wall.id);
    const base=bases.find(s => wall.points.every(p => inside(p,s.points)) && !crosses(wall.points,s.points));
    must(base, 'non-highground collision replaced '+wall.id);
    const group=meta.columns.filter(c => c.wallId===wall.id);
    must(group.length>0, 'no columns for '+wall.id);
    const clearances=[],upperClearances=[];
    for (const c of group) {
      must([c.x,c.z,c.radius,c.height,c.baseHeight,c.shaftRadius].every(finite), 'non-finite column '+wall.id);
      must(c.radius>0 && c.shaftRadius>0 && c.shaftRadius<=c.radius && c.height>c.baseHeight && c.baseHeight>=0, 'invalid shaft/cap/height '+wall.id);
      must(Math.abs(c.baseHeight-footprint.height)<1e-6, 'column floats above or sinks through plinth '+wall.id);
      must(inside(c,wall.points), 'column center outside collision '+wall.id);
      must(inside(c,upper), 'column center unsupported by upper plinth '+wall.id);
      // Exact nearest-segment distance gives a stronger whole-disk containment
      // check than ring sampling alone for a valid simple polygon.
      const clearance=edgeDistance(c,wall.points)-c.radius;
      must(clearance>=-1e-6, 'widest capital/base crosses walkable edge '+wall.id+' by '+(-clearance));
      const upperClearance=edgeDistance(c,upper)-c.radius;
      must(upperClearance>=.0999, 'widest capital/base overhangs upper plinth safety margin '+wall.id+' clearance '+upperClearance);
      for (let i=0;i<128;i++) {
        const a=i*Math.PI/64,p={x:c.x+Math.cos(a)*c.radius,z:c.z+Math.sin(a)*c.radius};
        must(inside(p,wall.points) && inside(p,base.points) && inside(p,upper), 'column foot circumference outside original collision/highground/upper plinth '+wall.id);
      }
      clearances.push(clearance);
      upperClearances.push(upperClearance);
    }
    rows.push({wallId:wall.id,baseId:base.id,points:footprint.points.length,upperPoints:upper.length,minUpperSetback,plinthHeight:footprint.height,columns:group.length,minCapitalClearance:Math.min(...clearances),minUpperCapitalClearance:Math.min(...upperClearances)});
  }
  must(meta.columns.every(c => expected.includes(c.wallId)), 'column attached to unapproved wall');
  return {passed:true,footprints:rows.length,columns:meta.columns.length,ringSamples:meta.columns.length*128,wholeDiskCheck:'nearest original and upper polygon segments',upperContoursVerified:true,rows};
}

async function probePage183(options, validate) {
  const must=(ok,text)=>{if(!ok)throw Error('Columns183 lifecycle: '+text);};
  const counts={cycles:options.cycles??4,warmup:options.warmup??2};
  must(Number.isInteger(counts.cycles)&&counts.cycles>=3&&counts.cycles<=8,'cycles must be 3..8');
  must(Number.isInteger(counts.warmup)&&counts.warmup>=1&&counts.warmup<=3,'warmup must be 1..3');
  const root=()=>mapDecor.getObjectByName('卡西米尔竞技场 / stadium');
  const check=()=>validate(root()?.userData.sanctuaryColumns183,MAP,buildingFootprint167);
  must(root()?.userData.sanctuaryColumns183?.legacyLandmarkMarkersRemoved===6,'old overlapping landmark pads remain');
  const initial=check(),collisionBefore=JSON.stringify({map:MAP,solids:SOLIDS});
  const resources=SANCTUARY183.columnResources;
  must(resources?.geometryHi?.isBufferGeometry&&resources?.geometryLo?.isBufferGeometry&&resources?.material?.isMaterial,'missing real shared column resources');
  must(SANCTUARY183.trim?.isTexture&&SANCTUARY183.trim.userData.artShared180,'trim is not a protected shared texture');
  must(resources.material.map===SANCTUARY183.trim,'column/plinth material is not using the shared trim texture');
  must(ARENA_HERO179.tiles.get('sanctuary183/cathedral-trim')===SANCTUARY183.trim,'trim missing from the persistent texture registry');
  must(SANCTUARY183.trim.wrapS===THREE.RepeatWrapping&&SANCTUARY183.trim.wrapT===THREE.RepeatWrapping,'trim wrap contract changed');
  const shared=[resources.geometryHi,resources.geometryLo,resources.material,SANCTUARY183.atlas,SANCTUARY183.slab,SANCTUARY183.trim];
  must(shared.every(r=>r?.userData.heroShared179),'column resources are not protected shared cache members');
  const uvChecks=[resources.geometryHi,resources.geometryLo].map(geometry=>{
    const uv=geometry.getAttribute('uv'),position=geometry.getAttribute('position'),index=geometry.index,count=index?.count??position.count;
    must(uv&&count%3===0,'column geometry UV/triangle data missing');
    let maxVSpan=0;
    for(let i=0;i<count;i+=3){const values=[0,1,2].map(k=>uv.getY(index?index.getX(i+k):i+k));must(values.every(Number.isFinite),'nonfinite column UV');maxVSpan=Math.max(maxVSpan,Math.max(...values)-Math.min(...values));}
    must(maxVSpan<=.30,'column face interpolates across unrelated atlas bands (max V span '+maxVSpan+')');
    return{name:geometry.name,triangles:count/3,indexed:!!index,maxFaceVSpan:maxVSpan};
  });
  const disposal=new Map(shared.map(r=>[r,0])),handlers=[];
  for(const resource of shared){const handler=()=>disposal.set(resource,disposal.get(resource)+1);resource.addEventListener('dispose',handler);handlers.push([resource,handler]);}
  const settle=()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
  const privateDisposals=new Map(),privateRetirements=[];
  const privateGeneration=()=>{
    const metadata=root().userData.sanctuaryColumns183,names=['白庭 / 连续白石台基',...(metadata.screenCount?['白庭 / 尖拱浮雕护栏']:[])];
    const meshes=names.map(name=>root().getObjectByName(name));
    must(meshes.every(m=>m?.isMesh&&m.geometry?.isBufferGeometry&&!m.geometry.userData.heroShared179),'private plinth/screen geometry missing');
    for(const mesh of meshes){const geometry=mesh.geometry;if(!privateDisposals.has(geometry)){privateDisposals.set(geometry,0);const handler=()=>privateDisposals.set(geometry,privateDisposals.get(geometry)+1);geometry.addEventListener('dispose',handler);handlers.push([geometry,handler]);}}
    return meshes.map(m=>m.geometry);
  };
  const snapshot=()=>{
    renderer.setRenderTarget(null);renderer.render(scene,camera);
    const gl=renderer.getContext();gl.finish();must(gl.getError()===gl.NO_ERROR,'real GPU render error');
    const geometries=new Set(),materials=new Set(),textures=new Set();let columnInstances=0,hiMeshes=0,loMeshes=0;
    mapDecor.traverse(o=>{
      if(!o.isMesh)return;geometries.add(o.geometry.uuid);
      for(const m of Array.isArray(o.material)?o.material:[o.material]){
        if(!m)continue;materials.add(m.uuid);
        for(const k of ['map','normalMap','roughnessMap','metalnessMap','aoMap','emissiveMap'])if(m[k])textures.add(m[k].uuid);
      }
      if(o.geometry===resources.geometryHi||o.geometry===resources.geometryLo){
        must(o.material===resources.material,'column mesh replaced cached material');
        must(o.isInstancedMesh,'columns unexpectedly lost shared instancing');
        if(o.geometry===resources.geometryHi){hiMeshes++;columnInstances+=o.count;}else loMeshes++;
      }
    });
    must(hiMeshes>0&&loMeshes>0,'production high/low column meshes missing');
    must(columnInstances===root().userData.sanctuaryColumns183.columns.length,'metadata column count differs from real high-detail instances');
    return{gpu:{textures:renderer.info.memory.textures,geometries:renderer.info.memory.geometries,programs:renderer.info.programs.length},map:{geometries:geometries.size,materials:materials.size,textures:textures.size},cache:{heroGeometries:ARENA_HERO179.geometries.size,heroMaterials:ARENA_HERO179.materials.size,heroTiles:ARENA_HERO179.tiles.size},columns:{hiMeshes,loMeshes,instances:columnInstances},shared:shared.map(r=>r.uuid)};
  };
  const cycles=[];
  try {
    await settle();const boot=snapshot();
    for(let i=0;i<counts.warmup+counts.cycles;i++){
      const retiring=privateGeneration();
      buildArena160();await settle();const geometry=check(),state=snapshot();
      must(retiring.every(g=>privateDisposals.get(g)===1),'private plinth/screen geometry was not released exactly once');
      privateRetirements.push({cycle:i+1,geometries:retiring.length,disposedExactlyOnce:true});
      must(SANCTUARY183.columnResources.geometryHi===resources.geometryHi&&SANCTUARY183.columnResources.geometryLo===resources.geometryLo&&SANCTUARY183.columnResources.material===resources.material,'shared column identity changed on rebuild');
      must(resources.material.map===shared[5]&&SANCTUARY183.trim===shared[5]&&ARENA_HERO179.tiles.get('sanctuary183/cathedral-trim')===shared[5],'shared trim identity changed on rebuild');
      must([...disposal.values()].every(n=>n===0),'shared column/terrain resource disposed');
      must(JSON.stringify({map:MAP,solids:SOLIDS})===collisionBefore,'map/collision changed while rebuilding art');
      cycles.push({cycle:i+1,warmup:i<counts.warmup,geometry,state});
    }
    const measured=cycles.filter(r=>!r.warmup),warm=JSON.stringify(measured[0].state);
    must(measured.every(r=>JSON.stringify(r.state)===warm),'GPU/scene/cache resources grow after warmup');
    return{passed:true,initial,boot,cycles,uvChecks,privateRetirements,trimSharedNeverDisposed:true,sharedNeverDisposed:true,mapAndCollisionUnchanged:true,hardwareFPSBenchmark:false};
  } finally {
    for(const[resource,handler]of handlers)resource.removeEventListener('dispose',handler);
  }
}

function expression(options={}) {
  return '('+probePage183.toString()+')('+JSON.stringify(options)+',('+validateColumns183.toString()+'))';
}

module.exports={expression,validateColumns183};
