// MAP-230 independent design. Preview plane (x,y) = game (z,-x).
'use strict';
const Hall = (() => {
  const R = 22, foot = .7, speed = 11.13;
  const boss = {x:0, y:-10}, spawn = {x:0,y:10};
  const reach = 33, halfAngle = 24 * Math.PI/180, halfBeam = 3, ring = 9.4;
  const durations = [[],[1.65],[1.1],[1.65,1.45]];
  const duration = (id,step) => durations[id][step];
  function clamp({x,y}) {
    const k = (R-foot)/Math.max(R-foot, Math.hypot(x,y));
    return {x:x*k,y:y*k};
  }
  function project({x,y}) {
    return {x:627+x*425/R, y:590+y*(y<0 ? 405 : 432)/R};
  }
  function unproject({x,y}) {
    return {x:(x-627)*R/425, y:(y-590)*R/(y<590 ? 405 : 432)};
  }
  function lock(p) {
    return p.x===boss.x && p.y===boss.y ? Math.PI/2 : Math.atan2(p.y-boss.y,p.x-boss.x);
  }
  function inside(id, step, angle, p) {
    const eps = 1e-8, d = Math.hypot(p.x,p.y);
    if (d>R+eps) return false;
    if (id===1) {
      const x=p.x-boss.x, y=p.y-boss.y, r=Math.hypot(x,y);
      return r<=reach+eps && x*Math.cos(angle)+y*Math.sin(angle)>=r*Math.cos(halfAngle)-eps;
    }
    if (id===2) return Math.min(Math.abs(p.x+p.y),Math.abs(p.y-p.x))<=halfBeam*Math.SQRT2+eps;
    if (id===3) return step===0 ? d>=ring-eps : d<=ring+eps;
    return false;
  }
  return {R,foot,speed,boss,spawn,reach,halfAngle,halfBeam,ring,clamp,project,unproject,lock,inside,duration};
})();
if (typeof module!=='undefined') module.exports=Hall;
