'use strict';
// Continue a completed imported lane toward the enemy nexus through the existing
// collision-aware mover. Never change map/lanes, aggro, unit radius or coordinates.
const assert=require('node:assert/strict'),U=require('../../tools/jian186-patch-utils.cjs');
const BEGIN='/* LANE_ENDPOINT193_BEGIN */',END='/* LANE_ENDPOINT193_END */';
const OLD_GOAL='let goal=route[p.routeIndex]||route[route.length-1];',NEW_GOAL='let goal=laneEndpoint193(this,p,s,route[p.routeIndex]||route[route.length-1]);';
const HELPERS=String.raw`/* LANE_ENDPOINT193_BEGIN */
 const baseFootprints193=new WeakMap(),MAX_BASE_RADIUS193=10;
 function baseFootprint193(m,u){
  const nav=m.nav;if(!nav.arenaWalls160||!u||u.kind!=='base')return null;
  let cache=baseFootprints193.get(nav);if(!cache)baseFootprints193.set(nav,cache=new Map());
  const old=cache.get(u.id),revision=nav.laneRevision176||0;
  if(old&&old.x===u.x&&old.z===u.z&&old.revision===revision)return old.footprint;
  const candidates=[];
  for(const wall of nav.arenaWalls160){
   if(!wall.points?.length)continue;
   let radius=0,area=0;for(let i=0;i<wall.points.length;i++){const a=wall.points[i],b=wall.points[(i+1)%wall.points.length];radius=Math.max(radius,D(a,u));area+=a.x*b.z-b.x*a.z;}
   // A nexus-sized closed collision component is a hit footprint. A whole
   // highground perimeter or outer wall may contain the nexus but is not one.
   if(radius>MAX_BASE_RADIUS193||Math.abs(area)<1||!Arena160.inside(u,wall.points))continue;
   candidates.push({wall,radius,area:Math.abs(area)/2});
  }
  candidates.sort((a,b)=>a.area-b.area||a.radius-b.radius);
  const footprint=candidates[0]||null;cache.set(u.id,{x:u.x,z:u.z,revision,footprint});return footprint;
 }
 P.baseFootprint193=function(u){const f=baseFootprint193(this,u);return f?{id:f.wall.id,radius:f.radius,area:f.area,maxRadius:MAX_BASE_RADIUS193}:null;};
 P.minionAttackDistance193=function(p,u){
  const ordinary=D(p,u);if(p?.kind!=='minion'||u?.kind!=='base'||p.team===u.team)return ordinary;
  const f=baseFootprint193(this,u);if(!f)return ordinary;
  const choices=[];for(let i=0;i<f.wall.points.length;i++){const a=f.wall.points[i],b=f.wall.points[(i+1)%f.wall.points.length],dx=b.x-a.x,dz=b.z-a.z,t=Math.max(0,Math.min(1,((p.x-a.x)*dx+(p.z-a.z)*dz)/(dx*dx+dz*dz||1))),q={x:a.x+t*dx,z:a.z+t*dz},distance=D(p,q);if(distance<ordinary&&distance>.001)choices.push({q,distance});}
  choices.sort((a,b)=>a.distance-b.distance);
  for(const c of choices){const contact={x:c.q.x+(p.x-c.q.x)/c.distance*.66,z:c.q.z+(p.z-c.q.z)/c.distance*.66};if(this.nav.walkClear24(contact.x,contact.z)&&this.nav.walkLine24(p,contact))return c.distance;}
  return Infinity;
 };
 function laneEndpoint193(m,p,s,raw){
  const last=p.route.length-1,done=s.terminal193;
  if(p.routeIndex!==last){s.terminal193=null;return raw;}
  // Keep the completed checkpoint across ordinary attack/chase interruptions,
  // but invalidate it when an editor replaces or moves that lane endpoint.
  const remembered=done&&done.route===p.route&&done.index===last&&D(done.endpoint,raw)<.001;
  const projected=s.raw&&D(s.raw,raw)<.001&&s.plan?.projected&&D(p,s.plan.goal)<.2;
  if(!remembered&&D(p,raw)>=2&&!projected)return raw;
  const base=m.units.find(u=>u.alive&&u.kind==='base'&&u.team!==p.team&&u.team!=='N');
  if(!base)return raw;
  s.terminal193={route:p.route,index:last,endpoint:{x:raw.x,z:raw.z}};
  return {x:base.x,z:base.z};
 }
 module.exports.LaneNavigation193=Object.freeze({version:'1.9.3-lane-endpoint-1',completedLaneObjective:'enemy-base',usesExistingCollision:true,baseContact:'bounded-small-containing-collision',maxBaseRadius:MAX_BASE_RADIUS193});
/* LANE_ENDPOINT193_END */`;
function patchBlock(input){const eol=input.includes('\r\n')?'\r\n':'\n',source=input.replace(/\r\n/g,'\n');if(source.includes(BEGIN)){assert.equal(source.split(BEGIN).length,2,'One lane endpoint helper');const a=source.indexOf(BEGIN),b=source.indexOf(END,a);assert(b>a);assert.equal(source.slice(a,b+END.length),HELPERS,'Installed lane endpoint helper differs');assert.equal(source.split(NEW_GOAL).length,2);assert(!source.includes(OLD_GOAL));return input;}assert(!source.includes(END),'Orphan lane endpoint marker');const at=' P.laneAdvance176=function(p,dt){';U.uniqueIndex(source,at);U.uniqueIndex(source,OLD_GOAL);return source.replace(at,HELPERS+'\n'+at).replace(OLD_GOAL,NEW_GOAL).replace(/\n/g,eol);}
const DISTANCE_ANCHORS=[
 ["dist(p,u)>p.range+(p.kind==='tower'?0:1)","this.minionAttackDistance193(p,u)>p.range+(p.kind==='tower'?0:1)"],
 ["dist(p,u)>r+(p.kind==='tower'?0:1)","this.minionAttackDistance193(p,u)>r+(p.kind==='tower'?0:1)"],
 ['if(u){if(D(p,u)<=p.range+1e-8)this.attack(p,u);else this.move(p,u.x,u.z,dt);return;}','if(u){if(this.minionAttackDistance193(p,u)<=p.range+1e-8)this.attack(p,u);else this.move(p,u.x,u.z,dt);return;}']
];
function distance(source,a,b,label){const old=source.split(a).length-1,next=source.split(b).length-1;assert(old===1&&next===0||old===0&&next===1,label+' known distance anchor');return old?source.replace(a,b):source;}
function patchCore(source){const a=U.uniqueIndex(source,'/* LANE_NAVIGATION176_BEGIN */'),b=U.uniqueIndex(source,'/* LANE_NAVIGATION176_END */');assert(b>a);let next=source.slice(0,a)+patchBlock(source.slice(a,b))+source.slice(b);const attack=U.uniqueIndex(next,' attack(p,u){'),spawn=U.uniqueIndex(next,' spawnWave(scheduled149p=false){');assert(spawn>attack);let block=next.slice(attack,spawn);for(const[x,y]of DISTANCE_ANCHORS.slice(0,2))block=distance(block,x,y,'Basic attack');next=next.slice(0,attack)+block+next.slice(spawn);const at=U.uniqueIndex(next,' P.minionHelpValid170=function'),end=U.uniqueIndex(next,' P.neutralLegal170=function');assert(end>at);block=distance(next.slice(at,end),...DISTANCE_ANCHORS[2],'Minion attack choice');next=next.slice(0,at)+block+next.slice(end);return U.syntax(next,'lane-endpoint193.cjs');}
function patchRuntime(source){const core=require('../../tools/add-theresis.cjs').browserCoreRange(source),at=U.uniqueIndex(source,'/* LANE_NAVIGATION176_BEGIN */');assert(at>core.bodyStart&&at<core.bodyEnd,'Lane navigation must remain within CORE23');return patchCore(source);}
module.exports={BEGIN,END,OLD_GOAL,NEW_GOAL,HELPERS,DISTANCE_ANCHORS,patchCore,patchRuntime,patchBlock};
