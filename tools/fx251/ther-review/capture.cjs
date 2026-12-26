'use strict';
// FX251-05. Replay test harness in memory only, with its files redirected to this review directory.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const W=require('../../workflow.cjs'),root=path.resolve(__dirname,'../../..');
process.chdir(root);
const src='docs/releases/2.5.0-source.json',meta=JSON.parse(fs.readFileSync(src));
assert.equal(W.fileHash(src),'cb4d1f782065f2e327bf578181980ff91fc8c0730460477f5db7f8f8d244db5b');
const entry=require('../../../.local/op250/b6.json');
assert.equal(meta.runtimeSHA256,entry.fingerprint.runtimeSHA256);
assert.equal(meta.game,entry.game);
const fixture=path.resolve('tools/op250/ther-test.cjs');
let driver=fs.readFileSync(fixture,'utf8').split('async function arm(config)')[0];
function sub(from,to){
 assert.equal(driver.split(from).length,2,from);
 driver=driver.replace(from,()=>to);
}
sub('process.argv.slice(2)',"['b6','pc','theresis']");
sub("'reports/op250/'+tag+'/combat-'+device+'-'+key","'reports/fx251/ther-review/take2'");
sub('m:local23,lan:LAN','m:local23,nums:damageNums,canvas:fxCanvas,lan:LAN');
sub('if(window.hold250&&performance.now()<window.hold250.deadline)return raf(step);',
  'if(window.queue251){window.queue251.push(callback);return;}window.clock251=t;');
sub("await shot('before-learn');","/* No separate upgrade capture. */");
sub("await shot('learned');","/* No separate upgrade capture. */");
sub("await shot('idle');","await page.waitForTimeout(3100);");
const run=async function(){
 try{
  await enter();
  const clip={x:528,y:220,width:480,height:288},fps=60;
  const start=await page.evaluate(async()=>{
   const api=test250,{p,q,m}=api;
   p.level=10;p.skillLv=[3,3,2];m.stats(p);p.hp=p.maxHp;p.mp=p.maxMp;
   const old=window.__THERESIS250;
   // Only suppress the former Canvas2D arc and its contact cross in the preview tab.
   window.__THERESIS250={...old,paint(){}};
   if(window.__THERESIS250.paint===old.paint)throw Error('Cannot suppress the original review overlay');
   api.log.length=0;
   window.queue251=[];
   await new Promise(resolve=>setTimeout(resolve,110));
   return {canvas:[api.canvas.width,api.canvas.height],time:m.t,hero:p.hero,target:q.hero,cc:queue251.length,
     origin:api.project(p.x,0,p.z),dest:api.project(q.x,0,q.z),distance:Math.hypot(p.x-q.x,p.z-q.z),range:p.range};
  });
  console.log(start);assert(start.cc>0);assert(start.distance<=start.range);
  const frames=[];
  for(let i=0;i<99;i++){
   const f=await page.evaluate(async({i,fps,clip})=>{
    const api=test250,{p,q,m,canvas}=api;
    for(let n=api.nums.length-1;n>=0;n--)if(String(api.nums[n].text).includes("龙门币"))api.nums.splice(n,1);
    if(i>=14&&!api.launched251&&m.t!==api.prev251){api.launched251=i;p.cd=0;m.attack(p,q);p.cd=999;api.sync()}
    api.prev251=m.t;
    window.clock251+=1000/fps;
    const queue=window.queue251.splice(0);
    for(const f of queue)f(window.clock251);
    await new Promise(resolve=>setTimeout(resolve,5));
    const sk=api.model().skeleton,b=sk.findBone('F_Sword');
    const slots=sk.slots.filter(s=>s.bone===b||/sword/i.test(s.data.name));
    const pts=(x,y)=>[innerWidth*(.5+x/canvas.width)-clip.x,innerHeight*(.5-y/canvas.height)-clip.y];
    const out={i,t:m.t,face:sk.mirror159F?-1:1,hp:q.hp,anim:p.anim,pose:api.lan.me.attack188,
      blade:pts(b.worldX,b.worldY),end:pts(b.worldX+b.a*b.data.length,b.worldY+b.c*b.data.length),
      slots:slots.map(s=>{
       const a=s.getAttachment(),q=[];
       if(a?.offset?.length===8){
        for(let k=0;k<8;k+=2){
         const x=a.offset[k],y=a.offset[k+1],bone=s.bone;
         q.push(pts(bone.worldX+bone.a*x+bone.b*y,bone.worldY+bone.c*x+bone.d*y));
        }
       }
       return {slot:s.data.name,attach:a?.name,pts:q}
      })};
    return out;
   },{i,fps,clip});
   const name=String(i).padStart(3,'0')+'.jpg';
   const bytes=await page.screenshot({type:'jpeg',quality:98,clip,path:path.join(dir,name),timeout:15000});
   frames.push({...f,name,hash:W.sha(bytes)});
   if(i%20===0)console.log(i,f.t,f.blade,f.end,f.slots.map(d=>d.attach),f.hp);
  }
  const events=await page.evaluate(()=>test250.log.filter(e=>e.type==='hit'||e.type==='attack'||e.type==='attackStart188'));
  assert.equal(events.filter(e=>e.type==='attack').length,1);
  assert.equal(events.filter(e=>e.type==='hit').length,1);assert(!report.errors.length,JSON.stringify(report.errors));
  assert(frames.at(-1).hp<frames[0].hp);
  const summary={task:'FX251-05',preview:true,source:'docs/releases/2.5.0-source.json',runtimeSHA256:report.servedSHA256,
   renderer:report.renderer,fixture:'tools/op250/ther-test.cjs',fixtureSHA256:W.fileHash('tools/op250/ther-test.cjs'),
   method:'Local 2.5.0 quick battle. One Match.attack, fixed seats and disabled AI, currency popups hidden, synthetic 60 Hz frame clock. Original 2D attack/impact overlay muted only for this recording. No game files modified.',
   start,events,clip,fps,frames};
  fs.writeFileSync(path.join(dir,'record.json'),JSON.stringify(summary,null,2)+'\n');
  console.log('captured',frames.length,events);
 }finally{try{if(browser)await browser.close()}finally{host?.kill()}}
};
new Function('require','__dirname','__filename',driver+'\nreturn ('+run.toString()+')()')(
 require('module').createRequire(fixture),path.dirname(fixture),__filename).catch(e=>{console.error(e);process.exitCode=1});
