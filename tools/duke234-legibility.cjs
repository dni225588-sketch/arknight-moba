'use strict';
// BOSS-234-23. This is client presentation only. All visibility tests, damage
// merging, expiry and rendering order of the underlying effects stay intact.
const assert=require('node:assert/strict');
function createLabels211(){
 const boxes=[],pending=[],fixed=[];
 let sw=-1,sh=-1,summary,score,dim=false,due=0;
 // Leave a 44px touch target under the shorter landscape scoreboard.
 if(MOBILE_BOOT177){
  const style=document.createElement('style');
  style.textContent='@media (orientation:landscape){'+
   'html.mobile149o.mobile151.ui221 #matchSummary{top:calc(var(--m-safe-top) + 3px)!important;height:24px!important;min-height:24px!important;padding:0 5px!important;grid-template-columns:auto 1fr auto!important;grid-template-rows:24px!important;align-items:center!important;gap:3px!important;text-align:center!important;transition:opacity .11s linear}'+
   'html.mobile149o.mobile151.ui221 #matchSummary:after{content:"";position:absolute;inset:0 0 -20px;pointer-events:auto}'+
   'html.mobile149o.mobile151.ui221 #matchSummary .mobileTeamScore151{font-size:13px!important;gap:4px!important}'+
   'html.mobile149o.mobile151.ui221 #matchSummary>strong{font-size:11px!important;letter-spacing:0!important}'+
   'html.mobile149o.mobile151.ui221 #matchSummary .mobileKda151{grid-column:3!important;grid-row:1!important;letter-spacing:0!important}'+
   'html.mobile149o.mobile151.ui221 #matchSummary .mobileKda151 small{margin-left:3px!important}'+
   'html.mobile149o.mobile151.ui221 #matchSummary[data-behind211]:not(:active){opacity:.35!important}}';
  document.head.appendChild(style);
 }
 function begin(){
  boxes.length=pending.length=0;dim=false;
  const now=performance.now();
  if(sw!==cssW||sh!==cssH||now>=due){
   sw=cssW;sh=cssH;due=now+500;fixed.length=0;score=null;
   for(const id of ['matchSummary','tacticalRoster163','combatDock','mobileMinimap149o']){
    const el=document.getElementById(id);if(!el)continue;
    const b=el.getBoundingClientRect();
    if(!(b.width>0&&b.height>0)||b.width>sw*.95)continue;
    const item={x:b.left-2,y:b.top-2,w:b.width+4,h:b.height+4};
    fixed.push(item);
    if(id==='matchSummary'){summary=el;score=item;}
   }
  }
  for(const r of fixed)boxes.push(r);
 }
 function body(p,halfWidth,height){
  if(!MOBILE_BOOT177||!score||dim)return;
  if(p.x+halfWidth>score.x&&p.x-halfWidth<score.x+score.w&&p.y<score.y+score.h&&p.y+height>score.y)dim=true;
 }
 function reserve(x,y,w,h){
  if(!(x+w>0&&y+h>0&&x<sw&&y<sh))return;
  boxes.push({x,y,w,h});
 }
 // Bars stay centred on their unit when possible. For numbers, try offsets
 // on both sides before stacking higher. Prefer the last free offset so an
 // older number does not jump back and forth when a neighbouring hit fades.
 function place(x,y,w,h,prior,compact=false){
  const gutter=2,step=Math.min(96,w+6);
  let best=Infinity,xx=x,yy=y;
  if(x+w<0||x>sw||y+h<-8||y>sh)return {x,y};
  function scan(testX,testY,sign){
   const left=Math.max(2,Math.min(sw-2-w,testX)),dx=Math.abs(left-x);
   let top=Math.max(2,Math.min(sh-2-h,testY));
   for(let pass=0;pass<10;pass++){
    const cost=dx*(compact?1.55:.85)+Math.abs(top-y)*(sign>0?1.8:1);
    if(top<2||top+h>sh-2||cost>=best)return;
    let next=top;
    for(let i=boxes.length-1;i>=0;i--){
     const r=boxes[i];
     if(left>=r.x+r.w+gutter||left+w+gutter<=r.x||top>=r.y+r.h+gutter||top+h+gutter<=r.y)continue;
     next=sign>0?Math.max(next,r.y+r.h+gutter):Math.min(next,r.y-h-gutter);
    }
    if(next===top){xx=left;yy=top;best=cost;return;}
    top=next;
   }
  }
  if(prior?.slot211)scan(x+prior.slot211.x,y+prior.slot211.y,-1);
  if(best===Infinity){
   scan(x,y,-1);
   if(best>step*.8){scan(x-step,y,-1);scan(x+step,y,-1);}
   if(best>h*2){scan(x,y,1);scan(x-step,y,1);scan(x+step,y,1);}
   if(best===Infinity){for(let k=2;k<=4&&best===Infinity;k++){scan(x-k*step,y,-1);scan(x+k*step,y,-1);}}
  }
  if(prior)prior.slot211={x:xx-x,y:yy-y};
  reserve(xx,yy,w,h);
  return {x:xx,y:yy};
 }
 function leader(a,b,x,y){
  if(Math.abs(a-x)+Math.abs(b-y)<8)return;
  uctx.save();uctx.strokeStyle='rgba(225,239,247,.53)';uctx.lineWidth=.75;
  uctx.beginPath();uctx.moveTo(a,b);uctx.lineTo(x,y);uctx.stroke();uctx.restore();
 }
 function health(a){
  const p=worldToScreen(a[0],a[1],a[2]);
  if(p.x<-75||p.x>sw+75||p.y<-80||p.y>sh+100)return;
  const ppw=pxPerWorld(a[0],a[2]),w=Math.max(44,Math.min(300,ppw*4.6)),h=Math.max(7,Math.min(15,w*.12));
  body(p,w*.46,Math.max(h,a[1]*ppw));
  const mh=Math.max(4,h*.5),bottom=p.y-Math.max(6,ppw*.4),rows=a[15]||[],status=a[14];
  const nameHalf=String(a[7]||'').length*Math.max(10,h)*.5+1;
  const left=p.x-Math.max(nameHalf,w*.5+(a[3]>0?h+7:0))-2;
  let right=p.x+Math.max(nameHalf,w*.5)+2;
  if(a[11]>0&&a[5]>0)right=Math.max(right,p.x+w*(Math.min(1,a[4]/a[5])+Math.min(1,a[11]/a[5])-.5)+2);
  let y=bottom-h-(a[7]?Math.max(10,h)+Math.max(2,h*.3)+3:2),end=bottom+(a[10]>0?mh+4:3);
  for(const row of rows){if(row.above149y)y-=10;else end+=mh+3;right=Math.max(right,p.x+w*.5+45);}
  if(status&&(status.stun>0||status.ignite>0||status.exhaust>0))end+=Math.max(13,h+5)+6;
  const r=place(left,y,right-left,end-y,null,true),dx=r.x-left,dy=r.y-y;
  if(dx||dy){leader(p.x,bottom,p.x+dx,bottom+dy);uctx.translate(dx,dy);}
 }
 function troop(p,r,w,h){
  const n=place(r.x-1,r.y-1,w+2,h+2,null,true);
  r.x=n.x+1;r.y=n.y+1;r.distance=Math.hypot(r.x+w/2-p.x,r.y+h-p.y);
 }
 function above(x,y,w,h,draw){
  pending.push({x,y,w,h,draw});
 }
 function flush(){
  for(const b of pending){
   const r=place(b.x,b.y,b.w,b.h,null,true);
   leader(b.x+b.w/2,b.y+b.h,r.x+b.w/2,r.y+b.h);
   uctx.save();uctx.translate(r.x-b.x,r.y-b.y);b.draw();uctx.restore();
  }
  pending.length=0;
  if(summary&&MOBILE_BOOT177&&summary.hasAttribute('data-behind211')!==dim)summary.toggleAttribute('data-behind211',dim);
 }
 function number(p,d,size){
  const w=Math.ceil(uctx.measureText(String(d.text)).width)+4;
  const icon=d.currency&&lmdIcon8.complete&&lmdIcon8.naturalWidth?29:0;
  const h=Math.max(size+5,icon?24:0),left=p.x-w*.5-icon,top=p.y-h+2;
  const r=place(left,top,w+icon,h,d);
  p.x=r.x+w*.5+icon;p.y=r.y+h-2;
 }
 return {begin,health,body,troop,above,flush,number};
}

