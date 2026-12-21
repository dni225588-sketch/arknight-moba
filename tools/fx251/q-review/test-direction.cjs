'use strict';
// FX251-10. Observe the Q atlas, its GPU transform and the independent Match trajectory.
// Only q.cjs and direction.cjs are applied. Never import a basic attack patch.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),vm=require('node:vm');
const {createRequire}=require('node:module'),{chromium}=require('../../browser-dependencies.cjs'),W=require('../../workflow.cjs');
process.chdir(path.resolve(__dirname,'../../..'));
const json=p=>JSON.parse(fs.readFileSync(p,'utf8')),tag='b2',entry=json('.local/fx251/'+tag+'.json'),meta=json(entry.source);
const runtimeFile=path.join(entry.game,'assets',meta.runtime),base=fs.readFileSync(runtimeFile,'utf8');
const source=require('./direction.cjs').patch(require('./q.cjs').patch(base)),sha=W.sha(source);
assert.equal(W.sha(base),entry.fingerprint.runtimeSHA256);assert.equal(meta.version,'2.5.1');assert.notEqual(W.sha(base),sha);new vm.Script(source);
const out='reports/fx251/q-direction/'+sha.slice(0,12);
fs.mkdirSync(out,{recursive:true});
const fixture=path.resolve('tools/op250/ther-test.cjs'),captureFile=path.join(__dirname,'capture.cjs');
const evidence={task:'FX251-10',passed:false,preview:true,version:meta.version,tag,source:entry.source,sourceSHA256:W.fileHash(entry.source),runtimeSHA256:W.sha(base),combinedSHA256:sha,
 harnessSHA256:W.fileHash(__filename),captureSHA256:W.fileHash(captureFile),fixtureSHA256:W.fileHash(fixture),qSHA256:W.fileHash(path.join(__dirname,'q.cjs')),directionSHA256:W.fileHash(path.join(__dirname,'direction.cjs')),
 method:'2.5.1 b2 local PC quick deployment, trial unlocked only in a new test profile. In-memory Q clarity and direction patches. Real keyboard Q + mouse on a fixed camera. AI disabled, levels, charges and target position reset before each shot. 60 Hz frame clock. Eight screen bearings, three independent checks via Match, rendered mesh positions and shader uniforms. No basic attacks.',
 directions:[],shots:[],errors:[],gpuErrors:[]};
