/* TARGETING181_BEGIN: minimap movement, camera modes, enemy hover outline and LOL A-key attack. */
const CAMERA_MODE_KEY181='ark-camera-mode181';
function cameraInitialMode181(){try{return localStorage.getItem(CAMERA_MODE_KEY181)==='free'?'free':'locked'}catch{return'locked'}}
const TARGETING181={attackHeld:false,attackRangeUntil:0,hover:null,miniGoal:null,viewPoint:null,freePoint:null,viewDragging:false,spaceHeld:false,cameraMode:cameraInitialMode181(),edgeX:innerWidth/2,edgeY:innerHeight/2,edgeTarget:null,lastCameraTick:performance.now(),lastMiniMove:0,lastAttack:0};
function minimapRect181(){
 const mobile=mobileDevice149o(),size=mobile?Math.min(116,Math.max(92,Math.round(cssH*.25))):Math.min(190,Math.round(Math.min(cssW,cssH)*.24));
 const safe=mobile?parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--m-safe-left'))||0:0;
 const safeTop=mobile?parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--m-safe-top'))||0:0;
 const cx=mobile?safe+8+size/2:cssW-20-size/2,cy=mobile?safeTop+8+size/2:cssW<1150?186+size/2:cssH-20-size/2;
 return {size,cx,cy,left:cx-size/2,top:cy-size/2,right:cx+size/2,bottom:cy+size/2};
}
function minimapPoint181(clientX,clientY){
 const r=minimapRect181();if(clientX<r.left||clientX>r.right||clientY<r.top||clientY>r.bottom)return null;
 return {x:Math.max(-mapHX(),Math.min(mapHX(),(r.cy-clientY)/r.size*mapHX()*2.3)),z:Math.max(-mapHZ(),Math.min(mapHZ(),(clientX-r.cx)/r.size*mapHZ()*2.3))};
}
function unitCandidates181(){
 const out=[...new Set([...enemies,...minions,...MAP_OBJS])].filter(u=>u&&u.alive&&(u.team==='E'||u.team==null)&&!u.chess23&&isVisible(u));
 if(MAP.layout!=="ark-three-lane"&&dummy?.alive)out.push(dummy);return out;
}
function attackRange181(){const r=LAN.active?Number(LAN.me?.range):NaN;return Number.isFinite(r)&&r>0?r:effRange();}
function playerPosition181(){return LAN.active&&LAN.me?{x:LAN.me.x,z:LAN.me.z}:{x:charX,z:charZ};}
function targetBounds181(u){
 const ground=worldToScreen(u.x,.15,u.z),height=(u.barY||u.type?.barY||(u.type?.isHero?8.2:5.8))*CHAR_SCALE,top=worldToScreen(u.x,height,u.z);
 const h=Math.max(24,Math.abs(ground.y-top.y)*.8),w=Math.max(18,h*(u.type?.isHero ? .48 : .38));
 return {x:(ground.x+top.x)/2,y:(ground.y+top.y)/2,rx:w,ry:h*.58};
}
function hoverTarget181(){
 const mx=(mouseNDC.x*.5+.5)*cssW,my=(1-(mouseNDC.y*.5+.5))*cssH;let best=null,score=1.35;
 for(const u of unitCandidates181()){const b=targetBounds181(u),d=Math.hypot((mx-b.x)/b.rx,(my-b.y)/b.ry);if(d<score){score=d;best=u;}}
 return best;
}
function issueAttack181(now=performance.now()){
 const p=playerPosition181(),range=attackRange181()+1,mouse={x:mouseWorld.x,z:mouseWorld.z};
 const target=unitCandidates181().filter(u=>Math.hypot(u.x-p.x,u.z-p.z)<=range).sort((a,b)=>Math.hypot(a.x-mouse.x,a.z-mouse.z)-Math.hypot(b.x-mouse.x,b.z-mouse.z)||Math.hypot(a.x-p.x,a.z-p.z)-Math.hypot(b.x-p.x,b.z-p.z))[0];
 if(!target)return null;TARGETING181.lastAttack=now;TARGETING181.hover=target;
 if(LAN.active)lanCmd({type:'attack',p:{x:target.x,z:target.z}});else{atkQueued=true;if(mode==='idle'||mode==='walk'||mode===''){mode='';setMode('attack');}}
 return target;
}
function drawAttackRange181(){
 if(!TARGETING181.attackHeld&&performance.now()>=TARGETING181.attackRangeUntil)return;const p=playerPosition181(),r=attackRange181();uctx.save();uctx.strokeStyle='rgba(255,84,84,.92)';uctx.lineWidth=2;uctx.setLineDash([8,5]);uctx.shadowColor='rgba(255,45,45,.75)';uctx.shadowBlur=8;uctx.beginPath();
 for(let i=0;i<=64;i++){const a=i/64*Math.PI*2,s=worldToScreen(p.x+Math.cos(a)*r,.15,p.z+Math.sin(a)*r);if(i)uctx.lineTo(s.x,s.y);else uctx.moveTo(s.x,s.y);}uctx.closePath();uctx.stroke();uctx.restore();
}
function drawTargetOutline181(){
 const u=TARGETING181.hover=hoverTarget181();if(!u)return;const b=targetBounds181(u),a=Math.PI*.42,left=Math.PI-a;
 const brackets=()=>{uctx.beginPath();uctx.ellipse(b.x,b.y,b.rx,b.ry,0,-a,a);uctx.moveTo(b.x+b.rx*Math.cos(left),b.y+b.ry*Math.sin(left));uctx.ellipse(b.x,b.y,b.rx,b.ry,0,left,Math.PI+a);};
 uctx.save();uctx.strokeStyle='#ff3b3b';uctx.lineWidth=4;uctx.lineCap='round';uctx.shadowColor='#ff2020';uctx.shadowBlur=12;brackets();uctx.stroke();uctx.shadowBlur=0;uctx.strokeStyle='rgba(255,220,220,.92)';uctx.lineWidth=1.25;brackets();uctx.stroke();uctx.restore();
}
const drawUI181=drawUI;drawUI=function(){drawUI181.apply(this,arguments);drawAttackRange181();drawTargetOutline181();};
const updateCamPose181=updateCamPose;updateCamPose=function(){
 const now=performance.now(),dt=Math.min(.05,Math.max(0,(now-TARGETING181.lastCameraTick)/1e3));TARGETING181.lastCameraTick=now;cameraEdgeTick181(dt);
 if(mapView)return updateCamPose181.apply(this,arguments);
 const temporary=TARGETING181.viewDragging&&TARGETING181.viewPoint,v=TARGETING181.spaceHeld?null:temporary||(TARGETING181.cameraMode==='free'?TARGETING181.freePoint:null);
 if(!v){follow=true;return updateCamPose181.apply(this,arguments);}
 follow=false;
 if(MAP.view9){az=MAP.view9.az;el=MAP.view9.el}else az=Math.PI*.25;const tgt=new THREE.Vector3(v.x,0,v.z),off=cameraBasis().off.clone().multiplyScalar(320);camera.position.copy(tgt).add(off);camera.lookAt(tgt);
};
function cameraPointClamp181(p){return{x:Math.max(-mapHX(),Math.min(mapHX(),p.x)),z:Math.max(-mapHZ(),Math.min(mapHZ(),p.z))};}
function cameraHud181(){
 let b=document.getElementById('cameraMode181');const host=document.querySelector('.tacticalTools');if(!b&&host){b=document.createElement('button');b.id='cameraMode181';b.type='button';b.setAttribute('data-tool','camera');b.addEventListener('pointerdown',e=>e.stopPropagation());b.onclick=()=>cameraModeSet181(TARGETING181.cameraMode==='locked'?'free':'locked');host.prepend(b);}if(b){b.textContent=TARGETING181.cameraMode==='locked'?'镜头锁定':'自由镜头';b.title='Y 切换镜头模式 · 空格按住回到角色';b.setAttribute('aria-label',b.textContent+'，按 Y 切换');}
}
function cameraModeSet181(mode,announce=true){
 TARGETING181.cameraMode=mode==='free'?'free':'locked';TARGETING181.spaceHeld=false;TARGETING181.viewPoint=null;mapView=false;
 if(TARGETING181.cameraMode==='free'){TARGETING181.freePoint=cameraPointClamp181(playerPosition181());follow=false;}else{TARGETING181.freePoint=null;follow=true;}
 try{localStorage.setItem(CAMERA_MODE_KEY181,TARGETING181.cameraMode)}catch{}cameraHud181();updateCamPose();if(announce)notify21(TARGETING181.cameraMode==='locked'?'镜头已锁定：角色保持在画面中央':'自由镜头：鼠标移到画面边缘可滚屏');
}
function viewMinimap181(p){
 const point=cameraPointClamp181(p);TARGETING181.viewPoint=point;if(TARGETING181.cameraMode==='free')TARGETING181.freePoint={...point};follow=false;mapView=false;updateCamPose();
}
function cameraEdgeTick181(dt){
 if(TARGETING181.cameraMode!=='free'||TARGETING181.spaceHeld||TARGETING181.viewDragging||mapView||!inputGuardScope155())return;
 if(minimapPoint181(TARGETING181.edgeX,TARGETING181.edgeY))return;const t=TARGETING181.edgeTarget;if(t?.closest?.('button,input,textarea,select,[contenteditable],#settings21,#shop,#lanPanel,#combatDock,#trainingPanel176,#replay165'))return;
 const pad=Math.max(14,Math.min(28,Math.round(Math.min(cssW,cssH)*.028)));let sx=TARGETING181.edgeX<=pad?-1:TARGETING181.edgeX>=cssW-pad?1:0,sy=TARGETING181.edgeY<=pad?1:TARGETING181.edgeY>=cssH-pad?-1:0;if(!sx&&!sy)return;
 const len=Math.hypot(sx,sy)||1,b=cameraBasis(),step=42*Math.min(.05,Math.max(0,dt||0));sx/=len;sy/=len;const p=TARGETING181.freePoint||playerPosition181();TARGETING181.freePoint=cameraPointClamp181({x:p.x+(b.right.x*sx+b.forward.x*sy)*step,z:p.z+(b.right.z*sx+b.forward.z*sy)*step});follow=false;
}
const drawMinimap181=drawMinimap;drawMinimap=function(){
 drawMinimap181.apply(this,arguments);const r=minimapRect181(),toScreen=p=>({x:r.cx+p.z/(mapHZ()*2.3)*r.size,y:r.cy-p.x/(mapHX()*2.3)*r.size});
 const g=TARGETING181.miniGoal;if(g){const p=playerPosition181();if(Math.hypot(g.x-p.x,g.z-p.z)<1.5)TARGETING181.miniGoal=null;else{const s=toScreen(g);uctx.save();uctx.strokeStyle='#66e6ff';uctx.lineWidth=2;uctx.beginPath();uctx.arc(s.x,s.y,7,0,Math.PI*2);uctx.moveTo(s.x-10,s.y);uctx.lineTo(s.x+10,s.y);uctx.moveTo(s.x,s.y-10);uctx.lineTo(s.x,s.y+10);uctx.stroke();uctx.restore();}}
 const v=TARGETING181.viewPoint||(TARGETING181.cameraMode==='free'&&!TARGETING181.spaceHeld?TARGETING181.freePoint:null);if(v){const s=toScreen(v);uctx.save();uctx.strokeStyle='rgba(255,255,255,.9)';uctx.lineWidth=1.5;uctx.strokeRect(s.x-12,s.y-8,24,16);uctx.restore();}
};
const moveDir181=lolMoveDir21;lolMoveDir21=function(){if(TARGETING181.miniGoal&&!LAN.active){const p=playerPosition181(),dx=TARGETING181.miniGoal.x-p.x,dz=TARGETING181.miniGoal.z-p.z,d=Math.hypot(dx,dz);if(d<1.5){TARGETING181.miniGoal=null;return{x:0,z:0};}return{x:dx/d,z:dz/d};}return moveDir181.apply(this,arguments);};
function minimapMoveIssue181(p){
 const now=performance.now();if(now-TARGETING181.lastMiniMove<100)return;TARGETING181.lastMiniMove=now;stopAim();TARGETING181.attackHeld=false;TARGETING181.miniGoal=cameraPointClamp181(p);lolMoveTarget21=null;if(LAN.active)lanCmd({type:'moveTo',x:TARGETING181.miniGoal.x,z:TARGETING181.miniGoal.z});
}
function minimapPress181(e){
 if(e.button!==0&&e.button!==2)return false;const p=minimapPoint181(e.clientX,e.clientY);if(!p||!inputGuardScope155())return false;e.preventDefault();e.stopImmediatePropagation();
 if(e.button===2){minimapMoveIssue181(p);return true;}TARGETING181.attackHeld=false;TARGETING181.viewDragging=true;viewMinimap181(p);return true;
}
window.addEventListener('pointerdown',minimapPress181,{capture:true,passive:false});
window.addEventListener('mousedown',minimapPress181,{capture:true,passive:false});
function minimapPointerMove181(e){TARGETING181.edgeX=e.clientX;TARGETING181.edgeY=e.clientY;TARGETING181.edgeTarget=e.target;if(!TARGETING181.viewDragging)return;const p=minimapPoint181(e.clientX,e.clientY);if(!p)return;e.preventDefault();e.stopImmediatePropagation();viewMinimap181(p);}
window.addEventListener('pointermove',minimapPointerMove181,{capture:true,passive:false});
window.addEventListener('mousemove',minimapPointerMove181,{capture:true,passive:false});
function minimapRelease181(e){if(e.button!==0||!TARGETING181.viewDragging)return;TARGETING181.viewDragging=false;if(TARGETING181.cameraMode==='locked'){TARGETING181.viewPoint=null;follow=true;}else{TARGETING181.freePoint=TARGETING181.viewPoint?{...TARGETING181.viewPoint}:TARGETING181.freePoint;TARGETING181.viewPoint=null;follow=false;}updateCamPose();e.preventDefault();e.stopImmediatePropagation();}
window.addEventListener('pointerup',minimapRelease181,{capture:true,passive:false});
window.addEventListener('mouseup',minimapRelease181,{capture:true,passive:false});
for(const type of ['contextmenu','auxclick'])window.addEventListener(type,e=>{if(!minimapPoint181(e.clientX,e.clientY))return;e.preventDefault();e.stopImmediatePropagation();},{capture:true,passive:false});
window.addEventListener('keydown',e=>{
 if(inputGuardEditable155(e)||inputGuardComposing155(e))return;
 if(e.code==='KeyY'&&schemeIsLol21()&&inputGuardScope155()){e.preventDefault();e.stopImmediatePropagation();if(!e.repeat)cameraModeSet181(TARGETING181.cameraMode==='locked'?'free':'locked');return;}
 if(e.code==='Space'&&inputGuardScope155()){e.preventDefault();e.stopImmediatePropagation();TARGETING181.spaceHeld=true;TARGETING181.viewPoint=null;follow=true;mapView=false;updateCamPose();return;}
 if(!schemeIsLol21()&&/^(Key[WASD]|Arrow(Up|Down|Left|Right))$/.test(e.code)){TARGETING181.miniGoal=null;TARGETING181.viewPoint=null;follow=true;}
 if(e.code!=='KeyA'||!schemeIsLol21()||!inputGuardScope155())return;
 e.preventDefault();e.stopImmediatePropagation();TARGETING181.attackHeld=true;TARGETING181.attackRangeUntil=performance.now()+480;if(!e.repeat){const target=issueAttack181();if(target){TARGETING181.miniGoal=null;lolMoveTarget21=null;}}
},true);
window.addEventListener('keyup',e=>{if(e.code==='KeyA')TARGETING181.attackHeld=false;if(e.code==='Space'&&TARGETING181.spaceHeld){e.preventDefault();e.stopImmediatePropagation();TARGETING181.spaceHeld=false;if(TARGETING181.cameraMode==='free'){TARGETING181.freePoint=cameraPointClamp181(playerPosition181());follow=false;}updateCamPose();}},true);
window.addEventListener('blur',()=>{TARGETING181.attackHeld=false;TARGETING181.viewDragging=false;TARGETING181.spaceHeld=false;TARGETING181.edgeX=cssW/2;TARGETING181.edgeY=cssH/2;TARGETING181.edgeTarget=null;});
const lanFrame181=lanFrame;lanFrame=function(){return lanFrame181.apply(this,arguments);};
setTimeout(()=>{cameraHud181();cameraModeSet181(TARGETING181.cameraMode,false);},0);
window.__TARGETING181={state:()=>({attackHeld:TARGETING181.attackHeld,attackRangeVisible:TARGETING181.attackHeld||performance.now()<TARGETING181.attackRangeUntil,lastAttack:TARGETING181.lastAttack,hover:TARGETING181.hover?.id||TARGETING181.hover?.type?.name||null,miniGoal:TARGETING181.miniGoal&&{...TARGETING181.miniGoal},viewPoint:TARGETING181.viewPoint&&{...TARGETING181.viewPoint},freePoint:TARGETING181.freePoint&&{...TARGETING181.freePoint},viewDragging:TARGETING181.viewDragging,spaceHeld:TARGETING181.spaceHeld,cameraMode:TARGETING181.cameraMode,follow,guard:inputGuardScope155(),player:playerPosition181(),range:attackRange181()}),minimap:minimapPoint181,view:viewMinimap181,camera:cameraModeSet181,attack:issueAttack181};
/* TARGETING181_END */
