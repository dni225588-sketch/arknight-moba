'use strict';
// Modify the candidate renderer only. Simulation, input, team snapshots and protocol remain server-owned.
const assert=require('node:assert/strict');
const beforeFeed=" const timed=Number.isFinite(snap.time),stamp=timed?snap.time*1000:now;";
const afterFeed=beforeFeed+`
 // The server supplies only visible events. The following sync consumes their IDs.
 let cuts=null;
 if(LAN.token&&snap.events){
  for(let n=snap.events.length-1;n>=0;n--){
   const event=snap.events[n];if(event.id<=LAN.lastEvent)break;
   if(event.type==='recallComplete'||(event.type==='summon'&&event.kind==='flash')){
    if(!cuts)cuts=new Set();cuts.add(event.from);
   }
  }
 }`;
const beforeReset="  if(last&&(Math.abs(last.x-u.x)>5||Math.abs(last.z-u.z)>5)){b.length=0;b.step199=undefined;b.jitter199=undefined;b.render199=undefined;last=null;}";
const afterReset=`  const online=!!LAN.token;
  const interval=last?Math.max(0,(stamp-last.t)/1000):0;
  const speed=online&&Number.isFinite(u.speed)?u.speed:0;
  const limit=Math.max(5,Math.min(.5,interval)*speed*1.45);
  const displaced=last&&(Math.abs(last.x-u.x)>limit||Math.abs(last.z-u.z)>limit);
  if(last&&(displaced||(online&&((cuts&&cuts.has(u.id))||(u.alive&&!b.wasAliveMapArt&&b.wasAliveMapArt!==undefined))))){
   b.length=0;b.step199=undefined;b.jitter199=undefined;b.render199=undefined;last=null;
  }
  if(online){
   b.wasAliveMapArt=u.alive;
   if(!last){b.cutMapArt={x:u.x,z:u.z,t:stamp};b.paintMapArt=undefined;b.fastMapArt=false;}
   else if(speed&&interval>0){
    const travel=Math.hypot(u.x-last.x,u.z-last.z);
    b.fastMapArt=travel>speed*interval*1.65+.15;
   }
  }`;
const beforeRemote=' if(b.length===1){v.x+=(b[0].x-v.x)*.35;v.z+=(b[0].z-v.z)*.35;return;}';
const afterRemote=` if(LAN.token&&b.cutMapArt){
  const cut=b.cutMapArt;b.cutMapArt=null;v.x=cut.x;v.z=cut.z;v.__t41=now;b.render199=cut.t;b.paintMapArt=now;
 }
`+beforeRemote;
const oldRender=' const rt=Math.min(newest.t+120,Math.max(Number.isFinite(b.render199)?b.render199:targetTime,targetTime));';
const newRender=` let rt=Math.min(newest.t+120,Math.max(Number.isFinite(b.render199)?b.render199:targetTime,targetTime));
 if(LAN.token){
  // Queued packets may advance server time several ticks between two paints.
  if(Number.isFinite(b.paintMapArt)&&Number.isFinite(b.render199)){
   const elapsed=Math.max(0,now-b.paintMapArt);
   rt=Math.min(rt,b.render199+elapsed*1.5);
  }
  b.paintMapArt=now;
 }`;
const oldLocal=` const blend=gap>6?1:1-Math.exp(-Math.max(0,dt)*rate);
 charX+=(me.x-charX)*blend;charZ+=(me.z-charZ)*blend;`;
const newLocal=` let blend=gap>6?1:1-Math.exp(-Math.max(0,dt)*rate);
 const stream=LAN.token&&LAN.pos41&&LAN.pos41.get(me.id);
 if(stream&&stream.cutMapArt){
  const cut=stream.cutMapArt;stream.cutMapArt=null;charX=cut.x;charZ=cut.z;blend=0;
 }else if(stream&&me.alive&&me.speed>0&&!stream.fastMapArt&&gap>.0001){
  // Follow confirmed coordinates at walking speed. A queued burst gets at most
  // 50% catch-up, avoiding a one-frame jump; never advance past the server.
  const distance=me.speed*Math.max(0,dt);
  const cadence=(stream.step199||100)/1000;
  const catchUp=Math.max(1,Math.min(1.5,gap/(me.speed*cadence)));
  blend=Math.min(1,distance*catchUp/gap);
 }
 charX+=(me.x-charX)*blend;charZ+=(me.z-charZ)*blend;`;
const changes=[[beforeFeed,afterFeed],[beforeReset,afterReset],[beforeRemote,afterRemote],[oldRender,newRender],[oldLocal,newLocal]];
function edit(source,undo){for(const [a,b]of changes){const from=undo?b:a,to=undo?a:b;const offset=source.indexOf(from);assert(offset>=0&&source.indexOf(from,offset+1)<0,'MAP-ART-001 client motion anchor');source=source.slice(0,offset)+to+source.slice(offset+from.length);}return source;}
module.exports={transform:text=>edit(text,false),strip:text=>edit(text,true)};
