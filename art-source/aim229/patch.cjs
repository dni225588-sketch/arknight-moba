'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict');
const overlay=fs.readFileSync(require.resolve('./overlay.js'),'utf8').trim();
const prior=`  if (active) {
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
`;
const changes=[
 // Align the standalone touch prompt with the common aim strip, outside the
 // crowded area around the cancel target. The strip is hidden for normal skills.
 ["help.id='mobileHint149o';help.textContent=",
  "help.id='mobileHint149o';help.style.cssText='left:46%;right:auto;bottom:calc(var(--m-safe-bottom, 0px) + 110px);transform:translateX(-50%);white-space:nowrap;max-width:40vw;color:#e8f7ff;background:#0c1b25f2;border-left:3px solid var(--m-accent);font-size:10px;line-height:16px;padding:5px 9px';help.textContent="],
 // Keep the independently rendered fire-rain preview behind the HUD.
 ["overlay.id='talulah202-preview-aim';overlay.style.cssText='position:fixed;inset:0;z-index:9999;pointer-events:none;width:100vw;height:100vh';document.body.appendChild(overlay);",
  "overlay.id='talulah202-preview-aim';overlay.style.cssText='position:fixed;inset:0;pointer-events:none;width:100vw;height:100vh';uiCanvas.before(overlay);"],
 ['indicatorGroup.visible && aiming>=0 && tacticalAimSnapshot;', 'indicatorGroup.visible && aiming>=0 && !MOBILE149O.aim?.cancel && tacticalAimSnapshot;'],
 ['if(!p)return out;const me=LAN.me,r=SPEC_KALTSIT201.pet.deployRange;', 'if(!p||MOBILE149O.aim?.cancel)return out;const me=LAN.me,r=SPEC_KALTSIT201.pet.deployRange;'],
 ["MOBILE149O.root.classList.toggle('cancel149o',a.cancel);", "MOBILE149O.root.classList.toggle('cancel149o',a.cancel);mobileHint229(a.cancel);"],
 ["MOBILE149O.root.classList.add('aiming149o');return true;", "MOBILE149O.root.classList.add('aiming149o');mobileHint229(false);return true;"],
 ['tacticalAimLines.material.visible=rangeRing.material.visible=false;',
  'tacticalAimLines.material.visible=rangeRing.material.visible=false;\n'+
  'tgtLine.material.visible=tgtDisk.material.visible=tgtCone.material.visible=cursorDot.material.visible=false;'],
 [prior,'  if (active) {\n    target229(active);\n'],
 ['function drawAim227() {',overlay+'\nfunction drawAim227() {'],
 // Preserve mechanic-specific guidance. A touch drag never takes a second Q press.
 ['clamped?"已限制到最远射程":"左键 / 再按 "+sk.label+" 释放";const text="<b>"+sk.label+" · "+cfg.name+"</b>"+extra+\'　<span style="opacity:.55">右键 / Esc 取消</span>\';',
  `clamped?"已限制到最远射程":MOBILE149O.aim?"拖动瞄准 · 松手释放":"左键 / 再按 "+sk.label+" 释放";
 const hint229=MOBILE149O.aim;
 const text="<b>"+sk.label+" · "+cfg.name+"</b>"+(hint229?.cancel?"松手取消 · 移出继续瞄准":extra)+(hint229?"":'　<span style="opacity:.78">右键 / Esc 取消</span>');`],
 // M3: the ring is deployment reach and the sight is the selected destination.
 ["const aimColor227=Math.hypot(p.x-me.x,p.z-me.z)<=r+.01?'#64ffe0':'#ff9278';",
  "const deploy229=Math.hypot(p.x-me.x,p.z-me.z)<=r+.01?ready229:limit229;"],
 ['strokeAim227(uctx,aimColor227,1.9,true);const q=worldToScreen(p.x,.18,p.z);uctx.beginPath();uctx.arc(q.x,q.y,7,0,Math.PI*2);strokeAim227(uctx,aimColor227,2);',
  'orbitStroke229(uctx,deploy229);const q=worldToScreen(p.x,.18,p.z);sight229(uctx,q.x,q.y,deploy229);'],
 // The independent Talulah layer iterates up to 65 points. Read the DOM rect
 // once per active frame, and stop reallocating a screen-size canvas while idle.
 ['function project(x,z){const r=mapCanvas.getBoundingClientRect(),v=new THREE.Vector3(x,.2,z).project(camera);',
  `let box229,painted229=false;
 function clear229(){if(painted229){g.clearRect(0,0,overlay.width,overlay.height);painted229=false;}}
 function project(x,z){const r=box229,v=aimVector227.set(x,.2,z).project(camera);`],
 ['adapter.cancel();g.clearRect(0,0,overlay.width,overlay.height);return;}return drawFeedback201',
  'adapter.cancel();clear229();return;}return drawFeedback201'],
 ["function draw(){overlay.width=innerWidth;overlay.height=innerHeight;if(!enabled||!adapter.pending||!LAN.me)return;const p=LAN.me,a=adapter.pending;g.fillStyle=a==='extra'?'#008a8550':'#d54a1956';",
  `function draw(){
    clear229();
    if(!enabled||!adapter.pending||!LAN.me)return;
    if(overlay.width!==innerWidth)overlay.width=innerWidth;
    if(overlay.height!==innerHeight)overlay.height=innerHeight;
    box229=mapCanvas.getBoundingClientRect();
    const p=LAN.me,a=adapter.pending;
    let direction229;
    `],
 ["if(a==='w'){let q=project(p.x,p.z);",
  "if(a==='w'){direction229=project(p.x+7.5*Math.cos(angle),p.z+7.5*Math.sin(angle));let q=project(p.x,p.z);"],
 ['if(!area||area.polygon.length<3)return;area.polygon.forEach((v,i)=>{const q=project(v.x,v.z);',
  `if(!area||area.polygon.length<3)return;
  const len229=Math.min(10,...['x','z'].map(axis=>{
    const d=area.dir[axis],max=axis==='x'?(MAP.halfX??MAP.half):(MAP.halfZ??MAP.half);
    return d?(Math.sign(d)*max-p[axis])/d:Infinity;
  }));
  if(len229>2)direction229=project(p.x+len229*area.dir.x,p.z+len229*area.dir.z);
  area.polygon.forEach((v,i)=>{const q=project(v.x,v.z);`],
 ["g.fill();strokeAim227(g,a==='extra'?'#65ffe6':'#ffca79',2.2,true,a==='extra'?'#043639':'#5c2016')}",
  `painted229=true;
  if(a==='extra'){
    g.fillStyle='rgba(0,112,146,.17)';g.fill();
    orbitStroke229(g,ready229);
  }else{
    field229(g,fire229);
    if(direction229)arrow229(g,project(p.x,p.z),direction229,fire229,false);
  }
 }`]
];
function patch(text,reverse){
  for(const entry of (reverse?changes.slice().reverse():changes)){
    const [a,b]=reverse?[entry[1],entry[0]]:entry;
    const i=text.indexOf(a);
    assert(i>=0&&text.indexOf(a,i+1)<0,'Unexpected AIM-229 anchor '+a.slice(0,80));
    text=text.slice(0,i)+b+text.slice(i+a.length);
  }
  return text;
}
module.exports={apply:s=>patch(s,false),strip:s=>patch(s,true)};