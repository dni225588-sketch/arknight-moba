'use strict';
// FX251-08. Local programming fixture. The baseline is the exact b2 request.
// Only the candidate runtime in the second review tab is fulfilled from memory.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const vm=require('node:vm'),{pathToFileURL}=require('node:url'),{createRequire}=require('node:module');
const W=require('../../workflow.cjs'),{chromium}=require('../../browser-dependencies.cjs');
process.chdir(path.resolve(__dirname,'../../..'));
const tag='b2',file='.local/fx251/'+tag+'.json',json=p=>JSON.parse(fs.readFileSync(p,'utf8'));
const entry=json(file),meta=json(entry.source),base=fs.readFileSync(path.join(entry.game,'assets',meta.runtime),'utf8');
assert.equal(meta.version,'2.5.1');assert.equal(entry.tag,tag);
function checkFrozen(){
 assert.equal(entry.sourceSHA256,W.fileHash(entry.source));assert.equal(entry.inventorySHA256,W.fileHash(entry.inventory));
 assert.equal(entry.fingerprint.runtimeSHA256,W.sha(base));assert.equal(meta.runtimeSHA256,W.sha(base));
 for(const [f,digest] of Object.entries(entry.critical))assert.equal(W.fileHash(path.join(entry.game,f)),digest,f);
}
checkFrozen();
const out='reports/fx251/q-review',fixture=path.resolve('tools/op250/ther-test.cjs');
const patchFile=path.join(__dirname,'q.cjs');
const html=out+'/特雷西斯Q_斩击对比.html',png=out+'/特雷西斯Q_三阶段对照.png';
const fps=60,frames=121,clip={x:540,y:108,width:812,height:432};
const dep={task:'FX251-08',preview:true,version:meta.version,tag,source:entry.source,sourceSHA256:entry.sourceSHA256,
 fixture:'tools/op250/ther-test.cjs',fixtureSHA256:W.fileHash(fixture),captureSHA256:W.fileHash(__filename),runtimeSHA256:W.sha(base),fps,frames,clip};
