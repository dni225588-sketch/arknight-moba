'use strict';
// Approved 01 / 绯月 II. Apply only after q-review/q.cjs on the 2.5.1 source.
// Build from the reviewed painter; never include its JPEG sequence or sample poses.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const digest=s=>require('node:crypto').createHash('sha256').update(s.replace(/\r/g,'').trim()).digest('hex');
function once(s,a,b){
 const i=s.indexOf(a);
 assert(i>=0&&s.indexOf(a,i+a.length)===-1,'Expected one anchor: '+a.slice(0,65));
 return s.slice(0,i)+b+s.slice(i+a.length);
}
function painter(){
 let s=fs.readFileSync(path.join(__dirname,'crescent.js'),'utf8').replace(/\r/g,'').trim();
 assert.equal(digest(s),'c015a879316b2e28499af413396056751dd7476338957caaa6409f8310fd3893','Review painter changed');
 const edit=(a,b)=>s=once(s,a,b);
 s=s.slice(s.indexOf('function drawCrescent251'));
 edit("function drawCrescent251(c,frame,scene){\n const t=frame-scene.impact;",
   "function drawCrescent251(c,t,hit,h,b,X,Y,reach,shade){");
 edit(' const mark=scene.frames[frame],h=mark.hilt,b=mark.tip,X=scene.goal[0]-9,Y=scene.goal[1]-43;','');
 edit('if(t<1){','if(!hit&&h&&b&&t<1){');
 edit('if(t>=-3&&F>0){','if(!hit&&t>=-3&&F>0){');
 edit('if(t>=0){\n  const a=fade(2,13);','if(hit&&t>=0){\n  const a=fade(2,13);');
 edit('c.beginPath();c.rect(0,95,480,193);c.clip();','if(!hit){c.beginPath();c.rect(0,95,576,257);c.clip();}');
 // Move the belly of the curve to match the projected melee distance.
 // Both sword-side endpoints stay attached, even at point-blank range.
 edit('+120*v*v*v;','+120*v*v*v+4*v*q*reach;');
 edit('-3*331*v*v;','-3*331*v*v+4*(1-2*v)*reach;');
 // Keep the full edge smooth. Narrow accent filaments only need a handful of vertices.
 edit('for(let i=0;i<=84;i++){\n   const k=i/84,','const count=Math.max(8,Math.ceil(84*(end-start)));\n  for(let i=0;i<=count;i++){\n   const k=i/count,');
 const colors={
  '370a19':'241637','ff254e':'d087ff','fff3cf':'ffecff','ffe3ea':'f4e3ff','7e002900':'50007e00',
  '4a0015':'350a53','760011':'500674','360111':'2a113d','7b000a':'571282','b80009':'7813ae',
  'ca002d':'9025ce','e80055':'b666eb','ff89cc':'d789ff','ff9bff':'e2a5ff','ffc3c6':'e4c3ff',
  'ffebe3':'f8ebff','a9001e':'7b149e','fff0ef':'fcf0ff','ff366a':'bf66ff','fff2eb':'fff2ff',
  'bf0024':'8500bf','ffb3b9':'e3b3ff'
 };
 return s.replace(/'#([0-9a-f]{6,8})'/g,(literal,hex)=>{
  if(hex==='ffffff')return literal;
  assert(colors[hex],literal);
  return "(shade?'#"+colors[hex]+"':"+literal+")";
 });
}
const melee=String.raw`
 // Live sword, read after the attack animation and mirror transform have been applied.
 // No additional animation state or game clock. Keep the skeleton out of status().
 const skeletons251=new WeakMap();
 let layer251=null;
 function sword251(u,local){
  const sk=skeletons251.get(u),bone=sk?.findBone('F_Sword'),a=sk?.findSlot('F_Sword')?.getAttachment();
  if(!bone||a?.offset?.length!==8||!fxCanvas.width||!fxCanvas.height)return [null,null];
  const xy=(x,y)=>local(cssW*(.5+x/fxCanvas.width),cssH*(.5-y/fxCanvas.height));
  const x=.46*(a.offset[4]+a.offset[6]),y=.46*(a.offset[5]+a.offset[7]);
  return [xy(bone.worldX,bone.worldY),xy(bone.worldX+bone.a*x+bone.b*y,bone.worldY+bone.c*x+bone.d*y)];
 }
 function melee251(c,u,row,hit,t){
  if(!u||!LAN.active||S.snapshot?.winner)return;
  const p=point(position(u))||point(u),shade=isShade(u);
  if(!p)return;
  const dest=point(hit)||point(position(unit(row?.to)))||point(row?.dest);
  if(!dest)return;
  // At the reviewed camera scale one world unit across the view is 22 CSS px.
  // Rotate around chest height, mirror for a left swing, keep screen-space blade thickness.
  const right=cameraBasis().right,o=worldToScreen(p.x,0,p.z),w=worldToScreen(p.x+right.x,0,p.z+right.z);
  const scale=Math.hypot(w.x-o.x,w.y-o.y)/22;
  if(!(scale>.001))return;
  const d=worldToScreen(dest.x,0,dest.z),ax=d.x-o.x,ay=d.y-o.y,len=Math.hypot(ax,ay)/scale;
  const flip=Math.abs(ax)<.01?(side(u,u.face||1)<0?-1:1):ax<0?-1:1;
  const angle=Math.atan2(ay,Math.abs(ax)),si=Math.sin(angle),co=Math.cos(angle);
  const originX=o.x,originY=o.y-43*scale;
  const local=(x,y)=>{
   const dx=(x-originX)*flip/scale,dy=(y-originY)/scale;
   return [192+co*dx+si*dy,187+co*dy-si*dx];
  };
  const reach=Math.min(84,Math.max(-62,len-138.6));
  // Composite the entire 70% layer once. Applying 70% to each stripe would
  // make the middle opaque. Reuse one scratch surface across all actors.
  if(!layer251){
   const canvas=document.createElement('canvas');canvas.width=1152;canvas.height=704;
   layer251=canvas.getContext('2d');layer251.setTransform(2,0,0,2,0,0);
  }
  const g=layer251;
  g.clearRect(0,0,576,352);
  if(row&&t>=-8&&t<16){
   const [h,b]=t<1?sword251(u,local):[null,null];
   drawCrescent251(g,t,false,h,b,0,0,reach,shade);
  }
  if(hit)drawCrescent251(g,60*(now()-hit.at),true,null,null,192+len-9,187,0,shade);
  c.save();
  try{
   c.translate(originX,originY);c.scale(flip*scale,scale);c.rotate(angle);
   const brush=u.theresisBrush250;
   c.globalAlpha=.7*(shade?.66:1)*(brush?.inside?(brush.hidden?.46:.82):1);
   c.drawImage(g.canvas,-192,-187,576,352);
  }finally{c.restore();}
 }
 function windup251(c){
  for(const id of poses.keys()){
   const u=unit(id),a=u?.attack188;
   if(!u?.alive||a?.phase!=='windup'||attackPoseTime(u)===null)continue;
   const t=60*(now()-a.launchAt),target=unit(a.target);
   if(t< -8||t>=0||!target||!poseSpec191(u)?.key.startsWith('attack:'))continue;
   melee251(c,u,{to:target.id},null,t);
  }
 }
 function paired251(row,kind){
  if(row.strike==null)return null;
  return live.find(r=>r.kind===kind&&r.from===row.from&&r.strike===row.strike&&r.to===row.to&&now()>=r.at&&now()-r.at<r.life);
 }
`;
function patch(raw){
 const a='const blade250=(()=>{',b='function paintPose(sk){';
 const i=raw.indexOf(a),j=raw.indexOf(b,i);
 assert(i>0&&j>i&&raw.lastIndexOf(a)===i&&raw.lastIndexOf(b)===j,'Unexpected Theresis paint boundary');
 let s=raw.slice(i,j);
 assert.equal(digest(s),'b96051090b2e8ca871c5806fee91811cd86cbe99265c3dd71af2bc6eca5dc48c','Require 2.5.1 blade250 after q-review/q.cjs');
 const edit=(a,b)=>s=once(s,a,b);
 edit('function pose(sk,u){','function pose(sk,u){skeletons251.set(u,sk);');
 edit("push('attack',.38,{dx:","push('attack',.38,{to:e.to??e.target,strike:e.attack188Id,dest:{x:dest.x,z:dest.z},dx:");
 edit("push('impact',.33,{x:","push('impact',.33,{to:e.to??e.target,strike:e.attack188Id,x:");
 edit('function paint(){',painter()+'\n'+melee+'\n function paint(){');
 edit('if(!live.length||!LAN.active)return;','if(!LAN.active||(!live.length&&!poses.size))return;\n  windup251(uctx);');
 edit("    const attack=kind==='attack',cast=",`    if(kind==='attack'||kind==='impact'){
     const swing=kind==='attack',u=unit(row.from);
     if(swing){
      if(age<16/60||paired251(row,'impact'))melee251(c,u,row,paired251(row,'impact'),age*60);
     }else if(!paired251(row,'attack'))melee251(c,u,null,row,age*60);
     note(draws,shade?'shade-'+kind:kind);continue;
    }
    const cast=`);
 edit('const h=attack?2.75:cast?', 'const h=cast?');
 edit('(attack?2.4:wave?6:3)','(wave?6:3)');
 const old=s.indexOf('    if(attack){'),cast=s.indexOf('    }else if(cast){',old);
 assert(old>=0&&cast>old);edit(s.slice(old,cast)+'    }else if(cast){','    if(cast){');
 const spark=s.lastIndexOf("}else{",s.indexOf("const len=size*(kind==='qHit'?3.3:2.45)")),end=s.indexOf('    c.restore();note(draws,',spark);
 assert(spark>0&&end>spark);edit(s.slice(spark,end),'    }\n');
 return raw.slice(0,i)+s+raw.slice(j);
}
module.exports={patch};
