'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const read=file=>fs.readFileSync(path.join(__dirname,file),'utf8').replace(/\r\n/g,'\n');
function edit(source,pairs,reverse){
  for(const [a,b] of reverse?[...pairs].reverse():pairs){
    const [from,to]=reverse?[b,a]:[a,b],at=source.indexOf(from);
    assert(at>=0&&source.indexOf(from,at+1)<0,'Missing or ambiguous THER-233 anchor: '+from.slice(0,95));
    source=source.slice(0,at)+to+source.slice(at+from.length);
  }
  return source;
}

// Keep the verified parent's clone attributes, Hex modifiers and hit grouping.
// The pending closure holds positions only. Recheck the live roster at launch,
// so defeated shades don't fire and a new shade uses its own spawn position.
const rules=[
  ['function launchQ(m,p,source,cast,clone) {',
   'function launchQ(m,p,source,cast,clone,origins) {'],
  ['const dx=cast.point.x-source.x,dz=cast.point.z-source.z,d=Math.hypot(dx,dz)||1,dir={x:dx/d,z:dz/d};',
   `const origin=origins.get(source.id)||point(source);
    let dx=cast.point.x-origin.x,dz=cast.point.z-origin.z;
    if(Math.hypot(dx,dz)<.001){
      const main=origins.get(p.id);
      dx=cast.point.x-main.x;dz=cast.point.z-main.z;
    }
    const d=Math.hypot(dx,dz),dir={x:dx/d,z:dz/d};`],
  ['point:cast.point,fromPoint:point(source),toPoint:{x:source.x+dir.x*V.q.range,z:source.z+dir.z*V.q.range}',
   'point:cast.point,fromPoint:origin,toPoint:{x:origin.x+dir.x*V.q.range,z:origin.z+dir.z*V.q.range}'],
  ["emitQ(m,'cast',p,{...c,owner:p.id,fromPoint:point(p),toPoint:at,clone:false});",
   `const origins=new Map([[p.id,point(p)]]);
    emitQ(m,'cast',p,{...c,owner:p.id,fromPoint:origins.get(p.id),toPoint:at,clone:false});`],
  ["for(const u of clones(m,p)){u.anim='attack';u.animUntil=c.launchAt+.5;",
   "for(const u of clones(m,p)){origins.set(u.id,point(u));u.anim='attack';u.animUntil=c.launchAt+.5;"],
  ['launchQ(m,p,p,c,false);for(const u of clones(m,p))launchQ(m,p,u,c,true);',
   'launchQ(m,p,p,c,false,origins);for(const u of clones(m,p))launchQ(m,p,u,c,true,origins);']
];
const start='function mobileAimStart149o(e,kind,i,el){';
const input=[
  [start,read('preview.js')+read('touch.js')+start],
  ["const p=mobileDefaultPoint149o(range,kind==='summon'&&summons[i]!=='smite');mobileMouse149o(p);",
   `const dir233=theresisDirectional233(kind,i);
  const p=dir233?theresisPoint233({i,range}):mobileDefaultPoint149o(range,kind==='summon'&&summons[i]!=='smite');mobileMouse149o(p);`],
  ['kind,i,cx:rect.left+rect.width/2,cy:rect.top+rect.height/2,range,p,cancel:false,moved:false',
   'kind,i,dir233,cx:dir233?e.clientX:rect.left+rect.width/2,cy:dir233?e.clientY:rect.top+rect.height/2,range,p,cancel:false,moved:false'],
  ['if(a.moved)a.p=mobileRangePoint149o(mobileMe149o(),a.dx,a.dy,cameraBasis(),a.range,70);',
   'if(a.dir233)a.p=theresisPoint233(a);else if(a.moved)a.p=mobileRangePoint149o(mobileMe149o(),a.dx,a.dy,cameraBasis(),a.range,70);'],
  ["MOBILE149O.aim=null;MOBILE149O.root.classList.remove('aiming149o','cancel149o');\r\n const marker=",
   `if(a.dir233&&!canceled){
   if(!theresisDirectional233(a.kind,a.i))canceled=true;
   else if(Number.isFinite(e.clientX)&&Number.isFinite(e.clientY))mobileAimMove149o(e);
 }
 MOBILE149O.aim=null;MOBILE149O.root.classList.remove('aiming149o','cancel149o');\r\n const marker=`],
  ['range:18,width:1.8}:{mana:originalSkills[1].mana','range:18,width:1.1}:{mana:originalSkills[1].mana'],
  ["if(i===1&&recast()){sk.shape='line';sk.width=1.8;sk.range=18;",
   "if(i===1&&recast()){sk.shape='line';sk.width=1.1;sk.range=18;"],
  ['let t=aimTargetFor(i),shape=sk.shape,range=sk.range,r=(sk.aoe||reach(5))+reach(1);',
   'let t=aimTargetFor(i),shape=sk.shape,range=sk.range,r=(sk.aoe||reach(5))+reach(1);const ther233=LAN.active&&hero.key==="theresis";if(ther233&&shape==="line")t=theresisEnd233(t,range);'],
  ['let hits=0;const candidates=enemies.concat(MAP.layout==="ark-three-lane"?[]:[dummy]);for(const e of candidates){if(!e.alive)continue;let hit=false;if(shape==="cone")',
   'let hits=0;const candidates=ther233?theresisMarks233(i,t,sk):enemies.concat(MAP.layout==="ark-three-lane"?[]:[dummy]);for(const e of candidates){if(!e.alive)continue;let hit=false;if(ther233)hit=true;else if(shape==="cone")']
];
module.exports={
  core:(code,undo=false)=>edit(code,rules,undo),
  runtime:(code,undo=false)=>edit(code,[...rules,...input],undo)
};
