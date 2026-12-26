'use strict';
const assert=require('node:assert/strict');
module.exports=function perf253(source){
 let rt=require('./hotpaths.cjs')(source);
 function once(from,to){
  const at=rt.indexOf(from);assert(at!==-1 && at===rt.lastIndexOf(from),'Missing or ambiguous: '+from.slice(0,70));
  rt=rt.slice(0,at)+to+rt.slice(at+from.length);
 }
 // Render the actual clipped blood fog and impact paths into a private surface
 // before the trial starts. A decoded image alone does not exercise GPU raster.
 once('const c=uctx,clamp=n=>','let c=uctx;const clamp=n=>');
 once('function fog(a,t,f){','function fog(a,t,f,project=worldToScreen,scale=pxPerWorld){');
 once('r=a.radius||4.5,h=pxPerWorld(a.tx,a.tz);',`r=a.radius||4.5,h=scale(a.tx,a.tz);
  if(fade<=0)return;
  const center=project(a.tx,.12,a.tz),side=project(a.tx+r,.12,a.tz),end=project(a.tx,.12,a.tz+r);
  const dx=side.x-center.x,dy=side.y-center.y,ex=end.x-center.x,ey=end.y-center.y;
  const reach=1.35*(Math.hypot(dx,dy)+Math.hypot(ex,ey))+h*6+32;
  if(c===uctx&&(center.x < -reach || center.x > cssW+reach || center.y < -reach || center.y > cssH+reach))return;`);
 once('c.save();floor(a.tx,a.tz,r);c.globalAlpha=fade;','c.save();c.transform(dx,dy,ex,ey,center.x,center.y);c.globalAlpha=fade;');
 once('const root=worldToScreen(x,.09,z),v=Math.sin(Math.PI*u);','const root=project(x,.09,z),v=Math.sin(Math.PI*u);');
 once('const h=Math.max(1,pxPerWorld(a.tx,a.tz)),action=a.action;\n  if(action===\'q\')return fog(a,t,f);',`const action=a.action;
  if(action==='q')return fog(a,t,f);
  const h=Math.max(1,pxPerWorld(a.tx,a.tz));`);
 once('function convertWave(a,t,f){','function convertWave(a,t,f,project=worldToScreen,scale=pxPerWorld){');
 once('c.save();floor(a.x,a.z,extent);c.globalAlpha=.65*fade;',`c.save();
  const o=project(a.x,.12,a.z),u=project(a.x+extent,.12,a.z),v=project(a.x,.12,a.z+extent);
  c.transform(u.x-o.x,u.y-o.y,v.x-o.x,v.y-o.y,o.x,o.y);c.globalAlpha=.65*fade;`);
 once('const h=pxPerWorld(a.x,a.z),p=worldToScreen(a.x,1.5,a.z);','const h=scale(a.x,a.z),p=project(a.x,1.5,a.z);');
 once('window.__DUKE234_VISUAL={paint,',`const perf253={warm:'unused',began:0,done:0};
 function primeCourt253(){
  if(perf253.warm!=='unused')return;
  perf253.warm='pending';perf253.began=performance.now();
  try{
   const surface=document.createElement('canvas');
   surface.width=surface.height=512;
   const scratch=surface.getContext('2d');
   if(!scratch)throw Error('canvas');
   const native=c;
   try{
    c=scratch;c.lineJoin=c.lineCap='round';
    const project=(x,y,z)=>({x:256+(x-z)*22,y:285-(x+z)*16-y*20});
    for(const age of [.04,.16,.24,.31]){
     c.save();fog({tx:0,tz:0,radius:4.5},age,age/4,project,()=>20);c.restore();
     c.save();c.translate(256,115);c.scale(20,20);
     c.globalAlpha=clamp((1-age/.35)*2.6);
     spire237(0,.28,1.47,-.25,1.07,.35);
     glow(0,0,.78,'#ff152a');stamp('star_05',0,.05,1.15+Math.sin(age*17)*.27,1.06,0,.91);
     c.restore();
    }
    for(const age of [.02,.12,.39]){
     c.save();convertWave({x:0,z:0},age,age/.52,project,()=>20);c.restore();
     c.save();emerge237({x:340,y:334},18,age,true);c.restore();
    }
    bloodImpact(188,260,18,.14);
    stream237({x:68,y:245},{x:421,y:190},18,.35,'attack');
   }finally{c=native}
   // Request asynchronous rasterization. No readback from the live HUD,
   // no extra combat tick, sounds, or events and no dependency on its success.
   surface.toBlob(blob=>{
    perf253.warm=blob?'ready':'skipped';perf253.done=performance.now();
    surface.width=surface.height=1;
   });
  }catch(err){perf253.warm='skipped';perf253.error=String(err)}
 }
 window.__PERF253={status:()=>({...perf253,filtered:courtSoft250.size,stun:buffers.has('wash:stun')})};
 if(new URLSearchParams(location.search).get('dukeTrial234')==='1'){
  prepareMasks();loadingMasks?.then(primeCourt253);
 }
 window.__DUKE234_VISUAL={paint,`);
 once('courtBank234.set(key,buf);courtRetry234.delete(key);',`courtBank234.set(key,buf);courtRetry234.delete(key);
    if(courtCues234.q.some(cue=>cue[0]===key))setTimeout(()=>{
     if(!audioCtx||audioCtx!==ctx||ctx.state==='closed')return;
     veil250(buf);
     if(!buffers.has('wash:stun'))buffers.set('wash:stun',wash250(ctx,'stun',courtShape250.stun));
    },0);`);
 // A desktop-only frame should not force layout to compute the hidden
 // mobile panel state. Run the original cleanup once on each mode switch.
 once('const m=MOBILE149O;if(now-m.lastHud<100)return;m.lastHud=now;',`const m=MOBILE149O;if(now-m.lastHud<100)return;m.lastHud=now;
 if(!m.enabled&&m.desktopHidden253)return;
 m.desktopHidden253=!m.enabled;`);
 require('./hud.cjs')(once);
 require('./combat.cjs')(once,(a,b,n)=>{assert.equal(rt.split(a).length-1,n,a.slice(0,65));rt=rt.replaceAll(a,b)});
 return rt;
};

