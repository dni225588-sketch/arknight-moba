'use strict';
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const root = path.resolve(__dirname,'..');
const fileHash = file => crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
const json = file => JSON.parse(fs.readFileSync(file, 'utf8'));
const round = n => Number(n.toFixed(4));
const point = (x,z) => ({x,z});
const rounded = p => point(round(p.x),round(p.z));
const distance = (a,b) => Math.hypot(a.x-b.x,a.z-b.z);
const offset = (p,u,s) => point(p.x+s*u.x,p.z+s*u.z);
const dot = (u,v) => u.x*v.x+u.z*v.z;
const midpoint = (p,q) => point((p.x+q.x)/2,(p.z+q.z)/2);
const pairs = [
  ['A','top','015','044'], ['A','mid','013','008'], ['A','bot','004','044'],
  ['E','top','085','045'], ['E','mid','076','081'], ['E','bot','075','045']
];

function closestEndpoints(a,b) {
  let best = {gap:Infinity};
  function project(from,to) {
    for (const p of from) {
      for (let i=0;i<to.length;i++) {
        const q=to[i], r=to[(i+1)%to.length], ux=r.x-q.x, uz=r.z-q.z;
        const t=Math.min(1,Math.max(0,((p.x-q.x)*ux+(p.z-q.z)*uz)/(ux*ux+uz*uz||1)));
        const end=point(q.x+t*ux,q.z+t*uz), gap=distance(p,end);
        if (gap < best.gap) best={start:p,end,gap};
      }
    }
  }
  project(a,b); project(b,a);
  return best;
}
function inside(p,polygon) {
  let value=false;
  for (let i=0;i<polygon.length;i++) {
    const a=polygon[i], b=polygon[(i+1)%polygon.length];
    if ((a.z>p.z)!==(b.z>p.z) && p.x<a.x+(b.x-a.x)*(p.z-a.z)/(b.z-a.z)) value=!value;
  }
  return value;
}
function test(tag) {
  const pointer = json(path.join(root,'.local','crown216',tag+'.json'));
  const source=json(path.join(root,pointer.source));
  const dir=path.join(root,pointer.game);
  const runtime=path.join(dir,'assets',source.runtime);
  const cfg=json(path.join(dir,'lan-config.json'));
  assert.equal(cfg.map.id,'sanctuary-forest-185');
  for (const [file,field] of [[runtime,'runtimeSHA256'],[path.join(dir,'lan-core.cjs'),'coreSHA256'],[path.join(dir,'lan-config.json'),'configSHA256']]) {
    assert.equal(fileHash(file),pointer.fingerprint[field]);
  }
  const {Match}=require(path.join(dir,'lan-core.cjs'));
  const seats=['A','E'].map(team=>({id:'gate'+team,team,hero:'chen',bot:false}));
  const match=new Match(cfg,seats,{fillAI:false});
  // The opening fountain clamp deliberately intercepts early operator positions.
  match.t=60;
  const nav=match.nav;
  const walls = new Map(match.map.walls23.filter(w=>w.collision!==false&&w.blocking28!==false).map(w=>[w.id,w.points]));
  const dt=.05;
  const gates=pairs.map(([team,lane,inner,opposite])=>{
    const front='sr-wall-'+inner, side='sr-wall-'+opposite;
    const a=closestEndpoints(walls.get(front),walls.get(side));
    const center=midpoint(a.start,a.end);
    const along=point((a.start.x-a.end.x)/a.gap,(a.start.z-a.end.z)/a.gap);
    let toward=point(-along.z,along.x);
    const base=team==='A'?match.map.allyBase:match.map.enemyBase;
    if (dot(toward,point(base.x-center.x,base.z-center.z))<0) toward=point(-toward.x,-toward.z);
    const contour=match.map.surfaces28.find(s=>s.kind==='base'&&inside(base,s.points)).points;
    const outside=offset(center,toward,-12), goal=offset(center,toward,4);
    const name=team+'/'+lane;
    assert(!inside(outside,contour)&&inside(goal,contour),name+' endpoints must straddle base paving: '+JSON.stringify({outside,goal}));
    assert(nav.walkClear24(outside.x,outside.z) && nav.walkClear24(goal.x,goal.z),name+' blocked endpoint');
    assert(nav.walkLine24(outside,goal),name+' blocked gate centerline');
    const pathPoints=nav.path(outside,goal);
    assert(pathPoints.length && distance(pathPoints.at(-1),goal)<.001,name+' navigator did not reach goal');
    const player=match.players.find(p=>p.team===team);
    Object.assign(player,{x:outside.x,z:outside.z,path:null,pathTime:0,pathGoal:null});
    assert(distance(player,outside)<.001,name+' failed to initialize gate approach');
    let walked=0, ticks=0, crossed=false;
    while (distance(player,goal)>.025 && ticks<200) {
      const previous=point(player.x,player.z);
      match.tickNo++; match.t+=dt;
      match.navigate(player,goal,dt);
      assert(nav.walkClear24(player.x,player.z)&&nav.walkLine24(previous,player),name+' movement crosses collision');
      walked+=distance(previous,player);
      const r=point(player.x-center.x,player.z-center.z), prior=point(previous.x-center.x,previous.z-center.z);
      if(dot(prior,toward)<=0&&dot(r,toward)>=0 && Math.abs(dot(r,along)) < .1) crossed=true;
      ticks++;
    }
    assert(crossed&&distance(player,goal)<.025,name+' player failed to cross gate at its center '+JSON.stringify({outside,goal,at:rounded(player),walked,ticks,crossed,alive:player.alive,speed:player.speed,t:match.t}));
    return {team,lane,wallIds:[front,side],clearGap:round(a.gap),center:rounded(center),start:rounded(outside),
      target:rounded(goal),destination:rounded(player),reachable:true,crossedCenter:crossed,
      outsideToInsidePaving:true,collisionFree:true,routeWaypoints:pathPoints.length,
      walkedDistance:round(walked),movementTicks:ticks};
  });
  return {fingerprint:pointer.fingerprint,tag,gates};
}

