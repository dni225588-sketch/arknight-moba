/* MOBILE_CAPTURE188_BEGIN */
function mobileCapture149o(el,down,move,up){
 let owner=null,lastMove=null,lastEvent=null;
 const touch=e=>{if(e.pointerType==='touch')MOBILE149O.lastTouch=performance.now();};
 const finish=(e,cancelled=false)=>{
  if(owner===null||e.pointerId!==owner)return;
  const id=owner;owner=null;delete el.dataset.pointerOwner188;
  if(e.cancelable)e.preventDefault();e.stopPropagation?.();
  up(e,cancelled);el.classList.remove('pressed149o');
  try{if(el.hasPointerCapture?.(id))el.releasePointerCapture(id);}catch{}
 };
 const update=e=>{
  if(owner===null||e.pointerId!==owner||lastEvent===e)return;
  lastEvent=e;lastMove=e;touch(e);if(e.cancelable)e.preventDefault();move?.(e);
 };
 el.__mobilePointerBinding188={owner:()=>owner,cancel:()=>{
  if(owner===null)return;
  finish({pointerId:owner,clientX:lastMove?.clientX||0,clientY:lastMove?.clientY||0,cancelable:false,stopPropagation(){}},true);
 }};
 el.addEventListener('pointerdown',e=>{
  if(e.pointerType==='mouse'&&e.button!==0)return;
  if(owner!==null)return;
  if(e.cancelable)e.preventDefault();e.stopPropagation();touch(e);
  if(down(e)===false)return;
  owner=e.pointerId;lastMove=e;el.dataset.pointerOwner188=String(owner);el.classList.add('pressed149o');
  try{el.setPointerCapture(owner);}catch{}
 },{passive:false});
 el.addEventListener('pointermove',update,{passive:false});
 // Window fallback preserves a drag outside the control even on WebViews
 // whose pointer capture fails; every handler checks its own pointer id.
 window.addEventListener('pointermove',update,{capture:true,passive:false});
 window.addEventListener('pointerup',e=>finish(e,false),{capture:true,passive:false});
 for(const type of ['pointercancel','lostpointercapture'])window.addEventListener(type,e=>finish(e,true),{capture:true,passive:false});
 el.addEventListener('contextmenu',e=>e.preventDefault());
}
/* MOBILE_CAPTURE188_END */