async function take(name){
 const changed=name==='candidate',src=changed?require('./q.cjs').patch(base):base;
 new vm.Script(src);
 const sourceSHA=W.sha(src),dest=out+'/'+name;
 if(changed)assert.notEqual(sourceSHA,dep.runtimeSHA256);
 let driver=fs.readFileSync(fixture,'utf8').split('async function arm(config)')[0];
 function sub(a,b){assert.equal(driver.split(a).length,2,a);driver=driver.replace(a,()=>b);}
 sub('process.argv.slice(2)',"['b2','pc','theresis']");
 sub("'.local/op250/'","'.local/fx251/'");
 sub("'reports/op250/'+tag+'/combat-'+device+'-'+key","takeDir");
 sub("m:local23,lan:LAN","m:local23,lan:LAN,nums:damageNums,timer(){acc23=.000001;last=window.clock251},canvas:fxCanvas");
 sub("if(window.hold250&&performance.now()<window.hold250.deadline)return raf(step);","if(window.queue251){window.queue251.push(callback);return;}window.clock251=t;");
 sub("page.setDefaultTimeout(92000);","page.setDefaultTimeout(92000);report.gpuErrors=[];page.on('console',msg=>{if(/shader error|gl_invalid|error compiling|link failed|invalid_program|program not valid|failed to compile|context lost|webgl.*error/i.test(msg.text()))report.gpuErrors.push(msg.text().slice(-1200))});");
 sub("const served=page.waitForResponse","if(changed)await page.route(url,async route=>{const response=await route.fetch();assert.equal(W.sha(await response.body()),fp.runtimeSHA256);await route.fulfill({response,body:previewSource,contentType:'application/javascript; charset=utf-8'});});const served=page.waitForResponse");
 sub("assert.equal(report.servedSHA256,fp.runtimeSHA256);","assert.equal(report.servedSHA256,sourceSHA);");
 sub("assert.equal(runtime.split(marker).length,2);","assert.equal(previewSource.split(marker).length,2);");
 sub("runtime.slice(0,runtime.indexOf(marker))","previewSource.slice(0,previewSource.indexOf(marker))");
 sub("await cdp.send('Debugger.enable');",`await cdp.send('Debugger.enable');
 const beforeRoster=previewSource.slice(0,previewSource.indexOf('local23=new CORE23.Match(c,seats149s')).split('\\n');
 const seed="(()=>{let n=7854;window.rand251=Math.random;Math.random=()=>((n=(Math.imul(n,1664525)+1013904223)>>>0)/4294967296);return false;})()";
 await cdp.send('Debugger.setBreakpointByUrl',{url,lineNumber:beforeRoster.length-1,columnNumber:beforeRoster.at(-1).length,condition:seed});`);
 sub("await shot('before-learn');","await page.evaluate(()=>{if(window.rand251)Math.random=window.rand251;});");
 sub("await shot('learned');","/* Recorded through the real upgrade button. */");
 sub("await shot('idle');","await page.waitForTimeout(1250);");
 const capture=async function(){
   try{
     await enter();
     const context=await page.evaluate(()=>{
       const a=test250,{p,q,m,basis,sync}=a,r=basis().right;
       Object.assign(p,{x:0,z:-7.6,level:10,skillLv:[3,3,2],face:1,cd:999});
       m.stats(p);p.hp=p.maxHp;p.mp=p.maxMp;
       Object.assign(q,{x:p.x+14*r.x,z:p.z+14*r.z,hp:q.maxHp,cd:999,face:-1});
       a.focus(p.x,p.z);sync();
       return {origin:{x:p.x,z:p.z},enemy:{x:q.x,z:q.z},dir:r,range:22,distance:14,hero:p.hero,target:q.hero,start:a.project(p.x,0,p.z),end:a.project(q.x,0,q.z),seeded:!!window.rand251};
     });
     assert(context.seeded);assert(context.end.x>context.start.x+240,JSON.stringify(context));
     await page.waitForTimeout(650);
     await page.mouse.move(context.end.x,context.end.y);await page.keyboard.press('q');
     await wait(()=>window.__TACTICALUI.indicator()?.slot===0);
     const aim=await page.evaluate(()=>window.__TACTICALUI.indicator());
     assert.equal(aim.range,22);
     await shot('aim');
     const freeze=await page.evaluate(async()=>{
       window.queue251=[];
       await new Promise(res=>setTimeout(res,125));
       const a=test250;
       a.timer();a.m.t=52.2;a.sync();a.log.length=0;
       window.fxAudio250.length=0;
       return {time:a.m.t,cc:queue251.length,hp:a.q.hp,initial:window.__THERESIS250.status(),timer:clock251};
     });
     assert(freeze.cc>0);
     await page.mouse.click(context.end.x,context.end.y);
     console.log(name,context,aim,freeze.cc);
     const timeline=[];
     for(let i=0;i<frames;i++){
       const info=await page.evaluate(async ({i,fps})=>{
         const a=test250,{m,p,q}=a;
         for(let j=a.nums.length-1;j>=0;j--)if(String(a.nums[j].text).includes('龙门币'))a.nums.splice(j,1);
         window.clock251+=1000/fps;
         const callbacks=queue251.splice(0);
         if(!callbacks.length)throw Error('No rendering callback');
         for(const render of callbacks)render(clock251);
         await new Promise(res=>setTimeout(res,3));
         const fx=__THERESIS250.status(),native=__THERESIS_CLIENT.state(),sk=a.model().skeleton;
         return {i,t:m.t,hp:q.hp,face:sk.mirror159F?-1:1,animation:a.model().state.getCurrent(0)?.animation?.name,
          phase:a.log.filter(e=>e.type==='theresisQ').at(-1)?.phase,active:fx.active,draws:fx.draws,effects:native.effects,
          charge:a.lan.me.theresis.qCharges,projectiles:m.theresisProjectiles?.length||0};
       },{i,fps});
       const frame=String(i).padStart(3,'0')+'.jpg';
       const bytes=await page.screenshot({clip,type:'jpeg',quality:97,path:path.join(dir,frame),timeout:16000});
       timeline.push({...info,file:frame,sha256:W.sha(bytes)});
       if(i%24===0)console.log(name,i,info.t,info.phase,info.hp,info.active,info.effects);
     }
     await shot('cleanup');
     const after=await page.evaluate(()=>({
       fx:__THERESIS250.status(),native:__THERESIS_CLIENT.state(),audio:__THERESIS_AUDIO.status(),
       events:test250.log.filter(e=>e.from===test250.p.id&&['theresisQ','attack','attackStart188','skill','hit'].includes(e.type)),
       sounds:window.fxAudio250.map(({buffer,...s})=>s),projectiles:test250.m.theresisProjectiles?.length||0
     }));
     const detail={...dep,name,changed,servedSHA256:report.servedSHA256,renderer:report.renderer,shots:report.shots,aim,context,freeze,timeline,after,errors:report.errors};
     if(changed)detail.patchSHA256=W.fileHash(patchFile);
     const summary=path.join(dir,'take.json');
     fs.writeFileSync(summary,JSON.stringify(detail,null,2)+'\n');
     assert.deepEqual(report.errors,[]);
     const qEvents=after.events.filter(e=>e.type==='theresisQ');
     assert.deepEqual(qEvents.map(e=>e.phase),['cast','launch','hit','end']);
     assert.equal(after.events.filter(e=>e.type==='skill'&&e.slot===0).length,1);
     assert.equal(after.events.filter(e=>e.type==='attack'||e.type==='attackStart188').length,0);
     assert.equal(qEvents[2].to,await page.evaluate(()=>test250.q.id));
     assert(timeline.at(-1).hp<freeze.hp);
     assert(timeline.filter(f=>f.phase==='launch').every(f=>f.face===1));
     for(const part of ['cast','wave','qHit'])assert(after.fx.draws[part]>0,part);
     assert.equal(after.fx.active,0);assert.equal(after.native.effects,0);assert.equal(after.native.cloneViews.count,0);
     assert.equal(after.projectiles,0);assert.equal(after.audio.voices,0);assert.deepEqual(after.audio.errors,[]);
     assert(after.sounds.some(s=>s.gain>0&&s.nonzero&&s.state==='running'),'Q sound missing');
     assert.equal(timeline.length,frames);
     // Independent Q with three live shades. The second run never enters the comparison film.
     if(changed){
       await page.evaluate(()=>{test250.log.length=0;window.advance251=async n=>{
         for(let i=0;i<n;i++){
           window.clock251+=50;
           const callbacks=queue251.splice(0);
           if(!callbacks.length)throw Error('No callbacks for the mirror test');
           for(const f of callbacks)f(clock251);
           await new Promise(r=>setTimeout(r,3));
         }
       };});
       await page.keyboard.press('r');await page.evaluate(()=>advance251(14));
       assert(await page.evaluate(()=>!!test250.lan.me.theresis?.r?.active),'R live');
       await page.mouse.move(context.start.x-260,context.start.y);await page.keyboard.press('q');
       await page.evaluate(()=>advance251(2));
       assert.equal(await page.evaluate(()=>__TACTICALUI.indicator()?.slot),0);
       await page.mouse.click(context.start.x-260,context.start.y);await page.evaluate(()=>advance251(14));
       detail.shades=await page.evaluate(()=>({fx:__THERESIS250.status(),native:__THERESIS_CLIENT.state().cloneViews,
         events:test250.log.filter(e=>e.type==='theresisQ'&&e.phase==='launch')}));
       await shot('shades-wave');
       assert.equal(detail.shades.events.length,4);assert.equal(detail.shades.native.count,3);
       assert(detail.shades.fx.draws['shade-wave']>0&&detail.shades.fx.draws['shade-cast']>0);
       assert.equal(detail.shades.fx.poses.filter(v=>v.shade&&v.face===-1).length,3);
       await page.evaluate(()=>advance251(330));await page.waitForTimeout(750);
       detail.shadesCleanup=await page.evaluate(()=>({fx:__THERESIS250.status().active,effects:__THERESIS_CLIENT.state().effects,
          clones:__THERESIS_CLIENT.state().cloneViews.count,projectiles:test250.m.theresisProjectiles?.length||0,voices:__THERESIS_AUDIO.status().voices}));
       await shot('shades-cleanup');assert.deepEqual(Object.values(detail.shadesCleanup),[0,0,0,0,0]);
     }
     detail.gpuErrors=report.gpuErrors;assert.deepEqual(detail.gpuErrors,[]);assert.deepEqual(report.errors,[]);
     detail.passed=true;fs.writeFileSync(summary,JSON.stringify(detail,null,2)+'\n');
     return detail;
   }finally{try{if(browser)await browser.close()}finally{host?.kill()}}
 };
 return new Function('require','__dirname','__filename','takeDir','changed','previewSource','sourceSHA','dep','fps','frames','clip','name','patchFile',
    driver+'\nreturn ('+capture.toString()+')()')(createRequire(fixture),path.dirname(fixture),__filename,dest,changed,src,sourceSHA,dep,fps,frames,clip,name,patchFile);
}