// MAP-216-17/18. Rebuild the candidate's shared highland geometry without a GPU.
// The original c10 map supplies the allowed footprint independently of its renderer.
const vm=require('node:vm');
const tag=process.argv[2]||json(path.join(root,'.local/crown216/current.json')).tag;
assert.match(tag||'',/^c[1-9][0-9]*$/,'Pass a preview tag e.g. c12');
function buildInfo(tag) {
  const info=json(path.join(root,'.local','crown216',tag+'.json'));
  assert.equal(info.tag,tag);
  assert.equal(fileHash(path.join(root,info.source)),info.sourceSHA256);
  const source=json(path.join(root,info.source));
  const map=json(path.join(root,info.game,'lan-config.json')).map;
  const digest=crypto.createHash('sha256').update(JSON.stringify(map)).digest('hex');
  assert.equal(digest,info.fingerprint.mapSHA256);
  return {info,source,map};
}
const reference=buildInfo('c10'),candidate=buildInfo(tag);
const key='art-source/map216/highland.js';
const liveFile=path.join(root,key);
const archive=path.join(root,'art-source/map216/history/c10/highland.js');
const expected=candidate.source.sourceBuildInputs[key];
const input=(tag==='c10'&&fileHash(liveFile)!==expected)?archive:liveFile;
assert.equal(fileHash(input),expected,'Highland source is not the selected isolated runtime');
const code=fs.readFileSync(input,'utf8');
const runtime=fs.readFileSync(path.join(root,candidate.info.game,'assets',candidate.source.runtime),'utf8');
assert(runtime.includes(code),'Missing highland source in runtime');
for(const name of ['mapSHA256','solidsSHA256','configSHA256','coreSHA256'])assert.equal(candidate.info.fingerprint[name],reference.info.fingerprint[name],name);
const ids=new Set(['004','008','013','015','075','076','081','085'].map(s=>'sr-wall-'+s));
const allowed=reference.map.walls23.filter(w=>w.layout185?.kind==='highground'&&
  (ids.has(w.id)||w.sanctuarySeal183&&w.joins183?.length===2&&w.joins183.every(id=>ids.has(id))));