const record=file=>({path:file,sha256:W.fileHash(file)});
function checkFrozen(){
 for(const [f,digest] of Object.entries(entry.critical))assert.equal(W.fileHash(path.join(entry.game,f)),digest,f);
 assert.equal(evidence.sourceSHA256,entry.sourceSHA256);assert.equal(W.fileHash(entry.inventory),entry.inventorySHA256);
}
async function session(){
 // Reuse only the normal-entry driver, not its comparison render or sample paths.
 const ref=fs.readFileSync(captureFile,'utf8');
 const start=ref.indexOf("let driver=fs.readFileSync(fixture"),end=ref.indexOf(' const capture=async function()',start);
 assert(start>0&&end>start);
 let driver=new Function('fixture','assert','fs',ref.slice(start,end)+'\nreturn driver;')(fixture,assert,fs);
 const change=(from,to)=>{assert.equal(driver.split(from).length,2,from);driver=driver.replace(from,()=>to);};
 change('width:1440,height:900','width:1520,height:1280');
 change('window.requestAnimationFrame=callback=>raf(function step(t){','window.requestAnimationFrame=callback=>window.queue251?window.queue251.push(callback):raf(function step(t){');
 change('nums:damageNums,timer()','scene,nums:damageNums,timer()');
 const action=async function(){
  evidence.errors=report.errors;evidence.shots=report.shots;
  const dirs=[['nw','左上',-1,-1],['n','上',0,-1],['ne','右上',1,-1],['w','左',-1,0],['e','右',1,0],['sw','左下',-1,1],['s','下',0,1],['se','右下',1,1]];
  async function frame(i){
    return page.evaluate(i=>window.stepDir251(i),i);
  }
  try{
    await enter();evidence.gpuErrors=report.gpuErrors;
    evidence.renderer=report.renderer;evidence.servedSHA256=report.servedSHA256;
    await page.evaluate(async()=>{
      window.queue251=[];await new Promise(res=>setTimeout(res,180));
      const a=test250,{p,q,m}=a;
      a.timer();m.t=52.2;
      a.focus(0,0);a.sync();
      window.stepDir251=async n=>{
        for(let i=0;i<n;i++){
          for(let j=a.nums.length-1;j>=0;j--)if(String(a.nums[j].text).includes('龙门币'))a.nums.splice(j,1);
          window.clock251+=1000/60;
          const queue=window.queue251.splice(0);
          if(!queue.length)throw Error('Missing frame callback');
          for(const cb of queue)cb(window.clock251);
          await new Promise(res=>setTimeout(res,4));
        }
        const fx=window.__THERESIS250.status(),native=window.__THERESIS_CLIENT.state(),qWave=native.qVisual191.find(x=>x.key==='q-wave');
        const mesh=qWave?.position&&a.scene.children.find(u=>{
          const pos=u?.position,pt=qWave.position;
          return u.visible&&u.material?.uniforms?.uFlipX&&Math.hypot(pos.x-pt.x,pos.y-pt.y,pos.z-pt.z)<.001;
        }),f=mesh?.material?.uniforms;
        const xyz=qWave?.position,project=xyz&&a.project(xyz.x,xyz.y,xyz.z);
        const projectiles=(m.theresisProjectiles||[]).filter(x=>x.owner===p.id).map(({fromPoint,dir,distance})=>({dir,distance,
          projected:a.project(fromPoint.x+dir.x*distance,1.35,fromPoint.z+dir.z*distance)}));
        const shader=f?{rotation:f.uRotation.value,flipX:f.uFlipX.value,size:[f.uSize.value.x,f.uSize.value.y],opacity:f.uOpacity.value,
          axis:{x:f.uFlipX.value*Math.cos(f.uRotation.value),y:-f.uFlipX.value*Math.sin(f.uRotation.value)}}:null;
        return {t:m.t,hp:q.hp,face:a.model().skeleton.mirror159F?-1:1,active:fx.active,native:native.effects,draws:fx.draws,
          qWave,shader,project,projectiles,phase:a.log.filter(e=>e.type==='theresisQ').at(-1)?.phase};
      };
    });
    await frame(4);
    for(const [id,label,x,y] of dirs){
      const d={id,label,x,y};
      evidence.directions.push(d);
      d.setup=await page.evaluate(({x,y})=>{
        const a=test250,{p,q,m}=a;
        Object.assign(p,{x:0,z:0,level:10,skillLv:[3,3,2],skillCd:[0,0,0],cd:999,auto:null,target:null});
        p.theresis.qCharges=2;p.theresis.qGapUntil=0;p.theresis.qRechargeRemaining=0;
        m.stats(p);p.hp=p.maxHp;p.mp=p.maxMp;
        a.focus(0,0);
        const c=a.project(0,0,0),u=a.project(1,0,0),v=a.project(0,0,1);
        const det=(u.x-c.x)*(v.y-c.y)-(u.y-c.y)*(v.x-c.x);
        const dx=((v.y-c.y)*x-(v.x-c.x)*y)/det,dz=((u.x-c.x)*y-(u.y-c.y)*x)/det;
        const scale=14/Math.hypot(dx,dz);
        Object.assign(q,{x:dx*scale,z:dz*scale,hp:q.maxHp,cd:999,target:null,auto:null,input:{x:0,z:0},moveTo:null,dest:null,path:null});
        a.sync();a.log.length=0;
        return {center:c,target:a.project(q.x,0,q.z),point:{x:q.x,z:q.z},hp:q.hp,hero:q.hero,id:q.id,origin3:a.project(0,1.35,0)};
      },{x,y});
      await frame(9);
      const a=d.setup.target;await page.mouse.move(a.x,a.y);await page.keyboard.press('q');await frame(3);
      d.indicator=await page.evaluate(()=>__TACTICALUI.indicator());assert.equal(d.indicator?.slot,0,id+' indicator');
      await shot(id+'-aim');
      await page.mouse.click(a.x,a.y);
      d.early=await frame(36);await shot(id+'-near');
      d.wave=await frame(7);await shot(id+'-wave');
      d.late=await frame(5);await shot(id+'-far');
      d.contact=await frame(6);await shot(id+'-contact');
      d.cleanup=await frame(60);
      d.events=await page.evaluate(()=>test250.log.filter(e=>e.from===test250.p.id&&['theresisQ','hit','skill','attack','attackStart188'].includes(e.type)));
      const delta=(a,b)=>({x:a.x-b.x,y:a.y-b.y});
      const gap=(v,w={x,y})=>Math.abs(Math.atan2(v.y*w.x-v.x*w.y,v.x*w.x+v.y*w.y))*180/Math.PI;
      if(d.late.project&&d.early.project&&d.wave.shader){
       const velocity=delta(d.late.project,d.early.project),real=delta(d.late.projectiles[0].projected,d.early.projectiles[0].projected);
       d.measurement={velocity,real,coreError:gap(real),renderError:gap(velocity),bladeError:gap(d.wave.shader.axis,velocity),
        cursorError:gap(delta(d.setup.target,d.setup.center)),travel:Math.hypot(velocity.x,velocity.y)};
      }
      console.log(id,d.measurement,d.events.map(e=>e.phase||e.type));
      fs.writeFileSync(takeDir+'/directions.json',JSON.stringify(evidence,null,2)+'\n');
    }
    await shot('cleanup');
  }catch(e){if(page)await shot('failure').catch(()=>{});throw e;}
  finally{try{await browser?.close()}finally{host?.kill()}}
 };
 await new Function('require','__dirname','__filename','takeDir','changed','previewSource','sourceSHA','evidence',driver+'\nreturn ('+action.toString()+')()')(
   createRequire(fixture),path.dirname(fixture),__filename,out,true,source,sha,evidence);
}

