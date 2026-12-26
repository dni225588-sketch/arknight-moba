'use strict';
// Verify the actual generated wall geometry, in addition to the match probes.
// The scene contains no active gameplay scripts here. Only the shape builder runs.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),w=require('./workflow.cjs'),get=f=>fs.readFileSync(path.resolve(root,f),'utf8'),read=f=>JSON.parse(get(f));
const info=read('.local/laterano216/current.json'),prior=read('.local/laterano216/l2.json');
const dir='reports/laterano216/'+info.tag+'/',details=read(dir+'pits/details.json');
const before=read('reports/laterano216/l2/pits/details.json');
assert.notEqual(info.tag,'l2');assert(before.passed&&details.passed);
w.verifyGame(path.resolve(root,prior.game),w.context(root,prior),{full:true});
const cfg=read(info.game+'/lan-config.json'),MAP=cfg.map,src=read(info.source);
assert.deepEqual(cfg,read(prior.game+'/lan-config.json'));
for(const k of ['coreSHA256','mapSHA256','configSHA256','solidsSHA256','capability'])assert.equal(info.fingerprint[k],prior.fingerprint[k],k);
assert.deepEqual(details.fingerprint,info.fingerprint);assert.deepEqual(before.fingerprint,prior.fingerprint);
const hash=f=>w.fileHash(path.join(root,f));
const art='art-source/map216/laterano/pits.js';assert.equal(hash(art),src.sourceBuildInputs[art]);
const runtime=get(info.game+'/assets/'+src.runtime);
assert(runtime.includes(get(art)));assert(runtime.includes("if(!objective || (crownActive216(MAP)&&lateranoActive216()))continue;const g=heroFacility179(key,'N');"));
assert.equal(details.shots.length,4);
for(const [i,s] of details.shots.entries()){
 const a=before.shots[i];assert.equal(s.file,a.file);
 assert.deepEqual(a.target,s.target);assert.deepEqual(a.from,s.from);
 assert.equal(s.sha256,hash(dir+'pits/'+s.file));assert.equal(a.sha256,hash('reports/laterano216/l2/pits/'+s.file));assert.notEqual(a.sha256,s.sha256);
}
const stage=details.scene.laterano,plans=stage.gardens.objectives;
assert.equal(plans.length,2);assert.equal(stage.pits.courts.length,2);
assert.equal(stage.pits.arches,18);assert.equal(stage.pits.domes,4);assert.equal(stage.pits.bells,1);
assert.deepEqual(stage.shrines.inlays.map(q=>q.name),['meridian','codex','matins']);
const segment=(p,a,b)=>{const dx=b.x-a.x,dz=b.z-a.z,t=Math.max(0,Math.min(1,((p.x-a.x)*dx+(p.z-a.z)*dz)/((dx*dx+dz*dz)||1)));return Math.hypot(p.x-a.x-t*dx,p.z-a.z-t*dz)};
const cityEdgeDistance187=(q,pts)=>Math.min(...pts.map((p,i)=>segment(q,p,pts[(i+1)%pts.length])));
const Arena160={inside:(p,pts)=>{let ok=false;for(let i=0,j=pts.length-1;i<pts.length;j=i++){let a=pts[i],b=pts[j];if((a.z>p.z)!=(b.z>p.z)&&p.x<(b.x-a.x)*(p.z-a.z)/(b.z-a.z)+a.x)ok=!ok}return ok}};
const positions=[],ctx={MAP,Arena160,cityEdgeDistance187,arenaBatch161:()=>({p:positions,tri:(a,b,c)=>positions.push(...a,...b,...c),mesh:()=>({userData:{}})}),arenaColor161:v=>{assert(/^#[a-f0-9]{6}$/.test(v));return v},arenaLit162:()=>({})};
vm.runInNewContext(get(art),ctx);
const result=ctx.lateranoPits216({userData:{}},plans);
assert.equal(result.triangles,stage.pits.triangles);assert(positions.every(Number.isFinite));
const proof=[];
for(const p of plans){
  const scene=stage.pits.courts.find(e=>e.id===p.id),obj=MAP.objectives.find(q=>q.epic163===p.id),wall=MAP.walls23.find(e=>e.id===p.wall),pts=wall.points;
  assert.deepEqual(scene.center,[obj.x,obj.z]);assert.equal(scene.outside,0);
  let triangles=0,minMargin=Infinity,edges=0;
  const orient=(a,b,c)=>(b.x-a.x)*(c.z-a.z)-(b.z-a.z)*(c.x-a.x);
  for(let j=0;j<positions.length;j+=9){
    if(Math.abs(positions[j]-p.x)>30)continue;
    if(Math.max(positions[j+1],positions[j+4],positions[j+7])<.18)continue;
    const tri=[0,3,6].map(k=>({x:positions[j+k],z:positions[j+k+2]}));
    for(let k=0;k<3;k++){
      const a=tri[k],b=tri[(k+1)%3];
      assert(Arena160.inside(a,pts));minMargin=Math.min(minMargin,cityEdgeDistance187(a,pts));
      for(let q=0;q<pts.length;q++){
        const c=pts[q],d=pts[(q+1)%pts.length];
        assert(!(orient(a,b,c)*orient(a,b,d)<0&&orient(c,d,a)*orient(c,d,b)<0),'An elevated triangle crosses the wall footprint');
      }
      edges++;
    }
    triangles++;
  }
  assert(minMargin>.12&&triangles>3000);
  proof.push({id:p.id,name:scene.name,center:scene.center,wall:p.wall,triangles,edges,minMargin,intersections:0});
}
const report={passed:true,tag:info.tag,priorTag:prior.tag,priorFingerprint:prior.fingerprint,fingerprint:info.fingerprint,
 runnerSHA256:hash('tools/test-laterano216-pits.cjs'),runtimeSHA256:info.fingerprint.runtimeSHA256,configUnchanged:true,collisionUnchanged:true,
 priorShotsSHA256:hash('reports/laterano216/l2/pits/details.json'),currentShotsSHA256:hash(dir+'pits/details.json'),proof};
fs.writeFileSync(path.join(root,dir,'pit-bounds.json'),JSON.stringify(report,null,2)+'\n');console.log(proof);

