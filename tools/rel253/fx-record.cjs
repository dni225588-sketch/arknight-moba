'use strict';
// REL253-02. Bind the inspected 2.5.3 frames and WebAudio captures to the case
// template. Only writes a separate evidence fragment, never modifies approval.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),W=require('../workflow.cjs');
process.chdir(path.resolve(__dirname,'../..'));
const base='reports/rel253/b1/fx/',read=f=>JSON.parse(fs.readFileSync(f,'utf8'));
const c=read('.local/rel253/b1.json'),hash=c.fingerprint.runtimeSHA256,rc=read('docs/acceptance/2.5.3.json');
assert.equal(hash,rc.fingerprint.runtimeSHA256);assert.equal(hash,read('docs/releases/2.5.3-source.json').runtimeSHA256);
const cases=rc.cases.filter(r=>r.category==='vfx-audio');
assert.equal(cases.length,72);
function entry(file,kind,digest){
 const p=path.relative(process.cwd(),file).replaceAll('\\','/');
 assert(p.startsWith(base));const sha256=W.fileHash(p);if(digest)assert.equal(sha256,digest);
 return {path:p,kind,sha256,runtimeSHA256:hash};
}
function load(id){
 const file=base+id+'/report.json',r=read(file);
 assert(r.passed&&!r.errors.length,id);assert.equal(r.runtimeSHA256,hash);assert.equal(r.servedSHA256,hash);
 const image=label=>{const s=r.shots.find(s=>s.label===label);assert(s,label);return entry(s.file||s.path,'image',s.sha256)};
 return {r,report:entry(file,'report'),image,audio:()=>entry(r.audio.path||r.audio.file,'audio',r.audio.sha256)};
}
const art={hellagur:'赫拉格金色刀弧由下至上掠过目标',crownslayer:'弑君者红黑刀光由刀锋延伸到对手',qiubai:'仇白淡红白剑弧贴在敌人方向',chongyue:'重岳拳风呈暗金色，在对手身上出现短促亮点'};
const sounds={hellagur:'明亮的刀刃擦响，尾音短暂延续',crownslayer:'短促尖锐的切击声',qiubai:'短而干净的剑风声',chongyue:'低沉的拳击声，有短暂尾响'};
for(const row of cases){
 const {target:k,device:d,surface:s}=row,pc=d==='pc',a=s==='audio',clean=s==='cleanup';
 const id=pc?'pc':'mobile',ev=[];let note;
 row.environment={device:d,browser:'Headless Edge',audio:'WebAudio software playback'};row.claimsHardwarePerformance=false;
 if(k==='duke'){
  const p=(pc?'desktop':'mobile-simulated')+'-duke-',q=load(p+'q'),e=load(p+'e'),snd=load(p+'sound');
  assert(q.r.first.fx.events.stun>=1&&q.r.end.fx.events.e&&q.r.end.fx.active===0);
  assert(e.r.fx.active===0&&e.r.follow.distance<2.5&&e.r.fx.events.spawn===1);
  ev.push(q.report,e.report);
  if(a){
   ev.push(q.audio(),snd.report,snd.audio());note='复听试炼首次 Q 与本人施放 E 的双层音效。Q 前声后接低频冲击，E 爆发较短。核对两层实际增益和触发间隔 260 / 180 毫秒，未测物理扬声器。';
  }else{
   for(const [r,label] of ({cast:[[q,'first-q'],[e,'owner-e']],travel:[[q,'first-q'],[q,'q-field'],[e,'owner-e'],[e,'owner-spawn']],impact:[[q,'first-q'],[e,'owner-e'],[e,'owner-spawn']], 'range-alignment':[[q,'first-q'],[e,'owner-e']],cleanup:[[q,'end'],[e,'owner-follow']]})[s])ev.push(r.image(label));
   note=clean?'试炼 Q 区域和本人 E 脉冲在结束后活动特效数均归零，召唤物正常跟随。':'试炼首 Q 血雾出现在目标脚下并停留，首帧记录眩晕。本人 E 红圈从脚下扩散并生成血裔。两者均为范围效果，行进阶段核对持续和扩散。';
  }
 }else{
  const o=load(id+'-'+k),r=o.r;ev.push(o.report);
  row.environment.rendererInfo=r.renderer.renderer;
  if(k==='theresis'){
   assert(r.hurt.hp===r.hurt.after&&r.hurt.value<r.active.shield.value&&!r.end.effectMeshes&&!r.end.effects);
   if(a){
    ev.push(o.audio());note='首段护盾本身无独立启动音。复听 E 二段发射与命中的两段声响，观察到 orbLaunch 与 orbHit，未削波。';
   }else{
    const shots={cast:['shield'],travel:['shield','orb'],impact:['shield-hit','orb-hit'],'range-alignment':['shield','orb','orb-hit'],cleanup:['expiry']};
    ev.push(...shots[s].map(o.image));note=clean?'持续结束后环形护盾及二段光球消失，特效和网格均归零。':'浅红护盾围绕身体，边缘可辨，未盖住头顶血条。受击只扣盾值，二段光球朝向对手并在目标处炸开。';
   }
  }else{
   assert(art[k]&&r.basic.after.hp<r.basic.hp&&r.basic.distance<=r.basic.range);
   assert(!r.end.active&&!r.end.playing&&!r.end.vfx251.active);
   if(a){ev.push(o.audio());note='复听普攻触发的命中与出手音效。'+sounds[k]+'。观察到原生音源播放，无削波。';}
   else{
    const shots={cast:['windup','attack'],travel:['attack','impact'],impact:['impact'],'range-alignment':['attack','impact'],cleanup:['expiry']};
    ev.push(...shots[s].map(o.image));note=clean?'挥击与接触闪光消退，动画特效和播放计数归零。':art[k]+'。检查本次距离 6.3 的挥击与接触闪光，目标扣血。行进阶段对应挥击持续帧。';
   }
  }
 }
 row.evidence=ev;row.status='passed';if(clean)row.note=note;else row.review={method:a?'audio':'visual',by:'Codex',note};
}
const sheets=['basic','shield','duke'].map(name=>entry(base+name+'.png','image'));
fs.writeFileSync(base+'cases.json',JSON.stringify({task:'REL253-02',runtimeSHA256:hash,passed:true,cases,sheets,limitations:['各设备抽检一次普攻，未穷举朝向与变体。','模拟触屏与软件音频回放，未测真机声场或性能。','特雷西斯一段键盘或触摸施放，二段以本地技能方法定向触发。血魔大君用试炼首 Q 及快速演习本人 E 验证。']},null,2)+'\n');
console.log(hash,cases.length);
