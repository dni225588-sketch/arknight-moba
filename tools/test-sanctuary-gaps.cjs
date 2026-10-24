'use strict';
// CPU checks of the exact server Navigator and the two embedded map catalogs.
// No browser is opened and no production files are written by this verifier.
const fs=require('node:fs');
const path=require('node:path');
const {execFileSync}=require('node:child_process');
const {isDeepStrictEqual}=require('node:util');
const assert=require('node:assert/strict');
const t=require('./close-sanctuary-gaps.cjs');
const {Navigator}=require('../game/lan-core.cjs');
const root=path.resolve(__dirname,'..');
const read=f=>fs.readFileSync(path.join(root,f),'utf8');
const git=f=>execFileSync('git',['show','HEAD:'+f],{cwd:root,encoding:'utf8',maxBuffer:80*1024*1024});
const same=(a,b,label)=>assert(isDeepStrictEqual(a,b),label);
const sameGeometry=(a,b,label)=>{for(const key of ['walls23','solids23','solids149j','lanes','surfaces28','allyBase','enemyBase'])same(a[key],b[key],label+': '+key);};
const baseline=JSON.parse(git('game/lan-config.json'));
const current=JSON.parse(read('game/lan-config.json'));
const expected=t.applyToConfig(baseline);
same(current,expected,'Config changes must be limited to the four seals and exact derived solids');
same(t.stripFromConfig(current),baseline,'Config inverse must recover the entire original config');
same(t.applyToConfig(current),current,'Applying seals twice must be stable');
const m=current.maps17[t.ID].map, original=baseline.maps17[t.ID].map;
same(current.map,m,'Main selected map and catalog entry must match');
same(current.solids,m.solids23,'Main collision sampling must match');
same(current.maps17[t.ID].solids,m.solids23,'Catalog collision sampling must match');
same(m.solids149j,m.solids23,'Legacy collision alias must match');
same(t.solidsForMap(original),baseline.solids,'Sampler must reproduce the untouched baseline exactly');
same(m.walls23.filter(w=>!w.sanctuarySeal183),original.walls23,'Existing wall geometry must stay unchanged');
same(m.walls23.filter(w=>w.sanctuarySeal183),t.SEALS,'Exactly four specified visible solid walls');

function distance(p,a,b){
  const x=b.x-a.x,z=b.z-a.z,k=Math.max(0,Math.min(1,((p.x-a.x)*x+(p.z-a.z)*z)/(x*x+z*z||1)));
  return Math.hypot(p.x-a.x-k*x,p.z-a.z-k*z);
}
function edgeDistance(p,points){return Math.min(...points.map((a,i)=>distance(p,a,points[(i+1)%points.length])));}
function inside(p,points){
  if(edgeDistance(p,points)<1e-8)return true;
  let yes=false;
  for(let i=0,j=points.length-1;i<points.length;j=i++){
    const a=points[i],b=points[j];
    if((a.z>p.z)!==(b.z>p.z)&&p.x<(b.x-a.x)*(p.z-a.z)/(b.z-a.z)+a.x)yes=!yes;
  }
  return yes;
}
const geometry=t.SEALS.map(w=>{
  const base=m.surfaces28.find(s=>s.id===(w.team==='A'?'sr-base-000':'sr-base-001'));
  let boundarySamples=0;
  for(let i=0;i<w.points.length;i++){
    const a=w.points[i],b=w.points[(i+1)%w.points.length],steps=Math.ceil(Math.hypot(b.x-a.x,b.z-a.z)/.025);
    for(let j=0;j<=steps;j++){
      const p={x:a.x+(b.x-a.x)*j/steps,z:a.z+(b.z-a.z)*j/steps};
      assert(inside(p,base.points),w.id+' boundary must remain within the existing highground');boundarySamples++;
    }
  }
  const joins=w.centerline.map((point,i)=>{
    const old=original.walls23.find(o=>o.id===w.joins183[i]);
    assert(old&&inside(point,old.points),w.id+' endpoint must sit inside its joined original wall');
    const overlap=edgeDistance(point,old.points);
    assert(overlap>=1,w.id+' endpoint must overlap old solid by at least 1 WU');
    return {wallId:old.id,point,minimumOverlap:overlap};
  });
  return {id:w.id,points:w.points,height:w.height,boundarySamples,joins};
});