const movie=out+'/特雷西斯Q_原速与慢放.mp4';
const single=out+'/过程_双轨.mp4';
const reviewFile=out+'/preview.json';
const encoderPath='tools/fx251/ther-review/video.cjs';
function mp4(parts,description,w,h,fps){
 const encoder=fs.readFileSync(encoderPath,'utf8');
 const i=encoder.indexOf('const text=s=>'),j=encoder.indexOf('async function encode(',i);
 assert(i>0&&j>i);
 const mux=Function('assert','w','h','fps',encoder.slice(i,j)+'\nreturn mux;')(assert,w,h,fps);
 return mux(parts.map((row,n)=>{
   assert.equal(row.stamp,Math.round(n*1e6/fps));
   return {key:row.key,bytes:Buffer.from(row.data,'base64')};
 }),Buffer.from(description,'base64'));
}
function proof(name){
 const folder=out+'/'+name,d=json(folder+'/take.json');assert(d.passed&&d.preview);
 assert.equal(d.runtimeSHA256,dep.runtimeSHA256);assert.equal(d.timeline.length,frames);
 assert.deepEqual(d.clip,clip);assert.deepEqual(d.errors,[]);assert.deepEqual(d.gpuErrors,[]);
 assert.equal(d.fixtureSHA256,dep.fixtureSHA256);
 const expected=name==='original'?dep.runtimeSHA256:W.sha(require('./q.cjs').patch(base));
 assert.equal(d.servedSHA256,expected);
 for(const [i,f] of d.timeline.entries()){
   assert.equal(f.i,i);assert.equal(f.sha256,W.fileHash(folder+'/'+f.file));
 }
 for(const shot of d.shots)assert.equal(shot.sha256,W.fileHash(shot.path));
 return d;
}
function mkControls(){
 const $=id=>document.getElementById(id),v=$('source'),run=$('go'),pos=$('position'),last=Number(pos.max);
 const a=$('old').getContext('2d'),b=$('new').getContext('2d');
 const marks=[...document.querySelectorAll('[data-frame]')],speeds=[...document.querySelectorAll('[data-rate]')];
 let current=0;
 function draw(){
   if(v.readyState<2)return;
   const i=current=Math.max(0,Math.min(last,Math.floor(v.currentTime*60+.001)));
   a.drawImage(v,0,0,812,432,0,0,812,432);b.drawImage(v,812,0,812,432,0,0,812,432);
   pos.value=i;pos.style.setProperty('--pct',100*i/last+'%');
   $('time').textContent=(i/60).toFixed(2)+' s';
   $('idx').textContent=String(i+1).padStart(3,'0')+' / '+(last+1);
   const phase=i<29?0:i<50?1:i<68?2:3;
   marks.forEach((item,n)=>item.setAttribute('aria-current',phase===n));
 }
 const animate=()=>{if(!v.paused)draw();requestAnimationFrame(animate);};
 function advance(n){v.pause();v.currentTime=(Math.max(0,Math.min(last,n))+.20)/60;}
 function playback(){if(v.paused)v.play().catch(()=>{});else v.pause();}
 v.addEventListener('seeked',draw);
 v.addEventListener('pause',()=>{draw();run.textContent='播放';});
 v.addEventListener('play',()=>{run.textContent='暂停';});
 v.addEventListener('loadeddata',()=>{draw();document.body.dataset.ready='1';v.play().catch(()=>{run.textContent='播放';});},{once:true});
 speeds.forEach(s=>s.onclick=()=>{v.playbackRate=Number(s.dataset.rate);speeds.forEach(t=>t.setAttribute('aria-pressed',t===s));});
 marks.forEach(s=>s.onclick=()=>advance(Number(s.dataset.frame)));
 run.onclick=playback;
 $('back').onclick=()=>advance(current-1);
 $('next').onclick=()=>advance(current+1);
 pos.oninput=()=>advance(Number(pos.value));
 $('bigger').onclick=()=>{const zoom=document.body.classList.toggle('zoom');$('bigger').textContent=zoom?'左右对照':'放大优化版';};
 document.addEventListener('keydown',e=>{
   if(e.altKey||e.ctrlKey||e.metaKey||e.target.tagName==='INPUT'||e.target.tagName==='BUTTON'&&e.code==='Space')return;
   if(e.code==='Space'){e.preventDefault();playback();}
   else if(e.code==='ArrowLeft'||e.code==='ArrowRight'){e.preventDefault();advance(current+(e.code==='ArrowLeft'?-1:1));}
 });
 v.defaultPlaybackRate=.5;v.playbackRate=.5;v.src=$('movie').textContent.trim();animate();
}
function webPage(movieB64){
 return `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>特雷西斯 · 瞬杀　斩击对比</title><style>
:root{color-scheme:dark;--red:#ff655f;--cream:#fff1dc;--muted:#bdaea9;--line:#4e3a3d;--sans:"Microsoft YaHei UI","PingFang SC",sans-serif}
*{box-sizing:border-box}body{margin:0;background:radial-gradient(90% 70% at 100% 0,#421d28,transparent 84%),#151215;color:var(--cream);font-family:var(--sans);min-height:100vh;display:grid;place-items:center}
main{padding:clamp(16px,3vw,46px);width:min(100%,1760px)}
header,section,footer,.panel,.keys,.group,.row,.legend{display:flex;align-items:center;gap:14px}
header{justify-content:space-between;padding:0 0 20px;border-bottom:1px solid var(--line)}
h1{font-weight:800;margin:6px 0 0;font-size:clamp(24px,2.5vw,40px);letter-spacing:.02em}
.kicker,small,.mono{font:600 12px/1.4 Consolas,monospace;color:var(--muted);letter-spacing:.12em}
.kicker{color:#f19983}h1 em{font-style:normal;color:#e6b39e;font-size:.68em;font-weight:500}
.tag{padding:7px 11px;border:1px solid #b67f6a;color:#ffc6a7;font-size:13px;white-space:nowrap}
section{gap:16px;padding:20px 0;align-items:flex-start}article{width:50%;min-width:0}.legend{margin-bottom:12px;gap:12px;font-size:19px;font-weight:700}
.legend span{padding:3px 8px;color:#22181d;background:#d9c6ad;font:800 italic 16px Georgia}.legend small{font:14px var(--sans);letter-spacing:0;margin-left:auto}
article+article span{color:#280e18;background:var(--red)}canvas{display:block;width:100%;height:auto;background:#221b20}
.panel{padding:12px 0 18px;gap:18px}.row{flex:1;gap:18px}.row output{font:17px Consolas,monospace;white-space:nowrap}
#position{--pct:0%;min-width:75px;width:100%;height:5px;background:linear-gradient(to right,var(--red) var(--pct),#5b4249 var(--pct));appearance:none;cursor:pointer;accent-color:#ff9380}
#position::-webkit-slider-thumb{appearance:none;width:13px;height:20px;border:0;background:#ffbc91}
button{padding:9px 14px;min-height:40px;background:#34282d;color:var(--cream);font:600 14px var(--sans);border:1px solid #554047;cursor:pointer}
button:hover,button:focus-visible{background:#674145;color:white}
button[aria-pressed=true],#go{background:#e95552;border-color:#e95552;color:white}
.group,.keys{gap:6px}.keys button{font-variant-numeric:tabular-nums}
nav{display:grid;grid-template-columns:repeat(4,1fr);gap:8px}nav button{text-align:left;padding:15px 18px;display:flex;align-items:center;justify-content:space-between;gap:8px;border:0;border-top:3px solid transparent;background:#241e22}
nav button[aria-current=true]{border-color:var(--red);background:#42272f}nav small{letter-spacing:.03em}footer{margin-top:18px;justify-content:space-between;color:var(--muted);font-size:14px}footer p{margin:0;line-height:1.7}
.zoom article:first-child{display:none}.zoom article{width:min(100%,1100px);margin:auto}
@media(max-width:980px){.panel{flex-wrap:wrap;gap:10px}.row{flex-basis:100%;order:-1}.keys{margin-left:auto}.legend{font-size:17px}.legend small{font-size:12px}nav button{padding:10px}.tag{font-size:12px}}
@media(max-width:690px){header{gap:4px;align-items:flex-start;padding-bottom:10px}.kicker{font-size:10px}section{flex-direction:column;padding:12px 0;gap:12px}article{width:100%}.legend{margin-bottom:6px}button{font-size:13px;padding:6px 9px;min-height:37px}.group,.keys{gap:3px}.panel{padding:6px 0 12px;gap:8px}nav button{flex-direction:column;align-items:flex-start;gap:4px}nav small{font-size:11px}footer{font-size:12px;flex-wrap:wrap}#idx{display:none}h1 em{display:block;margin-top:4px}.tag{padding:5px 7px}}
</style></head>
<body><main>
<header><div><div class="kicker">灰烬交汇　 /　 2.5.1　·　Q</div><h1>特雷西斯 · 瞬杀　<em>斩击清晰度对照</em></h1></div><div class="tag">审核预览 · 未正式发布</div></header>
<section>
<article><div class="legend"><span>A</span>原版<small>原有斩弧与白色箭头</small></div><canvas id="old" width="812" height="432"></canvas></article>
<article><div class="legend"><span>B</span>优化版<small>主斩弧与贴地轨迹</small></div><canvas id="new" width="812" height="432"></canvas></article>
</section>
<div class="panel"><div class="group"><button id="go">播放</button><button id="back">上一帧</button><button id="next">下一帧</button></div>
<div class="row"><output id="time">0.00 s</output><input id="position" type="range" min="0" max="120" value="0" aria-label="按帧定位"><output class="mono" id="idx">001 / 121</output></div>
<div class="keys"><button data-rate=".25">0.25×</button><button data-rate=".5" aria-pressed="true">0.5×</button><button data-rate="1">原速</button></div></div>
<nav><button data-frame="18">前摇 <small>0.30 s</small></button><button data-frame="40">飞行 <small>0.67 s</small></button><button data-frame="52">接触 <small>0.87 s</small></button><button data-frame="96">消散 <small>1.60 s</small></button></nav>
<footer><p>同一机位向右施放，目标距离 14。两版命中时刻一致，伤害均为 266 + 106。<br>点击阶段可暂停对照，方向键逐帧查看。此预览无声。</p><button id="bigger">放大优化版</button></footer>
</main>
<video id="source" muted playsinline loop preload="auto" hidden></video>
<script type="text/plain" id="movie">data:video/mp4;base64,${movieB64}</script>
<script>(${mkControls.toString()})()</script></body></html>`;
}