async function board(phase,label){
 const browser=await chromium.launch({channel:'msedge',headless:true});
 try{
 const page=await browser.newPage();
 const rows=evidence.directions.map(d=>({x:d.x,y:d.y,label:d.label,velocity:d.measurement.velocity,
   src:'data:image/png;base64,'+fs.readFileSync(out+'/'+d.id+'-'+phase+'.png').toString('base64')}));
 const bytes=await page.evaluate(async({rows,label})=>{
 const c=document.createElement('canvas');c.width=1744;c.height=1650;
 const g=c.getContext('2d');g.imageSmoothingQuality='high';
 const rect=(x,y,w,h,f)=>{g.fillStyle=f;g.fillRect(x,y,w,h)};
 const text=(s,x,y,size,color='#fff3e9',align='left',weight=600)=>{
  g.font=weight+' '+size+'px "Microsoft YaHei", "Segoe UI", sans-serif';
  g.textAlign=align;g.textBaseline='middle';g.fillStyle=color;g.fillText(s,x,y);
 };
 const hot='#ff626f',cream='#fff4e7',muted='#c8bfc9';
 rect(0,0,c.width,c.height,'#17141c');
 rect(28,32,7,44,hot);
 text('特雷西斯  ·  瞬杀',55,54,36);
 text('Q   /   八向试射',370,56,26,muted);
 text('灰烬交汇    2.5.1    /    审核预览',1716,56,23,muted,'right',500);
 for(const d of rows){
  const im=new Image();im.src=d.src;await im.decode();
  if(im.width!==1520||im.height!==1280)throw Error('Unexpected screen size');
  const x=28+(1+d.x)*568,y=104+(1+d.y)*496;
  rect(x,y,552,480,'#302a35');
  const sx=300+d.x*(d.y?38:160),sy=175+d.y*115;
  g.drawImage(im,sx,sy,920,720,x,y,552,432);
  text(d.label,x+22,y+456,22,cream);
  text(label,x+532,y+456,19,muted,'right',400);
 }
 const x=872,y=760;
 rect(596,600,552,480,'#221d27');
 text('实测飞行方向',x,646,26,cream,'center');
 for(const d of rows){
   const a=Math.atan2(d.velocity.y,d.velocity.x);
   g.save();g.translate(x,y+15);g.rotate(a);g.fillStyle=hot;
   g.fillRect(26,-2,52,4);g.beginPath();g.moveTo(76,-9);g.lineTo(96,0);g.lineTo(76,9);g.closePath();g.fill();g.restore();
 }
 g.fillStyle=cream;g.beginPath();g.arc(x,y+15,8,0,2*Math.PI);g.fill();
 text('8 / 8  命中',x,925,42,cream,'center');
 text('八个方向的刃口均朝向飞行方向',x,996,23,muted,'center',400);
 text('固定机位    /    等比裁切    /    实战截图',872,1614,20,muted,'center',400);
 return c.toDataURL('image/png').split(',')[1];},{rows,label});
 const file=out+'/特雷西斯Q_八向'+(phase==='wave'?'试射':'命中')+'.png';
 fs.writeFileSync(file,Buffer.from(bytes,'base64'));
 return record(file);
 }finally{await browser.close()}
}
async function run(){
 checkFrozen();
 const file=out+'/directions.json';
 if(process.argv[2]==='build'){
  const prior=json(file);assert.equal(prior.combinedSHA256,sha);
  Object.assign(evidence,prior);
  if(!evidence.shots.some(s=>s.label==='cleanup'))evidence.shots.push({label:'cleanup',...record(out+'/cleanup.png')});
 }else await session();
 checkFrozen();assert.equal(evidence.servedSHA256,sha);
 assert.deepEqual(evidence.errors,[]);assert.deepEqual(evidence.gpuErrors,[]);
 assert.deepEqual(evidence.directions.map(d=>d.id),['nw','n','ne','w','e','sw','s','se']);
 assert.equal(new Set(evidence.shots.map(t=>t.label)).size,41);
 for(const shot of evidence.shots)assert.equal(W.fileHash(shot.path),shot.sha256);
 for(const d of evidence.directions){
  const m=d.measurement;assert(m&&m.coreError<0.5&&m.renderError<0.5&&m.bladeError<0.05&&m.cursorError<0.01&&m.travel>120,d.id+' trajectory');
  assert(Math.hypot(m.velocity.x-m.real.x,m.velocity.y-m.real.y)<.01,d.id+' render distance');
  for(const f of [d.early,d.wave,d.late]){
   assert.equal(f.projectiles.length,1);assert(f.shader?.opacity>0,d.id+' mesh');
   assert(f.shader.axis.x*d.x+f.shader.axis.y*d.y>.99,d.id+' facing');
  }
  if(d.x)assert.equal(d.wave.face,d.x);
  assert.equal(d.indicator.slot,0);
  assert.deepEqual(d.events.filter(e=>e.type==='theresisQ').map(e=>e.phase),['cast','launch','hit','end']);
  assert(!d.events.some(e=>e.type.startsWith('attack')));
  assert(d.events.some(e=>e.type==='hit'&&e.slot===0&&e.to===d.setup.id&&e.n>0)&&d.contact.hp<d.setup.hp,d.id+' hit');
  assert.equal(d.cleanup.active,0);assert.equal(d.cleanup.native,0);assert.equal(d.cleanup.projectiles.length,0);
 }
 evidence.summary={directions:8,hits:8,maxBearingErrorDegrees:Math.max(...evidence.directions.map(d=>d.measurement.renderError)),
   maxBladeErrorDegrees:Math.max(...evidence.directions.map(d=>d.measurement.bladeError)),cleaned:8};
 evidence.presentationSHA256=W.fileHash(__filename);
 evidence.boards=[await board('wave','飞行'),await board('contact','命中')];
 evidence.passed=true;
 fs.writeFileSync(file,JSON.stringify(evidence,null,2)+'\n');
 console.log(file,evidence.summary,evidence.boards);
}
run().catch(e=>{console.error(e.stack);process.exitCode=1});
