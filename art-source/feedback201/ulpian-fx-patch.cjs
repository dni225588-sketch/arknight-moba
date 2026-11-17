'use strict';
const assert=require('node:assert/strict'),vm=require('node:vm');
const BEGIN='/* FEEDBACK201_ULPIAN_FX_BEGIN */',END='/* FEEDBACK201_ULPIAN_FX_END */',ANCHOR='window.__EXPANSION.ready=true;scoreInit();';
function installUlpianFX201(){
 'use strict';
 // Original range_01 is authored in its XY stage plane: +X is forward, Y is
 // lateral and Z is the small layer offset. It is a world-ground range decal,
 // not a billboard tied to the caster after the throw.
 const axisX=new THREE.Vector3(),axisY=new THREE.Vector3(),axisZ=new THREE.Vector3(0,-1,0),basis=new THREE.Matrix4(),ground=new Set(),stats={groundCreated:0,rLandings:0,recastLandings:0,zeroLengthShotsSkipped:0};
 let emitContext=null;const foregroundOwned=new Set();
 function foregroundHit(g){if(!g)return;for(const sys of g.systems){window.__NATIVE_FOREGROUND193?.tag('ulpian201',sys.mesh);foregroundOwned.add(sys);}}
 function pose(g){const t=g.ulpianGround201;if(!t)return;g.anchor=null;g.root.position.set(t.x,.12,t.z);g.root.quaternion.copy(t.rotation);g.root.scale.set(t.forward,t.lateral,t.lateral);g.root.updateMatrixWorld(true);}
 function frame(g,c){const dx=c.point.x-c.origin.x,dz=c.point.z-c.origin.z,length=Math.hypot(dx,dz);if(length<.001)return false;axisX.set(dx/length,0,dz/length);axisY.set(-dz/length,0,dx/length);basis.makeBasis(axisX,axisY,axisZ);g.ulpianGround201={x:c.origin.x,z:c.origin.z,rotation:new THREE.Quaternion().setFromRotationMatrix(basis),forward:length/3.756,lateral:Math.abs(g.root.scale.y)};ground.add(g);stats.groundCreated++;pose(g);return true;}
 const playBase=nPlay10;
 nPlay10=function(c,phase,p,anchor,override,scale=1){
  if(c?.hero!=='ulpian'||c.slot!==0||phase!=='cast'||override){const g=playBase.apply(this,arguments);if(c?.hero==='ulpian'&&c.slot===2&&phase==='hit')foregroundHit(g);return g;}
  const rows=ORIGINAL_FX10.data.ulpian[0].phases.cast,range=rows.filter(r=>r.effect==='ulpia_skill_01_range_01'),start=rows.filter(r=>r.effect!=='ulpia_skill_01_range_01');
  const flash=start.length?playBase(c,phase,p,anchor,start,scale):null;
  const g=range.length?playBase(c,phase,c.origin,null,range,scale):null;
  if(g)frame(g,c);return g||flash;
 };
 function landing(c,p,recast){if(!nAllowed10(c))return null;const rows=ORIGINAL_FX10.data.ulpian[2].phases.hit;if(!rows?.length)return null;const g=nPlay10(c,'hit',p,null,rows);if(g){stats.rLandings++;if(recast)stats.recastLandings++;}return g;}
 const emitBase=nEmit10;
 nEmit10=function(c,phase,p,anchor){const old=emitContext;emitContext=c;try{const out=emitBase.apply(this,arguments);if(c?.hero==='ulpian'&&c.slot===2&&phase==='cast'&&Math.hypot(c.point.x-c.origin.x,c.point.z-c.origin.z)<.001)landing(c,c.point,true);return out;}finally{emitContext=old;}};
 const shotBase=nShot10;
 nShot10=function(from,to,h){if(h==='ulpian'&&emitContext?.hero==='ulpian'&&Math.hypot(to.x-from.x,to.z-from.z)<.001){stats.zeroLengthShotsSkipped++;return null;}const p=shotBase.apply(this,arguments);if(p&&h==='ulpian'&&emitContext?.slot===2)p.ulpianLanding201={...emitContext,origin:{...emitContext.origin},point:{...emitContext.point}};return p;};
 const projectileBase=nProjectiles10;
 nProjectiles10=function(dt){const arrivals=SHOTS10.filter(p=>p.ulpianLanding201&&!p.ulpianLanded201&&p.age<=p.life&&p.age+dt>p.life&&combatAllowed(p.owner));for(const p of arrivals)p.ulpianLanded201=true;const out=projectileBase.apply(this,arguments);for(const p of arrivals)landing(p.ulpianLanding201,p.to,false);return out;};
 const tickBase=nTick10;
 nTick10=function(dt){for(const g of ground)if(NATIVE10.groups.includes(g)&&!g.stop)pose(g);const out=tickBase.apply(this,arguments);for(const g of [...ground]){if(!NATIVE10.groups.includes(g)||g.stop){ground.delete(g);continue;}pose(g);}return out;};
 const disposeBase=nDispose10;nDispose10=function(sys){if(foregroundOwned.delete(sys))window.__NATIVE_FOREGROUND193?.release(sys.mesh);return disposeBase.apply(this,arguments);};
 const clearBase=nClear10;nClear10=function(){ground.clear();emitContext=null;const out=clearBase.apply(this,arguments);foregroundOwned.clear();window.__NATIVE_FOREGROUND193?.clearOwner('ulpian201');return out;};
 window.__ULPIAN_FX201=Object.freeze({status:()=>({...stats,groundGroups:ground.size,foregroundLayers:foregroundOwned.size,originalRangeEffect:'ulpia_skill_01_range_01',originalLandingEffect:'ulpia_skill_03_hit_01'})});
}
function block(){return '('+installUlpianFX201.toString()+')();';}
function stripRuntime(s){const a=s.indexOf(BEGIN);if(a<0){assert(!s.includes(END),'Orphan Ulpian marker');return s;}const b=s.indexOf(END,a);assert(b>=0&&s.indexOf(BEGIN,a+BEGIN.length)<0&&s.indexOf(END,b+END.length)<0,'Ambiguous Ulpian markers');assert(s[a-1]==='\n'&&s[b+END.length]==='\n','Ulpian block boundaries changed');return s.slice(0,a-1)+s.slice(b+END.length+1);}
function patchRuntime(source){const original=stripRuntime(source),at=original.indexOf(ANCHOR);assert(at>=0&&original.indexOf(ANCHOR,at+ANCHOR.length)<0,'Unique startup Ulpian anchor');for(const fn of ['nPlay10','nEmit10','nProjectiles10','nTick10','nClear10'])assert(original.includes('function '+fn+'('),'Existing Ulpian route missing '+fn);const out=original.slice(0,at)+'\n'+BEGIN+'\n'+block()+'\n'+END+'\n'+original.slice(at);new vm.Script(out,{filename:'feedback201-ulpian-fx-runtime.js'});assert.equal(stripRuntime(out),original);return out;}
module.exports={patchRuntime,stripRuntime,block,installUlpianFX201,BEGIN,END};