async function encode(){
 const pairs=window.pairs;
 const left=24,right=852;
 const paper='#fff0db',muted='#d6bbb0',red='#ff766d',ink='#191418';
 function sheet(w,h){
   const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
   const c=canvas.getContext('2d',{alpha:false});
   const fill=(x,y,a,b,color)=>{c.fillStyle=color;c.fillRect(x,y,a,b);};
   const line=(s,x,y,size,colour=paper,bold=false,align='left')=>{
     c.font=(bold?'700 ':'500 ')+size+'px "Microsoft YaHei UI",sans-serif';c.fillStyle=colour;c.textAlign=align;c.fillText(s,x,y);
   };
   const header=()=>{
     fill(0,0,w,h,ink);fill(24,25,5,36,red);
     line('特雷西斯  ·  瞬杀',46,54,32,paper,true);
     line('Q   /   斩击清晰度对照',345,53,23,muted);
     line('灰烬交汇    /    2.5.1     ·     审核预览     ·     未正式发布',w-24,49,19,muted,false,'right');
     for(let n=0;n<2;n++){
       const x=n?right:left;
       fill(x,82,812,52,'#33272c');fill(x+13,92,38,32,n?red:muted);
       line(n?'B':'A',x+32,116,23,ink,true,'center');
       line(n?'优化版':'原版',x+68,117,24,paper,true);
       line(n?'主斩弧与贴地轨迹':'原有斩弧与白色箭头',x+796,116,18,muted,false,'right');
     }
   };
   return {canvas,c,fill,line,header};
 }
 function pics(o,i,y,x=left,gap=16){
   o.c.drawImage(pairs[i][0],x,y);o.c.drawImage(pairs[i][1],x+812+gap,y);
 }
 const poster=sheet(1688,1580);
 poster.header();
 for(const [j,[i,label]] of [[18,'前摇'],[40,'飞行'],[52,'接触']].entries()){
   const y=134+466*j;
   pics(poster,i,y);
   poster.fill(24,y+432,1640,34,'#2c2227');
   poster.line('0'+(j+1)+'    '+label,42,y+456,18,paper,true);
   poster.line((i/60).toFixed(2)+' s',1646,y+455,17,muted,false,'right');
 }
 poster.line('同一机位与方向   /   目标距离 14   /   实际命中伤害均为 266 + 106',24,1565,18,muted);
 const still=poster.canvas.toDataURL('image/png').split(',')[1];
 function b64(u){let s='';for(let i=0;i<u.length;i+=0x4000)s+=String.fromCharCode(...u.subarray(i,i+0x4000));return btoa(s);}
 async function create(clean){
   const w=clean?1624:1688,h=clean?432:650,fps=clean?60:30,o=sheet(w,h),parts=[];
   let description=null,n=0,err;
   const encoder=new VideoEncoder({output(c,data){
     const u=new Uint8Array(c.byteLength);c.copyTo(u);
     parts.push({key:c.type==='key',stamp:c.timestamp,data:b64(u)});
     if(data.decoderConfig?.description)description=b64(new Uint8Array(data.decoderConfig.description));
   },error:e=>{err=String(e)}});
   encoder.configure({codec:'avc1.42002a',width:w,height:h,framerate:fps,bitrate:clean?24000000:11000000,
    hardwareAcceleration:'prefer-software',latencyMode:'realtime',avc:{format:'avc'}});
   if(!clean)o.header();
   const timeline=clean?[[121,1]]:[[60,1],[60,1],[120,.5],[240,.25],[60,1]];
   for(const [length,speed] of timeline)for(let t=0;t<length;t++){
      const i=clean?t:Math.floor(t*2*speed);
      if(clean)pics(o,i,0,0,0);
      else{
        pics(o,i,134);o.fill(0,566,w,h-566,ink);
        o.line(speed===1?'原速   1×':'慢放   '+speed+'×',24,618,25,paper,true);
        o.line(i<29?'前摇':i<50?'飞行':i<68?'接触':'消散',240,618,23,red,true);
        o.fill(345,606,920,5,'#544046');o.fill(345,606,920*i/120,5,red);
        o.line((i/60).toFixed(2)+' s',1295,616,21,muted);
        o.line('伤害均为 266 + 106',w-24,618,21,muted,true,'right');
      }
      const v=new VideoFrame(o.canvas,{timestamp:Math.round(n*1e6/fps),duration:Math.round(1e6/fps)});
      encoder.encode(v,{keyFrame:t===0||t%30===0});v.close();n++;
      while(encoder.encodeQueueSize>9&&!err)await new Promise(r=>setTimeout(r,3));
      if(err)throw Error(err);
   }
   await encoder.flush();encoder.close();
   return {w,h,fps,n,parts,description};
 }
 return {still,raw:await create(true),cut:await create(false)};
}
async function build(){
 const orig=proof('original'),candidate=proof('candidate');
 assert.equal(candidate.patchSHA256,W.fileHash(patchFile),'patch changed after capture');
 assert.deepEqual(orig.context,candidate.context);assert.deepEqual(orig.aim,candidate.aim);
 const study=r=>r.timeline.map(f=>[f.i,f.t,f.hp,f.face,f.phase,f.charge,f.projectiles]);
 assert.deepEqual(study(orig),study(candidate));
 const events=r=>r.after.events.map(e=>[e.type,e.phase,e.t,e.slot,e.n,e.x,e.z]);
 assert.deepEqual(events(orig),events(candidate));
 assert.deepEqual(orig.after.events.filter(e=>e.type==='hit').map(e=>e.n),[266,106]);
 const sounds=r=>r.after.sounds.map(({at,...v})=>v);
 assert.deepEqual(sounds(orig),sounds(candidate));
 assert.equal(candidate.shades.native.count,3);assert(Object.values(candidate.shadesCleanup).every(x=>x===0));
 const browser=await chromium.launch({channel:'msedge',headless:true,args:['--mute-audio']});
 const errors=[],shots=[];
 const inspect=p=>p.on('pageerror',e=>errors.push(String(e.stack||e).slice(0,700)));
 try{
   const p=await browser.newPage();inspect(p);
   await p.goto(pathToFileURL(path.resolve(out+'/original/aim.png')).href);
   await p.evaluate(()=>{window.pairs=[]});
   for(let k=0;k<frames;k+=10){
     const rows=orig.timeline.slice(k,k+10).map((v,j)=>[orig,candidate].map(r=>'data:image/jpeg;base64,'+fs.readFileSync(out+'/'+r.name+'/'+v.file).toString('base64')));
     await p.evaluate(async rows=>{
       for(const row of rows)pairs.push(await Promise.all(row.map(async src=>{const im=new Image();im.src=src;await im.decode();return im;})));
     },rows);
   }
   const encoded=await p.evaluate(encode);
   fs.writeFileSync(png,Buffer.from(encoded.still,'base64'));
   for(const [file,o] of [[single,encoded.raw],[movie,encoded.cut]]){
     assert.equal(o.n,o.parts.length);assert(o.description);
     fs.writeFileSync(file,mp4(o.parts,o.description,o.w,o.h,o.fps));console.log(file,o.n,o.fps);
   }
   await p.close();
   fs.writeFileSync(html,webPage(fs.readFileSync(single).toString('base64')));
   const q=await browser.newPage({viewport:{width:1688,height:650}});inspect(q);
   await q.goto(pathToFileURL(path.resolve(movie)).href);
   const film=await q.evaluate(()=>{
     const v=document.querySelector('video');v.muted=true;v.pause();v.removeAttribute('controls');
     return {width:v.videoWidth,height:v.videoHeight,duration:v.duration,samples:[]};
   });
   assert.equal(film.width,1688);assert.equal(film.height,650);assert(Math.abs(film.duration-18)<.01);
   for(const t of [.32,.67,.88,5.4,11.5,17.8]){
     await q.evaluate(async t=>{
       const v=document.querySelector('video');await new Promise((res,rej)=>{const timer=setTimeout(()=>rej(Error('seek timeout')),5000);v.onseeked=()=>{clearTimeout(timer);res()};v.currentTime=t;});
     },t);
     await q.waitForTimeout(55);film.samples.push([t,W.sha(await q.screenshot())]);
   }
   assert(new Set(film.samples.map(x=>x[1])).size>=5);await q.close();
   for(const mobile of [false,true]){
     const size=mobile?{width:390,height:844}:{width:1440,height:840};
     const screen=await browser.newPage({viewport:size,hasTouch:mobile,isMobile:mobile,deviceScaleFactor:1});inspect(screen);
     await screen.goto(pathToFileURL(path.resolve(html)).href);await screen.waitForSelector('body[data-ready="1"]');
     await screen.waitForFunction(()=>!document.querySelector('video').paused&&document.querySelector('video').currentTime>.05);
     await screen.locator('[data-rate=".25"]').click();
     assert.equal(await screen.locator('video').evaluate(v=>v.playbackRate),.25);
     const views=[];
     for(const value of [18,40,52]){
       await screen.locator('[data-frame="'+value+'"]').click();
       await screen.waitForFunction(v=>document.getElementById('position').value===String(v)&&document.querySelector('video').paused,value);
       views.push(await screen.evaluate(()=>[...document.querySelectorAll('canvas')].map(el=>{
         const c=el.getContext('2d').getImageData(0,0,812,432).data;
         let n=0;for(let i=0;i<c.length;i+=36)n=(n+c[i])|0;return n;
       })));
     }
     assert(views.every(([a,b])=>a!==b&&a>500000&&b>500000));
     assert.equal(new Set(views.map(x=>x[1])).size,3);
     await screen.locator('#back').click();await screen.waitForFunction(()=>document.getElementById('position').value==='51');
     await screen.locator('#next').click();await screen.waitForFunction(()=>document.getElementById('position').value==='52');
     assert(await screen.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
     const file=out+'/'+(mobile?'mobile':'desktop')+'.png';
     await screen.screenshot({path:file,fullPage:true});shots.push({file,sha256:W.fileHash(file),views});
     await screen.locator('#bigger').click();assert(await screen.locator('body.zoom').count()===1);
     await screen.close();
   }
   const record=file=>({path:file,sha256:W.fileHash(file),bytes:fs.statSync(file).size});
   const log={...dep,passed:true,patchSHA256:W.fileHash(patchFile),candidateRuntimeSHA256:candidate.servedSHA256,encoderSHA256:W.fileHash(encoderPath),
    method:'Isolated quick deployment on 2.5.1 b2. Seeded bot seats, no AI, camera and ranks staged. Keyboard Q with mouse confirmation. Fixed 60 Hz animation and original 20 Hz simulation. Currency popups hidden in the crop. Candidate script fulfilled in memory. Silent review with Web Audio playback evidence in each take. Simulated touch reviewed only for offline viewer.',
    original:record(out+'/original/take.json'),candidate:record(out+'/candidate/take.json'),shots,errors,
    framesAligned:true,events:events(orig),audio:sounds(orig),cleanup:candidate.shadesCleanup,film,html:record(html),poster:record(png),video:record(movie)};
   assert.deepEqual(errors,[]);checkFrozen();fs.writeFileSync(reviewFile,JSON.stringify(log,null,2)+'\n');console.log(reviewFile,log.passed);
 }finally{await browser.close();}
}
async function run(){
 const mode=process.argv[2]||'all';assert(['all','original','candidate','build'].includes(mode));
 if(mode==='original'||mode==='candidate')await take(mode);
 else{if(mode==='all')await Promise.all([take('original'),take('candidate')]);await build();}
 checkFrozen();
}
run().catch(e=>{console.error(e.stack);process.exitCode=1;});