const nav=entry=>{const n=new Navigator(entry.solids,entry.map.halfX,entry.map.duel149h);n.setArena160(entry.map);return n;};
const before=nav(baseline.maps17[t.ID]),after=nav(current.maps17[t.ID]);
const pairs=[
  ['a-east',{x:-60,z:-81.5},{x:-36,z:-81.5}],
  ['a-north',{x:-79,z:-60},{x:-79,z:-36}],
  ['e-west',{x:60,z:80.5},{x:36,z:80.5}],
  ['e-south',{x:81.2,z:60},{x:81.2,z:36}]
];
const crossings=pairs.map(([id,start,end])=>{
  assert(before.walkClear24(start.x,start.z)&&before.walkClear24(end.x,end.z),id+' baseline endpoints');
  assert(after.walkClear24(start.x,start.z)&&after.walkClear24(end.x,end.z),id+' endpoints must remain walkable');
  assert(before.walkLine24(start,end),id+' must reproduce original walkable side gap');
  assert(!after.walkLine24(start,end),id+' new wall must stop direct walking');
  const route=after.path(start,end);
  assert(route.length>1,id+' must route around the newly closed side gap');
  same(route.at(-1),end,id+' must remain reachable through regular entrances');
  return {id,start,end,beforeDirect:true,afterDirect:false,rerouteWaypoints:route.length};
});
const lanes=m.lanes.map(lane=>{
  for(let i=1;i<lane.points.length;i++){
    const start=lane.points[i-1],end=lane.points[i];
    assert(before.walkLine24(start,end),lane.id+' baseline lane segment '+i);
    assert(after.walkLine24(start,end),lane.id+' unchanged lane segment '+i);
    same(after.path(start,end),before.path(start,end),lane.id+' same complete lane route '+i);
  }
  return {id:lane.id,directSegmentsUnchanged:lane.points.length-1};
});

const oldEditor=git('game/PRTS地图编辑器.html'),editor=read('game/PRTS地图编辑器.html');
same(editor,t.patchEditor(oldEditor),'Editor source changes must be limited to its built-in default map');
same(t.patchEditor(editor),editor,'Editor transform must be idempotent');
same(t.stripEditor(editor),oldEditor,'Editor inverse must recover byte-identical original source');
const editorCatalog=t.binding(editor,'STUDIO_CATALOG157').value;
sameGeometry(editorCatalog[t.ID],m,'Editor and server geometry must be identical');
const runtimeName=read('game/moba_single.html').match(/assets\/(runtime-05-[^"'<>\s]+\.js)/)?.[1];
assert(runtimeName,'Expected active runtime asset reference');
const runtime=read('game/assets/'+runtimeName),runtimePatched=t.patchRuntime(runtime);
same(t.patchRuntime(runtimePatched),runtimePatched,'Runtime transform must be idempotent');
same(t.stripRuntime(runtimePatched),t.stripRuntime(runtime),'Runtime outside the four seals must be byte-identical');
const runtimeCatalog=t.binding(runtimePatched,'MAP_CATALOG17').value;
sameGeometry(runtimeCatalog.find(o=>o.id===t.ID),m,'Patched runtime and server geometry must be identical');
const report={passed:true,map:t.ID,wallCountBefore:original.walls23.length,wallCountAfter:m.walls23.length,solidsBefore:baseline.solids.length,solidsAfter:current.solids.length,geometry,crossings,lanes,editorSynchronized:true,runtimePureTransform:true,runtimeWritten:false};
if(process.argv.includes('--report')){
  const file=path.join(root,'reports','sanctuary','gate-seal-cpu183.json');
  fs.mkdirSync(path.dirname(file),{recursive:true});fs.writeFileSync(file,JSON.stringify(report,null,2)+'\n');
}
console.log(JSON.stringify({...report,geometry:geometry.map(({id,joins})=>({id,endpointOverlap:joins.map(j=>j.minimumOverlap)}))},null,2));