assert.equal(allowed.length,12);
assert.equal(allowed.filter(w=>w.sanctuarySeal183).length,4);
assert(allowed.every(w=>w.collision&&w.blocking28!==false));
const tol=.002;
function edgeDistance(p,points){
  let best=Infinity;
  for(let i=0;i<points.length;i++){
    const a=points[i],b=points[(i+1)%points.length], dx=b.x-a.x,dz=b.z-a.z;
    const t=Math.max(0,Math.min(1,((p.x-a.x)*dx+(p.z-a.z)*dz)/(dx*dx+dz*dz||1)));
    best=Math.min(best,Math.hypot(p.x-a.x-dx*t,p.z-a.z-dz*t));
  }
  return best;
}
const batches=[];
function batch(){
  const item={p:[],tri(a,b,c){this.p.push(...a,...b,...c);},mesh(){return {userData:{}};}};
  batches.push(item);return item;
}
const context=vm.createContext({arenaBatch161:batch,arenaColor161:()=>[1,1,1],
  Arena160:{inside},cityEdgeDistance187:edgeDistance,MAP:candidate.map,
  THREE:{MeshStandardMaterial:class {constructor(props){Object.assign(this,props);}},MeshBasicMaterial:class {constructor(props){Object.assign(this,props);}}}});
const model=vm.runInContext(code+'\nhighland216({userData:{}});',context,{filename:input,timeout:15000});
assert.equal(model.walls,8);
assert.equal(model.seals,4);
assert.equal(model.midPosts,4);
assert.equal(model.sidePosts,4);
assert(batches.length>0);
const cache=new Map(),examples=[];
let outsideCount=0,maxDistance=0,numVertices=0,yMin=Infinity,yMax=-Infinity;
for(const {p} of batches){
  assert.equal(p.length%9,0);
  for(let k=0;k<p.length;k+=3){
    const [x,y,z]=[Math.fround(p[k]),Math.fround(p[k+1]),Math.fround(p[k+2])];
    assert([x,y,z].every(Number.isFinite),'Non-finite coordinate in wall mesh');
    numVertices++;
    yMin=Math.min(yMin,y); yMax=Math.max(yMax,y);
    const index=x+'/'+z;
    if(!cache.has(index)){
      const q=point(x,z);
      const d=allowed.some(w=>inside(q,w.points))?0:Math.min(...allowed.map(w=>edgeDistance(q,w.points)));
      cache.set(index,d);
      maxDistance=Math.max(maxDistance,d);
      if(d>tol&&examples.length<20)examples.push({x,y,z,d,triangle:k/9|0});
    }
    if(cache.get(index)>tol)outsideCount++;
  }
}
assert(numVertices>0&&numVertices%3===0);
const bounds={tolerance:tol,wallIds:allowed.map(w=>w.id),geometryBatches:batches.length,
  triangles:numVertices/3,vertices:numVertices,uniqueXZ:cache.size,
  outsideCount,uniqueOutside:[...cache.values()].filter(d=>d>tol).length,
  maxDistance,examples,height:[yMin,yMax],sourceSHA256:expected};
const before=test('c10'),after=test(tag);
assert.deepEqual(after.gates,before.gates);
const result={schema:1,id:'MAP-216-17',tag,priorTag:'c10',passed:outsideCount===0,
  runtimeSHA256:after.fingerprint.runtimeSHA256,fingerprint:after.fingerprint,
  priorFingerprint:before.fingerprint,runnerSHA256:fileHash(__filename),
  method:'Match.navigate at 0.05 s for six gate crossings, compared with c10. VM reconstruction of the verified candidate highland module. Test each Float32 vertex X/Z against the union of 8 walls and 4 seals in c10, with 0.002 world unit tolerance. No combat, triangle interior or device assertions.',
  gates:after.gates,unchangedVsPrior:true,bounds};
fs.writeFileSync(path.join(root,'reports/crown216',tag,'wall-bounds.json'),JSON.stringify(result,null,2)+'\n');
console.log(JSON.stringify({tag,passed:result.passed,gates:after.gates.map(g=>[g.team,g.lane,g.clearGap,g.movementTicks]),bounds}));
if(!result.passed)process.exitCode=1;

