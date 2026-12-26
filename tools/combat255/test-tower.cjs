'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const W=require('../workflow.cjs'),{browserCoreRange}=require('../add-theresis.cjs');
const dir=process.argv[2],read=f=>fs.readFileSync(path.join(dir,f),'utf8');
const cfg=JSON.parse(read('lan-config.json')),rt=read(read('moba_single.html').match(/data-runtime-05="(assets\/[^"]+)"/)[1]);
const {bodyStart,bodyEnd}=browserCoreRange(rt);
const prev=require('../../docs/releases/COMBAT254-b4-source.json');
const original=JSON.parse(fs.readFileSync(path.resolve(__dirname,'../../',prev.game,'lan-config.json'),'utf8'));
for(const k of ['map','solids','maps17','archivedMaps171'])assert.deepEqual(cfg[k],original[k]);
function run(code){
 const mod={exports:{}};new Function('module','exports','require',code)(mod,mod.exports,require);
 const {Match}=mod.exports;
 const reports=[];
 for(const row of Object.values(cfg.maps17)){
  function setup(){
   const m=new Match({...cfg,...row},[{id:'p',team:'A',hero:'wisdel'},{id:'q',team:'E',hero:'gladiia'}],{fillAI:false});
   m.t=40;m.wave=1e9;m.ai=()=>{};return m;
  }
  const m=setup(),other=setup(),nav=m.nav,arena=!!row.map.arena160;
  const before=JSON.stringify(row),towers=m.units.filter(u=>u.kind==='tower');
  const outer=towers.find(t=>t.id==='towerE5')||towers.at(-1);
  const closed=(v,t)=>!v.nav.walkClear24(t.x,t.z);
  const bases=m.units.filter(u=>u.kind==='base');
  const initialBases=bases.map(b=>closed(m,b));
  const walls0=nav.arenaWalls160?.length,whole=nav.s.length;
  const entrances=row.map.lanes.map(l=>l.points.map(p=>closed(m,p)));
  const out={map:row.map.id,count:towers.length,arena,opened:[],protected:0};
  if(arena){
   assert(towers.every(t=>closed(m,t)&&closed(other,t)));
   nav.path({x:outer.x-7,z:outer.z},{x:outer.x+7,z:outer.z});
   assert(nav.arenaSearch160);
   const protectedTower=towers.find(t=>t.id==='towerE0');
   m.damage(m.players[0],protectedTower,1e5,false,true);
   assert(protectedTower.alive&&closed(m,protectedTower));
  }else assert(towers.every(t=>!closed(m,t)));
  for(let n=0;n<5&&towers.some(t=>t.alive);n++)for(const tower of towers.filter(t=>t.alive)){
   const wall=Match.towerHull255(nav,tower),revision=nav.laneRevision176;
   assert.equal(!!wall,arena);
   const from=m.players.find(u=>u.team!==tower.team);
   m.damage(from,tower,1e5,false,true);
   if(tower.alive){assert(closed(m,tower));out.protected++;continue;}
   const {x,z,id}=tower;
   assert(!closed(m,tower),id);
   if(arena){
    assert.equal(nav.laneRevision176,revision+1);
    assert.equal(nav.arenaSearch160,null);
    assert.equal(nav.block[nav.cell(tower)],0);
    assert(nav.walkLine24({x:x-1,z},{x:x+1,z}));
    assert(m.clearLine23({x,z:z-2},{x,z:z+2}));
    const dest={x:x+1,z};assert.deepEqual(nav.path({x:x-1,z},dest),[dest]);
    assert.deepEqual(nav.resolve(x,z),{x,z});
    assert(!nav.s.some(s=>s.sourceWall28===wall.id));
    assert(![...nav.grid.values()].some(bucket=>bucket.some(s=>s.sourceWall28===wall.id)));
    assert(![...nav.arenaBins160.values()].some(bucket=>bucket.includes(wall)));
    assert(towers.every(t=>closed(m,t)===t.alive));
    assert.deepEqual(bases.map(b=>closed(m,b)),initialBases);
    assert(closed(other,tower));
    const snap=m.snapshot('A');assert.equal(snap.units.find(u=>u.id===id).alive,false);
    m.openTower255(tower);assert.equal(nav.laneRevision176,revision+1);
    out.opened.push({id,wall:wall.id});
   }
  }
  assert(towers.every(t=>!t.alive));
  assert.equal(JSON.stringify(row),before);
  if(arena){
   const gone=new Set(out.opened.map(o=>o.wall));assert.equal(gone.size,towers.length);
   const expected=other.nav.arenaWalls160.filter(w=>!gone.has(w.id));
   assert.equal(walls0-gone.size,nav.arenaWalls160.length);assert.deepEqual(expected,nav.arenaWalls160);
   assert.deepEqual(nav.s,other.nav.s.filter(s=>!gone.has(s.sourceWall28)));
   for(let i=0;i<nav.block.length;i++){
    const p=nav.point(i);assert.equal(nav.block[i],+!nav.walkClear24(p.x,p.z));
   }
   const blocks=nav.block.slice();
   nav.setArena160(row.map);
   assert.deepEqual(blocks,nav.block);assert(towers.every(t=>!closed(m,t)));
   assert.equal(whole,other.nav.s.length);
   assert(towers.every(t=>closed(other,t)));
   const fresh=setup();assert(towers.every(t=>closed(fresh,t)), 'new round');
   assert.equal(row.map.lanes.length,3);
   for(const [i,l] of row.map.lanes.entries())for(const [j,p] of l.points.entries())if(!entrances[i][j])assert(!closed(m,p));
   out.removedSamples=whole-nav.s.length;out.openCells=blocks.filter((v,i)=>v===0&&other.nav.block[i]===1).length;
  }else assert.equal(whole,nav.s.length);
  reports.push(out);
 }
 return reports;
}
const server=run(read('lan-core.cjs')),offline=run(rt.slice(bodyStart,bodyEnd));
assert.deepEqual(server,offline);
console.log(JSON.stringify({task:'COMBAT255-03',runtimeSHA256:W.sha(rt),passed:true,bothCores:true,server,oldMapsUnchanged:true}));
