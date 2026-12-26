'use strict';
const assert=require('node:assert/strict');
function rememberTalulahBlade001(model,wx,wz) {
  const sk=model.skeleton,track=model.state?.getCurrent(0),name=track?.animation?.name;
  if(!['Attack','Skill_1','Skill_2_Attack'].includes(name)||!sk.scaleX||!sk.scaleY)return;
  const blade=sk.findBone('F_Weapon');if(!blade)return;
  const span=blade.data.length*.50;
  let sample=talulahBladeScreen001.seen.get(sk);
  if(!sample){sample={};talulahBladeScreen001.seen.set(sk,sample);}
  const foot=projectNorm(wx,0,wz),projection=camera.projectionMatrix.elements;
  sample.dx=((blade.worldX+blade.a*span)/(fxCanvas.width*.5)-(foot.x*2-1))/projection[0];
  sample.dy=((blade.worldY+blade.c*span)/(fxCanvas.height*.5)-(foot.y*2-1))/projection[5];
  sample.track=track;sample.name=name;sample.at=performance.now();
}
function talulahBladeScreen001(h,e) {
  const local=String(e.owner)===String(LAN.id),view=local?battle:LAN.views.get(e.owner),sk=view?.skeleton;
  const key=e.type==='qBlade'?'Skill_1':(view?.state?.getCurrent(0)?.animation?.name==='Skill_2_Attack'?'Skill_2_Attack':'Attack');
  if(!sk||sk.data!==models.talulah202?.data)return false;
  const track=view.state.getCurrent(0),sample=talulahBladeScreen001.seen.get(sk);
  let latch=h.blade001;
  if(!latch){
    const dir=local?face:view.face;
    latch=h.blade001={name:key,face:dir<0?-1:1,x:0,y:0,acquired:false,at:NATIVE10.clock};
    let byClip=talulahBladeScreen001.poses.get(sk.data);
    if(!byClip){byClip=new Map();talulahBladeScreen001.poses.set(sk.data,byClip);}
    if(!byClip.has(key)){
      const anim=sk.data.findAnimation(key),point=anim?.timelines.flatMap(t=>t.events||[]).find(v=>v.data?.name==='OnAttack');
      if(!anim||!point)return false;
      const native=new spine.Skeleton(sk.data);native.setToSetupPose();
      anim.apply(native,0,point.time,false,[],1,spine.MixBlend.setup,spine.MixDirection.mixIn);native.updateWorldTransform();
      const blade=native.findBone('F_Weapon');if(!blade)return false;
      byClip.set(key,[blade.worldX+blade.a*blade.data.length*.50,blade.worldY+blade.c*blade.data.length*.50]);
    }
    [latch.x,latch.y]=byClip.get(key);
  }
  if(sample&&sample.name===latch.name&&track===sample.track&&performance.now()-sample.at<90&&NATIVE10.clock-latch.at<.14){
    latch.dx=sample.dx;latch.dy=sample.dy;latch.acquired=true;
  }
  const owner=local?{x:charX,z:charZ}:view;
  if(!Number.isFinite(owner.x)||!Number.isFinite(owner.z))return false;
  const elements=camera.matrixWorld.elements,size=(local?hero.sizeMul:view.sizeMul)||1;
  const scale=Math.abs(elements[5])*view.scale*CHAR_SCALE*size;
  const dx=latch.acquired?latch.dx:(latch.x-view.centerX)*scale*latch.face,dy=latch.acquired?latch.dy:(latch.y-view.bottom)*scale;
  const group=h.g.root;
  group.position.set(owner.x+elements[0]*dx+elements[4]*dy,elements[1]*dx+elements[5]*dy,owner.z+elements[2]*dx+elements[6]*dy);
  group.quaternion.copy(camera.quaternion);group.scale.set(4.6*latch.face,4.6,4.6);return true;
}
const insert='function poseSkeleton(model,wx,wz,dir,sizeMul)';
const body=rememberTalulahBlade001.toString()+'\n'+talulahBladeScreen001.toString()+
  '\ntalulahBladeScreen001.seen=new WeakMap();talulahBladeScreen001.poses=new WeakMap();\n';
const tap='model.skeleton.updateWorldTransform()}function renderOverlay()';
const old='const g=e.geometry,p=g.origin||g.from;if(!p)return;h.g.root.position.set(p.x,2.6,p.z);';
const edits=[[insert,body+insert],[tap,"model.skeleton.updateWorldTransform();if(model.skeleton.data===models.talulah202?.data)rememberTalulahBlade001(model,wx,wz)}function renderOverlay()"],
  [old,"if((e.type==='basicBlade'||e.type==='qBlade')&&talulahBladeScreen001(h,e))return;"+old]];
function apply(s,pairs){for(const [from,to] of pairs){assert.equal(s.split(from).length,2,'Unexpected sword render anchor');s=s.replace(from,()=>to);}return s;}
function transform(s){assert(!s.includes('function rememberTalulahBlade001('));return apply(s,edits);}
function strip(s){return apply(s,edits.slice().reverse().map(([a,b])=>[b,a]));}
module.exports={transform,strip};
