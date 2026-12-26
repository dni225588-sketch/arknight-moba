/* AIM229_BEGIN */
// All sizes below are CSS pixels. Only the existing world-space outlines decide
// where the effect ends. The chromatic rim is decorative, not a second radius.
const ready229 = {edge:'#66fff0', ink:'#042a42', core:'#f1fffe', fill:'rgba(0,90,181,.22)', band:'rgba(0,179,219,.32)'};
const limit229 = {edge:'#ffae6a', ink:'#562133', core:'#fff1c7', fill:'rgba(205,54,22,.21)', band:'rgba(255,115,37,.36)'};
const fire229 = {edge:'#ffd080', ink:'#502130', core:'#fff6d7', fill:'rgba(202,60,17,.25)', band:'rgba(255,126,49,.35)'};
const orbit229 = {edge:'#d1f6ff', ink:'rgba(3,29,53,.9)'};
const breaks229 = [13,7];
const solid229 = [];

function orbitStroke229(g, c=orbit229) {
  // Leave real gaps between dashes so the range isn't read as a hit boundary.
  g.lineCap='butt';
  g.lineJoin='round';
  g.setLineDash(breaks229);
  g.strokeStyle=c.ink;
  g.lineWidth=3.6;
  g.stroke();
  g.strokeStyle=c.edge;
  g.lineWidth=1.7;
  g.stroke();
  g.setLineDash(solid229);
}

function field229(g,c) {
  g.lineCap=g.lineJoin='round';
  g.fillStyle=c.fill;
  g.fill();
  g.strokeStyle=c.band;
  g.lineWidth=9;
  g.stroke();
  strokeAim227(g,c.edge,2.35,false,c.ink);
}

// A compact hollow sight avoids the world-scaled cross covering small units.
function sight229(g,x,y,c) {
  g.save();
  g.translate(x,y);
  g.beginPath();
  for(let i=0;i<4;i++){
    g.moveTo(9,0);g.lineTo(14,0);
    g.rotate(Math.PI/2);
  }
  strokeAim227(g,c.core,2,false,c.ink);
  g.rotate(Math.PI/4);
  g.beginPath();
  g.rect(-4,-4,8,8);
  g.fillStyle=c.ink;g.fill();
  strokeAim227(g,c.edge,1.8,false,c.ink);
  g.fillStyle=c.core;g.fillRect(-1.3,-1.3,2.6,2.6);
  g.restore();
}

// Project the endpoints before orienting the arrow. Using a world-space angle
// on the screen skews the arrow whenever the camera tilts.
function arrow229(g,origin,end,c,shaft=true) {
  const dx=end.x-origin.x,dy=end.y-origin.y,len=Math.hypot(dx,dy);
  if(len<21) {sight229(g,end.x,end.y,c);return;}
  g.save();
  g.translate(end.x,end.y);g.rotate(Math.atan2(dy,dx));
  const size=Math.min(18,len*.42);
  if(shaft&&len>size+12){
    g.beginPath();
    g.moveTo(9-len,0);g.lineTo(-size*.64,0);
    strokeAim227(g,c.edge,2,false,c.ink);
  }
  g.beginPath();
  g.moveTo(0,0);g.lineTo(-size,-size*.54);g.lineTo(-size*.69,0);g.lineTo(-size,size*.54);
  g.closePath();g.lineJoin='round';
  g.strokeStyle=c.ink;g.lineWidth=3.7;g.stroke();
  g.fillStyle=c.core;g.fill();
  if(len>50){
    g.beginPath();
    g.moveTo(-size-7,-7);g.lineTo(-size,0);g.lineTo(-size-7,7);
    strokeAim227(g,c.edge,2.4,false,c.ink);
  }
  g.restore();
}

// Project into two reusable points, separate from the vector used to trace rings.
const from229 = new THREE.Vector3(), to229 = new THREE.Vector3();
function at229(v,x,y,z){
  v.set(x,y,z).project(camera);
  v.x=(1+v.x)*cssW*.5;
  v.y=(1-v.y)*cssH*.5;
  return v;
}
function target229(active){
  const c=active.clamped?limit229:ready229;
  if(rangeRing.visible){
    uctx.beginPath();
    ringAim227(rangeRing.position,rangeRing.scale.x,72);
    orbitStroke229(uctx);
  }
  const {start,count}=tacticalAimLineGeo.drawRange;
  const v=tacticalAimLineGeo.attributes.position.array, base=start*3;
  const edge=(i,move=false)=>{
    const k=base+i*3;
    pointAim227(v[k],v[k+1],v[k+2],move);
  };
  const origin=at229(from229,charX,.16,charZ);
  // Read the final cursor, including Swire's ally-target override.
  const aim=cursorDot.position;
  const end=at229(to229,aim.x,aim.y,aim.z);
  const line=active.shape==='line',cone=active.shape==='cone';
  uctx.beginPath();
  if(line){
    // Two rails, then 24 interleaved pairs of round end/start cap segments.
    // Join their actual vertices into a single path, without the old crosshair.
    edge(2,true);edge(3);
    for(let j=5;j<100;j+=4)edge(j);
    edge(0);
    for(let j=7;j<100;j+=4)edge(j);
    uctx.closePath();
    field229(uctx,c);
    if(tgtDisk.visible){
      uctx.beginPath();ringAim227(aim,tgtDisk.scale.x,64);
      field229(uctx,c);
    }
    arrow229(uctx,origin,end,c);
  }else if(cone){
    // Two radii, then 48 arc segments. Extra segmented rings are distinct
    // ongoing/hero areas (Hoshiguma and Zuo Le), not part of the sector fill.
    edge(0,true);edge(1);
    for(let j=5;j<100;j+=2)edge(j);
    uctx.closePath();
    field229(uctx,c);
    if(count>108){
      uctx.beginPath();
      for(let j=100;j<count-8;j+=2){edge(j,true);edge(j+1);}
      strokeAim227(uctx,'#ffe899',1.9,false,'#4d3517');
    }
    const middle=base+51*3;
    at229(end,v[middle],v[middle+1],v[middle+2]);
    end.x=origin.x+(end.x-origin.x)*.83;
    end.y=origin.y+(end.y-origin.y)*.83;
    arrow229(uctx,origin,end,c,false);
  }else{
    if(active.shape==='square'){
      for(let i=0;i<count;i+=2)edge(i,i===0);
      uctx.closePath();
    }else{
      ringAim227(aim,tgtDisk.scale.x,64);
    }
    field229(uctx,c);
    if(cursorDot.visible)sight229(uctx,end.x,end.y,c);
  }
}
function mobileHint229(cancel) {
  const hint=document.getElementById('mobileHint149o');
  // Standard skills already have the bottom strip. Keep the independent
  // prompt for summoner spells and the doctor's deployment controller.
  const a=MOBILE149O.aim;
  if(!hint)return;
  const separate=a?.kind!=='skill'||(hero.key==='kaltsit'&&a.i<2);
  const mode=separate?'':'hidden';
  if(hint.style.visibility!==mode)hint.style.visibility=mode;
  if(!separate)return;
  const label=cancel?'松手取消 · 移出继续瞄准':'拖动瞄准 · 松手释放';
  if(hint.textContent!==label)hint.textContent=label;
}
/* AIM229_END */
