'use strict';
// RELEASE-205-R2. Fix the live battlefield's scale without changing camera
// translation, unit visibility, replay controls, or standalone inspection tools.
const assert=require('node:assert/strict'),vm=require('node:vm');
const BEGIN='/* VIEW_LOCK205_BEGIN */',END='/* VIEW_LOCK205_END */';
const DEFAULT_ZOOM=2.2;
const WHEEL_OLD='window.addEventListener("wheel",function(e){if(e.target&&e.target.tagName!=="CANVAS")return;camZoom=Math.max(.5,Math.min(4,camZoom*(e.deltaY>0?.9:1.1)));camera.zoom=camZoom;camera.updateProjectionMatrix();e.preventDefault()},{passive:false});';
const WHEEL_NEXT='window.addEventListener("wheel",function(e){if(e.target&&e.target.tagName!=="CANVAS")return;if(!viewLockScope205()){camZoom=Math.max(.5,Math.min(4,camZoom*(e.deltaY>0?.9:1.1)));camera.zoom=camZoom;camera.updateProjectionMatrix();}if(e.cancelable)e.preventDefault()},{passive:false});';
const RESIZE_OLD='camera.top=frustumH/2;camera.bottom=-frustumH/2;camera.zoom=camZoom;camera.updateProjectionMatrix();updateCamPose();';
const RESIZE_NEXT='camera.top=frustumH/2;camera.bottom=-frustumH/2;camZoom=viewLockZoom205(camZoom);camera.zoom=camZoom;camera.updateProjectionMatrix();updateCamPose();';
const DEATH_OLD='clearDeathCamera39();follow=true;mapView=false;camZoom=deathCamera39.zoom;camera.zoom=camZoom;camera.updateProjectionMatrix();';
const DEATH_NEXT='clearDeathCamera39();follow=true;mapView=false;camZoom=viewLockZoom205(deathCamera39.zoom);camera.zoom=camZoom;camera.updateProjectionMatrix();';
// The inherited entry already reset to2.2. Bind that boundary explicitly so a
// future composition cannot silently remove the reset and carry a menu value.
const ENTRY_OLD='charX=me.x;charZ=me.z;follow=true;mapView=false;camZoom=2.2;resize()}function lanSync(snap)';
const ENTRY_NEXT='charX=me.x;charZ=me.z;follow=true;mapView=false;camZoom=viewLockZoom205(2.2);resize()}function lanSync(snap)';
const ANCHOR='window.addEventListener("wheel",function(e){if(e.target&&e.target.tagName!=="CANVAS")return;';

function viewLockReplay205(){try{return !!REPLAY165.active;}catch{return false;}}
function viewLockPreview205(){
 // Explicit offline diagnostic pages retain their inspection cameras. A real
 // authenticated room does not become a diagnostic page merely by adding a URL.
 try{if(LAN.token)return false;}catch{}
 try{for(const [key]of qq)if(/^qa/i.test(key)||key==='demo'||key==='expTest')return true;}catch{}
 return false;
}
function viewLockScope205(){
 if(viewLockReplay205()||viewLockPreview205())return false;
 try{return !!(LAN.active||local23);}catch{return false;}
}
function viewLockZoom205(value){return viewLockScope205()?2.2:value;}
function viewLockBrowserWheel205(e){
 if(!(e.ctrlKey||e.metaKey)||!viewLockScope205())return;
 if(e.cancelable)e.preventDefault();
}
function viewLockTouch205(e){
 if(!viewLockScope205())return;
 if(e.type.startsWith('gesture')||(e.touches?.length||0)>1){if(e.cancelable)e.preventDefault();}
}
function viewLockInspect205(){
 return{locked:viewLockScope205(),replay:viewLockReplay205(),inspectionPreview:viewLockPreview205(),defaultZoom:2.2,zoom:camera.zoom,targetZoom:camZoom,mapView,follow,projection:{left:camera.left,right:camera.right,top:camera.top,bottom:camera.bottom},viewport:{width:cssW,height:cssH},browserScale:window.visualViewport?.scale||1};
}
const CODE=[viewLockReplay205,viewLockPreview205,viewLockScope205,viewLockZoom205,viewLockBrowserWheel205,viewLockTouch205,viewLockInspect205].map(fn=>fn.toString()).join('\n')+`
window.addEventListener('wheel',viewLockBrowserWheel205,{capture:true,passive:false});
for(const type of ['touchstart','touchmove','gesturestart','gesturechange'])window.addEventListener(type,viewLockTouch205,{capture:true,passive:false});
window.__VIEW_LOCK205=Object.freeze({inspect:viewLockInspect205});
`;
const BLOCK='\n'+BEGIN+'\n'+CODE+'\n'+END+'\n';
function once(s,from,to){assert.equal(s.split(from).length,2,'Missing/duplicate VIEW-205 anchor: '+from.slice(0,95));return s.replace(from,to);}
function stripRuntime(source){
 if(!source.includes(BEGIN)){assert(!source.includes(END)&&!source.includes(WHEEL_NEXT)&&!source.includes(RESIZE_NEXT)&&!source.includes(DEATH_NEXT)&&!source.includes(ENTRY_NEXT),'Orphan view-lock patch');return source;}
 let s=once(source,BLOCK,'');s=once(s,WHEEL_NEXT,WHEEL_OLD);s=once(s,RESIZE_NEXT,RESIZE_OLD);s=once(s,DEATH_NEXT,DEATH_OLD);s=once(s,ENTRY_NEXT,ENTRY_OLD);
 assert(!s.includes(BEGIN)&&!s.includes(END));return s;
}
function patchRuntime(source){
 const base=stripRuntime(source);let s=once(base,WHEEL_OLD,BLOCK+WHEEL_NEXT);s=once(s,RESIZE_OLD,RESIZE_NEXT);s=once(s,DEATH_OLD,DEATH_NEXT);s=once(s,ENTRY_OLD,ENTRY_NEXT);
 new vm.Script(s,{filename:'release205-view-lock.js'});assert.equal(stripRuntime(s),base,'View lock must reverse exactly');return s;
}
module.exports={BEGIN,END,DEFAULT_ZOOM,WHEEL_OLD,WHEEL_NEXT,RESIZE_OLD,RESIZE_NEXT,DEATH_OLD,DEATH_NEXT,ENTRY_OLD,ENTRY_NEXT,BLOCK,CODE,viewLockReplay205,viewLockPreview205,viewLockScope205,viewLockZoom205,viewLockBrowserWheel205,viewLockTouch205,viewLockInspect205,patchRuntime,stripRuntime};
