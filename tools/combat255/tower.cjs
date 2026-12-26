'use strict';
// COMBAT255-03. Match-local removal of imported turret footprints only.
// Keep the map definition, the next round and simultaneous rooms independent.
const assert=require('node:assert/strict');
function once(s,a,b){
 const i=s.indexOf(a);
 assert(i>=0&&s.lastIndexOf(a)===i,'Tower anchor: '+a);
 return s.slice(0,i)+b+s.slice(i+a.length);
}

function core(s){
 const marker=' /* COMBAT254_WISADEL_HULL */';
 s=once(s,marker,`
 // The imported tower footprints are small closed polygons with the tower at
 // their centre. Refuse ambiguous wall ids or a larger terrain component.
 Match.towerHull255=function(nav,u){
  if(!nav.arenaWalls160||u?.kind!=='tower')return null;
  const f=baseFootprint193({nav},u,true);
  if(!f?.wall.id||f.radius>4||nav.arenaWalls160.some(w=>w!==f.wall&&w.id===f.wall.id))return null;
  return f.wall;
 };
 P.openTower255=function(u){
  const nav=this.nav,w=Match.towerHull255(nav,u);
  if(!w||u.alive)return;
  (nav.openHulls255??=new Set()).add(w.id);
  nav.arenaWalls160=nav.arenaWalls160.filter(wall=>wall!==w);
  const keep=solid=>solid.sourceWall28!==w.id;
  nav.s=nav.s.filter(keep);
  // Only touch buckets intersecting the footprint and the indexing margin.
  // Samples are radius .22 with a 2-unit pad, polygon bins have a 1-unit pad.
  for(let x=Math.floor((w.minX-3)/6);x<=Math.floor((w.maxX+3)/6);x++){
   for(let z=Math.floor((w.minZ-3)/6);z<=Math.floor((w.maxZ+3)/6);z++){
    const key=x+','+z,walls=nav.arenaBins160.get(key),solids=nav.grid.get(key);
    if(walls)nav.arenaBins160.set(key,walls.filter(wall=>wall!==w));
    if(solids)nav.grid.set(key,solids.filter(keep));
   }
  }
  const first=v=>Math.max(0,Math.floor((v+nav.h-1)/nav.step));
  const last=v=>Math.min(nav.n-1,Math.ceil((v+nav.h+1)/nav.step));
  for(let z=first(w.minZ);z<=last(w.maxZ);z++)for(let x=first(w.minX);x<=last(w.maxX);x++){
   const i=z*nav.n+x,p=nav.point(i);
   nav.block[i]=nav.walkClear24(p.x,p.z)?0:1;
  }
  // Invalidate cached A* edges, minion plans, LOS links and walking detours.
  nav.arenaSearch160=null;
  nav.laneRevision176=(nav.laneRevision176||0)+1;
  this.invalidateWangGroups167?.();
  for(const unit of this.units)if(unit.path?.length)unit.pathTime=-1;
 };
`+marker);
 s=once(s,"u.alive=false;u.anim='die';if(this.bloodCourt234)", "u.alive=false;u.anim='die';if(u.kind==='tower')this.openTower255(u);if(this.bloodCourt234)");
 return once(s,'this.arenaWalls160=(map.walls23||[]).filter(w=>w.collision!==false&&w.blocking28!==false)',
 'this.arenaWalls160=(map.walls23||[]).filter(w=>w.collision!==false&&w.blocking28!==false&&!this.openHulls255?.has(w.id))');
}

// Network snapshots include dead towers even after towerDestroyed has aged out.
// Derive the preview from current state, including reconnects and replay seeks.
function syncTowerHulls255(snap){
 const old=viewHulls255;
 let changed=old?.map!==MAP||old?.walls!==MAP.walls23;
 if(!MAP.arena160&&!old)return;
 let dead=0;
 if(MAP.arena160)for(const u of snap.units){
  if(u.kind!=='tower'||u.alive)continue;
  dead++;
  if(!old?.ids.has(u.id))changed=true;
 }
 if(!changed&&dead===old.ids.size)return;
 viewHulls255=null;
 if(dead){
  const nav={arenaWalls160:MAP.walls23.filter(w=>w.collision!==false&&w.blocking28!==false)};
  const ids=new Set(),removed=new Set();
  for(const u of snap.units)if(u.kind==='tower'&&!u.alive){
   ids.add(u.id);
   const wall=CORE23.Match.towerHull255(nav,u);
   if(wall)removed.add(wall.id);
  }
  viewHulls255={map:MAP,walls:MAP.walls23,ids,solids:SOLIDS.filter(s=>!removed.has(s.sourceWall28))};
 }else if(!old)return;
 solidGrid=null;MAP_NAV_CACHE9=null;
}
function client(s){
 // A fast right click on the now-walkable floor can precede the next render.
 // Refresh the ray only in the ground-move fallback, after hard-lock handling.
 s=once(s,'function lolMoveIssue21 () {','function lolMoveIssue21 (e) {');
 s=once(s,'  try { t = { x: mouseWorld.x, z: mouseWorld.z } }',`  try {
   if(e&&cssW>0&&cssH>0&&Number.isFinite(e.clientX)&&Number.isFinite(e.clientY)){
    mouseNDC.x=e.clientX/cssW*2-1;
    mouseNDC.y=1-e.clientY/cssH*2;
    updateMouseWorld();
   }
   t={x:mouseWorld.x,z:mouseWorld.z};
  }`);
 assert.equal(s.split('lolMoveIssue21()').length,3);
 s=s.replaceAll('lolMoveIssue21()','lolMoveIssue21(e)');
 const key='function lanStartView(snap){LAN.acc41=snap;';
 s=once(s,key,`let viewHulls255=null;
function playSolids255(){return viewHulls255?.map===MAP?viewHulls255.solids:SOLIDS;}
${syncTowerHulls255}
${key}syncTowerHulls255(snap);`);
 s=once(s,'if(swireNavMap158!==MAP){','if(swireNavMap158!==MAP||swireNav158?.s!==playSolids255()){');
 s=once(s,'gladiiaSolids254 !== SOLIDS','gladiiaSolids254 !== playSolids255()');
 s=once(s,'gladiiaSolids254 = SOLIDS','gladiiaSolids254 = playSolids255()');
 s=once(s,'function lanSync(snap){feed41(', 'function lanSync(snap){syncTowerHulls255(snap);feed41(');
 for(const a of ['new MAP_NAV_CLASS9(SOLIDS,MAP.halfX)','if(MAP.art17==="prts23"){solidGrid={};for(const c of SOLIDS)',
   'swireNav158=new CORE23.Navigator(SOLIDS,MAP.halfX','gladiiaNav254 = new CORE23.Navigator(SOLIDS,MAP.halfX',
   'JUNGLE6.dash({x:charX,z:charZ},p,SOLIDS,MAP.halfX)','if(SOLIDS.some(s=>Math.hypot(x-s.x,z-s.z)<s.r+.3)){clear=false;break;}'])
  s=once(s,a,a.replace('SOLIDS','playSolids255()'));
 return s;
}
module.exports={core,client};