const pairs=[
 ['function drawUI(){uctx.globalAlpha=1;',
  '/* LABELS211_BEGIN */\nconst labels211=('+createLabels211.toString()+')();\n/* LABELS211_END */\nfunction drawUI(){labels211.begin();uctx.globalAlpha=1;'],
 ['drawHealthBarBody13(...args)}finally{uctx.restore()}','labels211.health(args);drawHealthBarBody13(...args)}finally{uctx.restore()}'],
 ['const p=worldToScreen(m.x,(m.barY||4.5)*CHAR_SCALE,m.z);if(p.x<0',
  'const p=worldToScreen(m.x,(m.barY||4.5)*CHAR_SCALE,m.z);labels211.body(p,16,44);if(p.x<0'],
 ['m._minion194BarRow=r.row;','labels211.troop(anchor,r,w,h);m._minion194BarRow=r.row;'],
 // Queue only the overhead portion. The spin, flash and impact stay on the floor.
 ["c.fillStyle='#140f19';c.fillRect(x-1,y-1,w+2,bh+2);",
  "labels211.above(x-1,y-1,w+2,bh+2,()=>{c.fillStyle='#140f19';c.fillRect(x-1,y-1,w+2,bh+2);"],
 ["c.fillStyle='rgba(255,255,255,.54)';c.fillRect(x,y,w*ratio,1);",
  "c.fillStyle='rgba(255,255,255,.54)';c.fillRect(x,y,w*ratio,1);});"],
 ['for(let i=0;i<u.badBlood234;i++){','labels211.above(p.x-u.badBlood234*r*1.5-1,p.y+6-r,u.badBlood234*r*3+2,r*2+4,()=>{for(let i=0;i<u.badBlood234;i++){'],
 ["dot(x,p.y+8,r,'#ff5669');","dot(x,p.y+8,r,'#ff5669');}});{"],
 ['if(mark===u.id||u.duke234?.possessed)crown(p.x,p.y-30,Math.max(8,Math.min(15,h*.78)));',
  'if(mark===u.id||u.duke234?.possessed){const r=Math.max(8,Math.min(15,h*.78));labels211.above(p.x-r*1.4,p.y-30-r*1.7,r*2.8,r*2.7,()=>crown(p.x,p.y-30,r));}'],
 ['if(!SET21.floating)damageNums.length=0;for(let i=damageNums.length-1;i>=0;i--){const d=damageNums[i];if(d.age>1.1){damageNums.splice(i,1);continue}',
  'labels211.flush();if(!SET21.floating)damageNums.length=0;for(let i=0;i<damageNums.length;i++){const d=damageNums[i];if(d.age>1.1){damageNums.splice(i--,1);continue}'],
 ['if(d.age>1.1){damageNums.splice(i,1);continue}const p=worldToScreen(d.x,d.y+d.age*2.2,d.z);',
  'const p=worldToScreen(d.x,d.y+d.age*2.2,d.z);if(p.x<-100||p.x>cssW+100||p.y<0||p.y>cssH+48)continue;'],
 ["uctx.font='bold '+(d.critical160?32:d.heal160?21:20)+'px \"Microsoft YaHei\", sans-serif';",
  "const size211=d.critical160?(MOBILE_BOOT177?22:28):MOBILE_BOOT177?14:(d.heal160?19:18);uctx.font='bold '+size211+'px \"Microsoft YaHei\", sans-serif';labels211.number(p,d,size211);"],
 ["uctx.fillText(txt,p.x+1,p.y+1);uctx.fillStyle=\"#7fd8ff\";","labels211.number(p,{text:txt},13);uctx.fillText(txt,p.x+1,p.y+1);uctx.fillStyle=\"#7fd8ff\";"]
];
function patchLegibility(runtime,reverse=false){
 for(const pair of (reverse?[...pairs].reverse():pairs)){
  const [a,b]=reverse?[pair[1],pair[0]]:pair;
  const i=runtime.indexOf(a);
  assert(i>=0&&i===runtime.lastIndexOf(a),'BOSS-234-23 ambiguous label anchor '+a.slice(0,95));
  runtime=runtime.slice(0,i)+b+runtime.slice(i+a.length);
 }
 return runtime;
}
module.exports={patchLegibility};

