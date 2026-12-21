'use strict';
const fs=require('node:fs'),path=require('node:path'),cp=require('node:child_process'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const {chromium}=require('./browser-dependencies.cjs');
const root=path.resolve(__dirname,'..'),[tag,run,testMode='pc']=process.argv.slice(2);
assert(/^(a1|t[1-9][0-9]*)$/.test(tag)&&/^[a-z0-9-]+$/.test(run));
const ptr=require('../.local/'+(tag==='a1'?'aim227':'tal228')+'/'+tag+'.json');
const ctx=require('./workflow.cjs').context(root,ptr);
const meta=ctx.meta,dir=path.join(root,'reports/tal228',run),game=path.resolve(root,meta.game);
const touch=testMode.includes('touch'),primed=testMode.includes('primed'),software=testMode.includes('software'),remote=testMode.includes('remote');
const port=remote?'19895':touch?'19892':'19891',url='http://127.0.0.1:'+port;
assert(!fs.existsSync(dir));
fs.mkdirSync(dir,{recursive:true});
const hash=v=>crypto.createHash('sha256').update(v).digest('hex'),original=fs.readFileSync(path.join(game,'assets',meta.runtime),'utf8');
assert.equal(hash(original),meta.runtimeSHA256);
const tested=original;
function instrument(src,a,b){assert.equal(src.split(a).length,2);return src.replace(a,()=>b+a);}
let injected=instrument(tested,'window.__EXPANSION.ready=true;','window.__swordInspect001=s=>eval(s);\n');
injected=instrument(injected,'function frame(){const scope=local23||((LAN.token',"window.__swordState001=()=>({created:fxCreated.slice(),raw:nativeRaw?.status(),fxError,sounds:soundPlayed.slice(),counters:{...fxCounters}});\n");
injected=instrument(injected,'function write(h){h.g.root.updateWorldMatrix(true,false);','');
injected=injected.replace('function write(h){h.g.root.updateWorldMatrix(true,false);','function write(h){if(h.e?.type==="basicBlade"||h.e?.type==="qBlade")window.__blade228=h;h.g.root.updateWorldMatrix(true,false);');
injected=instrument(injected,'function drawUI(){uctx.globalAlpha=1;', '');
injected=injected.replace('function drawUI(){uctx.globalAlpha=1;', 'function drawUI(){window.__record228?.();uctx.globalAlpha=1;');
const report={passed:false,runtimeSHA256:meta.runtimeSHA256,testedRuntimeSHA256:hash(tested),injectedRuntimeSHA256:hash(injected),fingerprint:ctx.fp,task:"FX-228",tag,harnessSHA256:hash(fs.readFileSync(__filename)),
  kind:'Instrumented offline exercise, controlled hero and target positions; actual intents, native FX, pose and cleanup. Not a live team or audio listening test.',attacks:[],skills:[],errors:[]};
injected=instrument(injected,'h.g.root.position.set(p.x,2.6,p.z);','window.__impactTrace?.(h,e,p);');
report.injectedRuntimeSHA256=hash(injected);let browser,server;
(async()=>{
  const hostScript=tag==='a1'?'tools/start-aim227.cjs':'tools/start-tal228.cjs';
  server=cp.spawn(process.execPath,[hostScript,port,tag,'--managed-host'],{cwd:root,windowsHide:true,stdio:'ignore'});
  for(let i=0;i<80;i++){assert.equal(server.exitCode,null);if(await fetch(url+'/moba_single.html').then(r=>r.ok).catch(()=>false))break;await new Promise(r=>setTimeout(r,150));}
  const raw=await fetch(url+'/assets/'+meta.runtime);assert(raw.ok);assert.equal(hash(Buffer.from(await raw.arrayBuffer())),meta.runtimeSHA256);
  browser=await chromium.launch({channel:'msedge',headless:true,args:[...(software?['--use-angle=swiftshader','--enable-unsafe-swiftshader']:[]),'--mute-audio','--no-first-run','--disable-sync','--disable-component-update']});
  const context=await browser.newContext({viewport:touch?{width:915,height:412}:{width:1440,height:810},deviceScaleFactor:touch?2:1,serviceWorkers:'block',
    ...(touch?{isMobile:true,hasTouch:true,userAgent:'Mozilla/5.0 (Linux; Android 13; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Mobile Safari/537.36'}:{})});
  report.device=touch?'mobile-simulated':'pc';
  await context.addInitScript(()=>{const originalRAF=requestAnimationFrame.bind(window);window.requestAnimationFrame=(cb)=>originalRAF(function loop(t){if(window.__holdFrames001){originalRAF(loop);return;}cb(t);});localStorage.setItem('ark-scheme-chosen','1');localStorage.setItem('ark_music_v2',JSON.stringify({enabled:false}));});
  await context.route('**/*',r=>{const u=new URL(r.request().url());if(u.origin===url&&u.pathname==='/assets/'+meta.runtime)return r.fulfill({contentType:'application/javascript; charset=utf-8',body:injected});return u.origin===url||['blob:','data:'].includes(u.protocol)?r.continue():r.abort();});
  const page=await context.newPage();page.on('pageerror',e=>report.errors.push(String(e)));page.on('console',m=>{if(m.type()==='error'&&/shader error|THREE.WebGLProgram/i.test(m.text()))report.errors.push(m.text());});
  const inside=code=>page.evaluate(s=>window.__swordInspect001(s),code);
  await page.goto(url+'/?expTest=1'+(touch?'&mobile=1':''),{waitUntil:'domcontentloaded',timeout:120000});
  await page.waitForFunction(()=>window.__V23?.ready&&!window.__LOAD_UI?.blocking&&window.__SCHEME21&&window.__swordInspect001,null,{timeout:150000});
  report.screen=await page.evaluate(()=>({width:innerWidth,height:innerHeight,dpr:devicePixelRatio,touchPoints:navigator.maxTouchPoints}));
  report.renderer=await page.evaluate(()=>[...document.querySelectorAll('canvas')].map(c=>{const gl=c.getContext('webgl2')||c.getContext('webgl');if(!gl)return null;const ext=gl.getExtension('WEBGL_debug_renderer_info');return ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER);}).filter(Boolean));
  const opponent=remote?'talulah':'silence2';
  await inside(`(()=>{const old=startLocal23;startLocal23=function(opts={}){return old.call(this,{...opts,draftRoster149s:['talulah','kaltsit','wisdel','logos','ines','mon3tr','jian','${opponent}','gladiia','exusiai'].map((hero,i)=>({id:i?'qa'+i:'local23',name:'QA '+i,team:i<5?'A':'E',hero,bot:!!i,summons:['flash','ignite']}))});};return true;})()`);
  await page.evaluate(()=>__SCHEME21.set('ark'));
  for(const choice of [page.locator('.heroCard').filter({hasText:'塔露拉'}).first(),page.locator('#draftQuick149s')]){
    if(touch)await choice.tap();else await choice.click();
  }
  await page.waitForFunction(()=>{const d=document.getElementById('matchDeployment');return window.__V23?.test?.match?.()&&(!d||d.hidden)&&getComputedStyle(document.getElementById('select')).display==='none'&&!window.__LOAD_UI?.blocking&&!window.__PERFORMANCE204_WARMUP?.status?.().active;},null,{timeout:150000});
  await page.evaluate(()=>__TAL_NATIVE_PREPARE202());
  report.view=remote?'opponent':'self';
  report.rig=await inside(`(()=>{const m=local23,me=m.players.find(u=>u.id===LAN.id),p=${remote}?m.players.find(u=>u.team!==me.team&&u.hero==="talulah"):me,foe=p===me?m.players.find(u=>u.team!==p.team):me;window.__fighter001=p.id;window.__foe001=foe.id;
    m.ai=()=>{};m.t=Math.max(35,m.t);m.wave=1e8;for(const unit of m.players){unit.bot=false;unit.input={x:0,z:0};unit.target=null;}
    window.__arm001=(dx,dz)=>{p.x=0;p.z=0;foe.x=p.x+dx;foe.z=p.z+dz;p.cd=0;p.atkCd=0;p.attack188=null;p.attackMoveUntil153=0;p.moveTo=null;p.target=null;foe.hp=foe.maxHp=100000;foe.shield=0;p.mp=p.maxMp=10000;p.skillLv=[5,5,3];p.skillCd=[0,0,0];p.alive=foe.alive=true;
      syncLocal23();window.__stageAt=m.t;window.__armClock=NATIVE10.clock;window.__blade228=null;window.__rows001=[];window.__impactRows=[];window.__holdAtNext=false;window.__snapTaken=false;window.__startEvent=m.eventSeq;return {range:p.range,actual:Math.hypot(p.x-foe.x,p.z-foe.z),now:m.t};};
    window.__issue001=()=>m.intent(p.id,{type:'attack',target:foe.id,p:{x:foe.x,z:foe.z}});
    window.__record228=()=>{
      const h=window.__blade228;
      if(!h||h.e.owner!==p.id||h.dead||h.key!==window.__watchKey||!h.blade001||h.blade001.at<window.__armClock||window.__rows001.length>350)return;
      const view=p===me?battle:LAN.views.get(p.id),w=view.skeleton.findBone('F_Weapon'),current=view.state.getCurrent(0),latch=h.blade001;
      const project=v=>{v.project(camera);return [(1+v.x)*cssW*.5,(1-v.y)*cssH*.5]};
      const point=t=>[(.5+(w.worldX+w.a*w.data.length*t)/fxCanvas.width)*cssW,(.5-(w.worldY+w.c*w.data.length*t)/fxCanvas.height)*cssH];
      const fxPx=project(h.g.root.position.clone()),bladePx=point(.5),s=h.g.systems.find(s=>s.r.name==='ab');
      let arc=null,arcBounds=null,lip=null,tipError=null;
      if(s?.mesh.count){
        const matrix=new THREE.Matrix4();s.mesh.getMatrixAt(0,matrix);matrix.premultiply(s.mesh.matrixWorld);
        arc=project(new THREE.Vector3().setFromMatrixPosition(matrix));
        const pts=s.mesh.geometry.attributes.position;
        if (h.key==='oxi_attack_start_01') {
          lip=project(new THREE.Vector3().fromBufferAttribute(pts,58).applyMatrix4(matrix));
          const tip=point(1);
          tipError=Math.hypot(tip[0]-lip[0],tip[1]-lip[1]);
        }
        let x0=1e4,y0=1e4,x1=-1e4,y1=-1e4;
        for(let i=0;i<pts.count;i++){
           const [x,y]=project(new THREE.Vector3().fromBufferAttribute(pts,i).applyMatrix4(matrix));
           x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y);
        }
        arcBounds=[x0,y0,x1,y1];
      }
      const row={age:NATIVE10.clock-latch.at,t:m.t,clip:current?.animation?.name,track:current?.trackTime,
        face:latch.face,mirror:view.skeleton.mirror159F,scale:h.g.root.scale.x,acquired:latch.acquired,
        grip:point(0),bladePx,tip:point(1),fxPx,arc,arcBounds,lip,tipError,foot:worldToScreen(charX,0,charZ),
        distPx:Math.hypot(fxPx[0]-bladePx[0],fxPx[1]-bladePx[1]),particles:h.g.systems.reduce((n,v)=>n+v.mesh.count,0)};
      window.__rows001.push(row);
      if(window.__holdAtNext&&!window.__snapTaken&&row.particles&&row.age>=.06){window.__holdFrames001=true;window.__snapTaken=true;}
    };
    const oldEmit=m.emit.bind(m);m.emit=function(e){const v=oldEmit(e);if(e.type==='attack'&&e.from===p.id&&e.to===foe.id){p.cd=10;}return v;};
    window.__impactTrace=(h,e,pt)=>{if(!window.__impactRows||!['basicImpact','qImpact'].includes(e.type)||window.__impactRows.length>=40)return;
      const projection=worldToScreen(pt.x,2.6,pt.z),foot=worldToScreen(foe.x,0,foe.z),vis=LAN.views.get(foe.id);
      if(Math.hypot(pt.x-foe.x,pt.z-foe.z)>.05)return;window.__impactRows.push({type:e.type,origin:[pt.x,pt.z],victim:[foe.x,foe.z],impactScreen:projection,victimFoot:foot,worldError:Math.hypot(pt.x-foe.x,pt.z-foe.z),meshParticles:h.g.systems.reduce((n,v)=>n+v.mesh.count,0)});
    };
    const anim=n=>{const a=battle.data.findAnimation(n);return {duration:a.duration,event:a.timelines.flatMap(t=>t.events||[]).map(e=>[e.data.name,e.time])};};
    return{hero:p.hero,swordLength:battle.skeleton.findBone('F_Weapon').data.length,scale:battle.scale,attack:anim('Attack'),q:anim('Skill_1'),w:anim('Skill_2_Attack')};})()`);
  for(const [label,dx,dz,stage] of (primed?[['q1',2,-2,1],['q2',-2,2,2]]:[['right',0,3,0],['left',0,-3,0],['depth',3,0,0],['diagonal-close',-.8,.8,0],['q1',2,-2,1],['q2',-2,2,2]])){
    await inside("window.__watchKey="+JSON.stringify(stage?'oxi_skill_01_start_01':'oxi_attack_start_01'));const initial=await inside(`(()=>{const r=__arm001(${dx},${dz});local23.players.find(p=>p.id===__fighter001).cd=50;return r})()`);
    const lateQ=!primed&&stage===1;
    if(lateQ){
      const windup=await inside(`(()=>{const m=local23,p=m.players.find(v=>v.id===__fighter001);p.cd=0;
        if(!__issue001())return false;for(let i=0;i<6&&p.attack188?.phase!=='windup';i++)m.tick(.025);
        syncLocal23();return p.attack188?.phase==='windup'&&m.t<p.attack188.launchAt;})()`);
      assert(windup,'Deliver an actual windup snapshot before Q');
    }
    if(stage===1)assert(await inside(`local23.skill(local23.players.find(p=>p.id===__fighter001),0,local23.players.find(p=>p.id===__fighter001))`),'cast Q');
    const chargesBefore=await inside("local23.players.find(p=>p.id===__fighter001).talulah202?.q?.charges??0");
    await inside("window.__holdAtNext=true");const accepted=lateQ||await inside(`(()=>{local23.players.find(p=>p.id===__fighter001).cd=0;return __issue001()})()`);
    let frozen=false;try{await page.waitForFunction(()=>window.__snapTaken,null,{polling:35,timeout:5000});frozen=true;}catch{}
    const shot=path.join(dir,label+'.png');await page.screenshot({path:shot,timeout:10000});await page.evaluate(()=>{window.__holdFrames001=false;window.__holdAtNext=false;});
    await page.waitForFunction(()=>{const m=window.__V23.test.match();return m.t>window.__stageAt+.95;},null,{polling:60,timeout:30000});

    const result=await inside(`({samples:__rows001,impact:__impactRows,events:local23.events.filter(e=>e.id>__startEvent&&e.from===__fighter001).map(e=>[e.type,e.phase||'',e.to,e.attack188Id,e.n,e.x,e.z,e.impactX,e.impactZ]),chargesAfter:local23.players.find(p=>p.id===__fighter001).talulah202?.q?.charges??0,problem:__swordState001().fxError})`);
    const a={label,initial,accepted,chargesBefore,frozen,screenshot:hash(fs.readFileSync(shot)),...result};report.attacks.push(a);
    {
      const id = a.events.find(event => event[0] === 'attack')?.[3];
      const sounds = await inside('__swordState001().sounds.filter(s=>s.from===__fighter001)');
      a.soundSourceStarts = sounds.filter(sound => sound.attack188Id === id).map(sound => sound.key);
    }
    const active=a.samples.filter(s=>s.acquired&&s.particles>0&&s.age<.14),later=a.samples.filter(s=>s.acquired&&s.particles>0&&s.age>=.14);
    for(const [key,group] of [['contactPixelError',active],['postContactPixelSeparation',later]]){const sorted=group.map(s=>s.distPx).sort((a,b)=>a-b);a[key]={frames:sorted.length,median:sorted[Math.floor(sorted.length/2)]??null,max:sorted.at(-1)??null};}
    await inside(`(()=>{const p=local23.players.find(v=>v.id===__fighter001);p.target=null;p.moveTo=null;const foe=local23.players.find(v=>v.id===__foe001);foe.x+=60;return true})()`);await page.waitForFunction(()=>!window.__swordState001().raw?.effects?.some(e=>['oxi_attack_start_01','oxi_skill_01_start_01'].includes(e.key)),null,{polling:60,timeout:45000});
  }
  report.passed=report.attacks.every((a,i)=>a.accepted&&a.frozen&&a.contactPixelError.median!=null&&a.contactPixelError.median<3&&a.events.some(e=>e[0]==='hit'&&e[4]>0)&&a.impact.some(e=>e.worldError<.01)&&!a.problem&&(!a.label.startsWith('q')||a.chargesAfter===a.chargesBefore-1&&a.chargesBefore===(a.label==='q1'?2:1)))&&!report.errors.length;
  for(const a of report.attacks.filter(a=>!a.label.startsWith('q'))){
    const samples=a.samples.filter(s=>s.age<.14&&s.tipError!=null);
    a.actualContact={frames:samples.length,error:Math.max(...samples.map(s=>s.tipError)),mirrored:samples[0]?.mirror,
       facingCorrect:samples.every(s=>s.mirror===(s.scale<0))};
    report.passed &&= samples.length>0 && a.actualContact.error<2 && a.actualContact.facingCorrect;
  }
  {
    const first = report.attacks.find(a => a.label === 'q1');
    const windup = first.events.findIndex(e => e[0] === 'attackWindup188');
    const cast = first.events.findIndex(e => e[1] === 'qStart');
    report.correctInputOrder = windup >= 0 && cast >= 0 && (primed ? cast < windup : windup < cast);
    report.passed &&= report.correctInputOrder && report.attacks.every(a => {
      const visible = a.samples.filter(s => s.age >= 0 && s.age < .14 && s.particles > 0);
      return visible.length > 0 && visible.every(s => s.acquired && s.distPx <= 5 &&
        s.clip === (a.label.startsWith('q') ? 'Skill_1' : 'Attack'));
    });
    if(!report.passed)process.exitCode=1;
  }
})().catch(e=>{report.error=String(e.stack||e);process.exitCode=1;}).finally(async()=>{await browser?.close();if(server&&server.exitCode===null)server.kill();fs.writeFileSync(path.join(dir,'report.json'),JSON.stringify(report,null,2)+'\n',{flag:'wx'});console.log(report.passed,report.error||'',report.attacks.map(a=>[a.label,a.samples.length,a.accepted]),report.skills);});
