'use strict';
const assert = require('node:assert/strict');

// Draw once on the existing, DPR-scaled HUD, before health bars. The tactical
// meshes still own the fill. Read the finished segments (including overrides)
// instead of guessing the effective width, angle, target or shape a second time.
const ink = `
/* AIM227_BEGIN */
const aimVector227 = new THREE.Vector3();
function strokeAim227(ctx, color, width, dashed=false, outline='rgba(4,29,44,.92)') {
  ctx.lineJoin = ctx.lineCap = 'round';
  ctx.strokeStyle = outline;
  ctx.lineWidth = width + 2.4;
  ctx.stroke();
  if (dashed) ctx.setLineDash([9,6]);
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.stroke();
  if (dashed) ctx.setLineDash([]);
}
function pointAim227(x,y,z,move) {
  const v = aimVector227.set(x,y,z).project(camera);
  const px = (1+v.x)*cssW*.5, py = (1-v.y)*cssH*.5;
  if (move) uctx.moveTo(px,py); else uctx.lineTo(px,py);
}
function ringAim227(p,r,segments) {
  for (let i=0;i<segments;i++) {
    const a = i*Math.PI*2/segments;
    pointAim227(p.x+r*Math.cos(a),p.y,p.z+r*Math.sin(a),i===0);
  }
  uctx.closePath();
}
function drawAim227() {
  const active = indicatorGroup.visible && aiming>=0 && tacticalAimSnapshot;
  if (!active && !exuDash23?.visible) return;
  uctx.save();
  uctx.setLineDash([]);
  if (exuDash23?.visible) {
    const p = exuDash23.position;
    uctx.beginPath();
    pointAim227(p.x,p.y,p.z,true);
    const end = aimVector227.set(0,0,exuDash23.scale.z).applyQuaternion(exuDash23.quaternion).add(p);
    pointAim227(end.x,end.y,end.z,false);
    strokeAim227(uctx,'#a4ffca',1.8);
  }
  if (active) {
    if (rangeRing.visible) {
      uctx.beginPath();
      ringAim227(rangeRing.position,rangeRing.scale.x,72);
      strokeAim227(uctx,'#c6f5ff',1.6,true,'rgba(4,35,57,.80)');
    }
    uctx.beginPath();
    const vertices = tacticalAimLineGeo.attributes.position.array;
    const {start,count} = tacticalAimLineGeo.drawRange;
    for (let i=start*3,end=(start+count)*3;i<end;i+=6) {
      if (active.shape!=='square' || i===start*3) pointAim227(vertices[i],vertices[i+1],vertices[i+2],true);
      pointAim227(vertices[i+3],vertices[i+4],vertices[i+5],false);
    }
    if (active.shape==='square') {
      uctx.closePath();
      uctx.fillStyle=active.clamped?'rgba(223,50,50,.23)':'rgba(0,157,196,.21)';
      uctx.fill();
    }
    if (active.clamped) strokeAim227(uctx,'#ff8672',2.2,false,'#571624');
    else strokeAim227(uctx,'#54fff0',2.2);
    if (swireAim158.visible) {
      uctx.beginPath();
      for (const ring of swireAimRings158) if (ring.visible) {
        ringAim227(ring.position,ring.geometry.parameters.outerRadius,24);
      }
      strokeAim227(uctx,'#ffe489',1.8,false,'#4b3119');
    }
  }
  uctx.restore();
}
/* AIM227_END */
`;

const changes = [
  ['function drawUI(){uctx.globalAlpha=1;', ink+'function drawUI(){uctx.globalAlpha=1;'],
  ['uctx.clearRect(0,0,cssW,cssH);/* MINIONS194_BARS_RESET */',
   'uctx.clearRect(0,0,cssW,cssH);drawAim227();/* MINIONS194_BARS_RESET */'],
  ['tacticalAimLines.renderOrder=13;', 'tacticalAimLines.renderOrder=13;tacticalAimLines.material.visible=rangeRing.material.visible=false;'],
  ['clamped?15257232:8772071','clamped?0xe33232:0x009dc4'],
  ['tgtDisk.material.opacity=.055;', 'tgtDisk.material.opacity=.21;'],
  ['tgtLine.material.opacity=.075;', 'tgtLine.material.opacity=.24;'],
  ['tgtCone.material.opacity=.075;', 'tgtCone.material.opacity=.23;'],
  ['cursorDot.material.color.copy(col);','cursorDot.material.color.setHex(clamped?0xff9278:0x51fff0);'],
  // Talulah has a separate, full-screen canvas. Retain the original polygons.
  ["g.strokeStyle=a==='extra'?'#66d9d0':'#ffb982';g.fillStyle=a==='extra'?'#47b9aa22':'#e8693440';g.lineWidth=2;g.setLineDash([7,5]);",
   "g.fillStyle=a==='extra'?'#008a8550':'#d54a1956';"],
  ['g.fill();g.stroke();g.setLineDash([])}\n/* FEEDBACK201_UI_HOTKEYS_BEGIN */',
   "g.fill();strokeAim227(g,a==='extra'?'#65ffe6':'#ffca79',2.2,true,a==='extra'?'#043639':'#5c2016')}\n/* FEEDBACK201_UI_HOTKEYS_BEGIN */"],
  // Kal'tsit and M3 bypass the normal group during deployment.
  ["uctx.strokeStyle=Math.hypot(p.x-me.x,p.z-me.z)<=r+.01?'#9bdcc2':'#de947b';uctx.lineWidth=1.25;uctx.setLineDash([5,5]);",
   "const aimColor227=Math.hypot(p.x-me.x,p.z-me.z)<=r+.01?'#64ffe0':'#ff9278';"],
  ['uctx.closePath();uctx.stroke();const q=worldToScreen(p.x,.18,p.z);uctx.setLineDash([]);uctx.beginPath();uctx.arc(q.x,q.y,7,0,Math.PI*2);uctx.stroke();',
   'uctx.closePath();strokeAim227(uctx,aimColor227,1.9,true);const q=worldToScreen(p.x,.18,p.z);uctx.beginPath();uctx.arc(q.x,q.y,7,0,Math.PI*2);strokeAim227(uctx,aimColor227,2);']
];
function patch(text, reverse) {
  for (const pair of (reverse ? changes.slice().reverse() : changes)) {
    const [before,after] = reverse ? [pair[1],pair[0]] : pair;
    const at = text.indexOf(before);
    assert(at>=0 && text.indexOf(before,at+1)<0,'Expected a unique aim anchor: '+before.slice(0,80));
    text = text.slice(0,at)+after+text.slice(at+before.length);
  }
  return text;
}
module.exports={apply:text=>patch(text,false), strip:text=>patch(text,true)};
