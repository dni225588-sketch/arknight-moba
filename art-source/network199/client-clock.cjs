'use strict';
// Build-time transformation of the existing 1.9.9 network interpolation.
// Coordinates remain server authoritative. No new data is transmitted.
const assert=require('node:assert/strict'),vm=require('node:vm');
const START='function feed41(snap,now){',END='function lanDiff41(acc,inc){';
const MARK='/* SERVER_CLOCK_INTERP199_BEGIN */',ENDMARK='/* SERVER_CLOCK_INTERP199_END */';
const replacement=String.raw`/* SERVER_CLOCK_INTERP199_BEGIN */
function feed41(snap,now){
 if(!snap||!snap.units)return;
 if(!LAN.pos41)LAN.pos41=new Map();
 const timed=Number.isFinite(snap.time),stamp=timed?snap.time*1000:now;
 for(const u of snap.units){
  if(!Number.isFinite(u.x)||!Number.isFinite(u.z))continue;
  let b=LAN.pos41.get(u.id);
  if(!b){b=[];LAN.pos41.set(u.id,b);}
  let last=b[b.length-1];
  if(last&&(last.timed!==timed||stamp<last.t-.001)){b.length=0;b.step199=undefined;b.jitter199=undefined;b.render199=undefined;last=null;}
  if(last&&(Math.abs(last.x-u.x)>5||Math.abs(last.z-u.z)>5)){b.length=0;b.step199=undefined;b.jitter199=undefined;b.render199=undefined;last=null;}
  if(last&&Math.abs(stamp-last.t)<.001){
   last.x=u.x;last.z=u.z;last.recv=now;last.held=true;continue;
  }
  if(last&&timed){
   const step=stamp-last.t;
   // Ignore long simulation pauses; they are not the usual send cadence.
   if(step>=10&&step<=250){
    const jitter=Math.min(120,Math.abs((now-last.recv)-step));
    b.step199=b.step199===undefined?step:b.step199*.8+step*.2;
    b.jitter199=b.jitter199===undefined?jitter:b.jitter199*.8+jitter*.2;
   }
  }
  while(b.length&&stamp-b[0].t>BUFFER41)b.shift();
  b.push({t:stamp,recv:now,timed,x:u.x,z:u.z});
 }
 const live=new Set(snap.units.map(u=>u.id));
 for(const id of LAN.pos41.keys())if(!live.has(id))LAN.pos41.delete(id);
}
function interp41(v,now){
 const b=v.net?LAN.pos41&&LAN.pos41.get(v.net.id):null;
 if(!b||!b.length)return;
 if(b.length===1){v.x+=(b[0].x-v.x)*.35;v.z+=(b[0].z-v.z)*.35;return;}
 const newest=b[b.length-1];
 // Simulation time supplies sample spacing, so queued frames received in a
 // burst do not create impossible velocities from their arrival spacing.
 const hold=newest.timed&&Number.isFinite(b.step199)
  ?Math.max(HOLD41,Math.min(220,b.step199+20+Math.min(60,(b.jitter199||0)*1.5)))
  :HOLD41;
 const targetTime=(newest.timed?newest.t+Math.max(0,now-newest.recv):now)-hold;
 // Late arrivals and a rising adaptive hold can make targetTime go backward.
 // Freeze the render clock until it catches up instead of rewinding moving
 // units. Limit prediction during disconnects so no time debt accumulates.
 const rt=Math.min(newest.t+120,Math.max(Number.isFinite(b.render199)?b.render199:targetTime,targetTime));
 b.render199=rt;
 let tx=null,tz=null;
 if(rt>=newest.t){
  const a=b[b.length-2],c=newest;
  const seg=Math.max(1,c.t-a.t),over=c.held?0:Math.min(120,rt-c.t);
  tx=c.x+(c.x-a.x)/seg*over;tz=c.z+(c.z-a.z)/seg*over;
 }else{
  for(let j=b.length-1;j>0;j--){
   if(b[j-1].t<=rt&&rt<=b[j].t){
    const k=(rt-b[j-1].t)/Math.max(1,b[j].t-b[j-1].t);
    tx=b[j-1].x+(b[j].x-b[j-1].x)*k;
    tz=b[j-1].z+(b[j].z-b[j-1].z)*k;
    break;
   }
  }
 }
 if(tx===null){v.x+=(b[0].x-v.x)*.35;v.z+=(b[0].z-v.z)*.35;return;}
 const dtf=Math.min(50,Math.max(1,now-(v.__t41||now-16)));
 v.__t41=now;
 const a41=1-Math.exp(-dtf/45);
 v.x+=(tx-v.x)*a41;v.z+=(tz-v.z)*a41;
}
/* SERVER_CLOCK_INTERP199_END */
`;
function patch(source){
 if(source.includes(MARK))throw Error('Already patched');
 const a=source.indexOf(START),z=source.indexOf(END,a);
 assert(a>=0&&z>a&&source.indexOf(START,a+1)<0&&source.indexOf(END,z+1)<0,'Unique interpolation boundary');
 const out=source.slice(0,a)+replacement+source.slice(z);
 new vm.Script(out);return out;
}
module.exports={patch,replacement,MARK,ENDMARK};
