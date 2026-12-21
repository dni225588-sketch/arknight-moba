'use strict';
const fs=require('node:fs'),path=require('node:path'),cp=require('node:child_process'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const {chromium}=require('./browser-dependencies.cjs');
const root=path.resolve(__dirname,'..'),[receipt,output,port,testMode]=process.argv.slice(2);
const meta=JSON.parse(fs.readFileSync(path.resolve(root,receipt))),dir=path.resolve(root,output),game=path.resolve(root,meta.game),url='http://127.0.0.1:'+port;
assert(dir.startsWith(path.join(root,'reports','mapart001')+path.sep)&&!fs.existsSync(dir)&&/^198[0-9]{2}$/.test(port));fs.mkdirSync(dir,{recursive:true});
const hash=v=>crypto.createHash('sha256').update(v).digest('hex'),original=fs.readFileSync(path.join(game,'assets',meta.runtime),'utf8');
assert.equal(hash(original),meta.runtimeSHA256);
const fallbackLayer=!original.includes('function rememberTalulahBlade001(');
const tested=fallbackLayer?require('../art-source/mapart001/sword.cjs').transform(original):original;
function instrument(src,a,b){assert.equal(src.split(a).length,2);return src.replace(a,()=>b+a);}
let injected=instrument(tested,'window.__EXPANSION.ready=true;','window.__swordInspect001=s=>eval(s);\n');
injected=instrument(injected,'function frame(){const scope=local23||((LAN.token',"window.__swordState001=()=>({created:fxCreated.slice(),raw:nativeRaw?.status(),fxError,sounds:soundPlayed.slice(),counters:{...fxCounters}});\n");
injected=instrument(injected,'group.quaternion.copy(camera.quaternion);group.scale.set(4.6*latch.face,4.6,4.6);return true;',
  'window.__swordTrace001?.(h,e,latch,group,view,owner);');
const report={passed:false,runtimeSHA256:meta.runtimeSHA256,testedRuntimeSHA256:hash(tested),injectedRuntimeSHA256:hash(injected),privatePatch:fallbackLayer,
  kind:'Normal desktop client, controlled hero and target positions; actual intents, native FX, pose and cleanup. Not a live team or audio listening test.',attacks:[],skills:[],errors:[]};
let browser,server;
(async()=>{
  server=cp.spawn(process.execPath,[path.join(game,'lan-server.cjs'),'--managed-host','--port',port],{cwd:game,windowsHide:true,stdio:'ignore',env:{...process.env,ARK_BIND_HOST:'127.0.0.1',ARK_OPEN_BROWSER:'0',ARK_LAN_LOG:path.join(dir,'server.log'),ARK_BALANCE_SETTINGS_DIR:path.join(dir,'balance'),ARK_UI_SETTINGS_DIR:path.join(dir,'ui'),ARK_MAP_STUDIO_DIR:path.join(dir,'maps'),ARK_REPLAY_DIR:path.join(dir,'replays')}});
  for(let i=0;;i++){try{if((await fetch(url+'/api/status')).ok)break;}catch{}assert(i<110&&server.exitCode===null);await new Promise(r=>setTimeout(r,100));}
  browser=await chromium.launch({channel:'msedge',headless:true,args:['--mute-audio','--no-first-run','--disable-sync','--disable-component-update']});
  const context=await browser.newContext({viewport:{width:1440,height:810},deviceScaleFactor:1,serviceWorkers:'block'});
  await context.addInitScript(()=>{localStorage.setItem('ark-scheme-chosen','1');localStorage.setItem('ark_music_v2',JSON.stringify({enabled:false}));});
  await context.route('**/*',r=>{const u=new URL(r.request().url());if(u.origin===url&&u.pathname==='/assets/'+meta.runtime)return r.fulfill({contentType:'application/javascript; charset=utf-8',body:injected});return u.origin===url||['blob:','data:'].includes(u.protocol)?r.continue():r.abort();});
  const page=await context.newPage();page.on('pageerror',e=>report.errors.push(String(e)));page.on('console',m=>{if(m.type()==='error'&&/shader error|THREE.WebGLProgram/i.test(m.text()))report.errors.push(m.text());});
  const inside=code=>page.evaluate(s=>window.__swordInspect001(s),code);
  await page.goto(url+'/?expTest=1',{waitUntil:'domcontentloaded',timeout:120000});
  await page.waitForFunction(()=>window.__V23?.ready&&!window.__LOAD_UI?.blocking&&window.__SCHEME21&&window.__swordInspect001,null,{timeout:150000});
  const opponent=testMode==='controls'?'talulah':'silence2';
  await inside(`(()=>{const old=startLocal23;startLocal23=function(opts={}){return old.call(this,{...opts,draftRoster149s:['talulah','kaltsit','wisdel','logos','ines','mon3tr','jian','${opponent}','gladiia','exusiai'].map((hero,i)=>({id:i?'qa'+i:'local23',name:'QA '+i,team:i<5?'A':'E',hero,bot:!!i,summons:['flash','ignite']}))});};return true;})()`);
  await page.evaluate(()=>__SCHEME21.set('ark'));await page.locator('.heroCard').filter({hasText:'塔露拉'}).first().click();await page.locator('#draftQuick149s').click();
  await page.waitForFunction(()=>{const d=document.getElementById('matchDeployment');return window.__V23?.test?.match?.()&&(!d||d.hidden)&&getComputedStyle(document.getElementById('select')).display==='none'&&!window.__LOAD_UI?.blocking&&!window.__PERFORMANCE204_WARMUP?.status?.().active;},null,{timeout:150000});
  await page.evaluate(()=>__TAL_NATIVE_PREPARE202());
  report.rig=await inside(`(()=>{const m=local23,p=m.players.find(u=>u.id===LAN.id),foe=m.players.find(u=>u.team!==p.team);window.__fighter001=p.id;window.__foe001=foe.id;
    m.ai=()=>{};m.t=Math.max(35,m.t);m.wave=1e8;for(const unit of m.players){unit.bot=false;unit.input={x:0,z:0};unit.target=null;}
    window.__arm001=(dx,dz)=>{p.x=-25;p.z=-25;foe.x=p.x+dx;foe.z=p.z+dz;p.cd=0;p.atkCd=0;p.attack188=null;p.attackMoveUntil153=0;p.moveTo=null;p.target=null;foe.hp=foe.maxHp=100000;foe.shield=0;p.mp=p.maxMp=10000;p.skillLv=[5,5,3];p.skillCd=[0,0,0];p.alive=foe.alive=true;
      syncLocal23();window.__rows001=[];window.__startEvent=m.eventSeq;return {range:p.range,actual:Math.hypot(p.x-foe.x,p.z-foe.z),now:m.t};};
    window.__issue001=()=>m.intent(p.id,{type:'attack',target:foe.id,p:{x:foe.x,z:foe.z}});
    window.__swordTrace001=(h,e,latch,group,view,owner)=>{if(!window.__rows001||window.__rows001.length>400)return;
      const current=view.state.getCurrent(0),w=view.skeleton.findBone('F_Weapon'),sk=view.skeleton;
      const visual=group.position.clone().project(camera);
      const blade=[(w.worldX+w.a*w.data.length*.50)/(fxCanvas.width*.5),(w.worldY+w.c*w.data.length*.50)/(fxCanvas.height*.5)];
      const expected=[(visual.x-blade[0])*cssW/2,(visual.y-blade[1])*cssH/2];
      window.__rows001.push({t:m.t,age:NATIVE10.clock-latch.at,type:e.type,clip:current?.animation?.name,track:current?.trackTime,face:latch.face,acquired:latch.acquired,
        distPx:Math.hypot(...expected),rows:h.g.systems.length,particles:h.g.systems.reduce((n,v)=>n+v.mesh.count,0),source:h.key,owner:[owner.x,owner.z]});};
    const anim=n=>{const a=battle.data.findAnimation(n);return {duration:a.duration,event:a.timelines.flatMap(t=>t.events||[]).map(e=>[e.data.name,e.time])};};
    return{hero:p.hero,swordLength:battle.skeleton.findBone('F_Weapon').data.length,scale:battle.scale,attack:anim('Attack'),q:anim('Skill_1'),w:anim('Skill_2_Attack')};})()`);
  if(testMode==='controls'){
    report.controls=[];
    for(const id of ['qa2','qa6','qa7']){
      const setup=await inside(`(()=>{const m=local23,p=m.players.find(u=>u.id==='${id}'),victim=m.players.find(u=>u.id===(p.team==='A'?'qa8':'qa1')),own=m.players.find(u=>u.id===LAN.id);
        for(const u of m.players){u.target=null;u.moveTo=null;u.input={x:0,z:0};u.attack188=null;u.alive=true;u.stun=0;}
        own.x=-25;own.z=-25;p.x=-24;p.z=-24;victim.x=-24;victim.z=-21;p.cd=0;p.atkCd=0;victim.hp=9000;victim.maxHp=9000;victim.shield=0;
        syncLocal23();window.__rows001=[];window.__controlEventsStart=m.eventSeq;window.__controlVictim=victim.id;return{id:p.id,hero:p.hero,victim:victim.id};})()`);
      await page.waitForTimeout(250);
      const accepted=await inside(`local23.intent('${id}',{type:'attack',target:__controlVictim,p:{x:-24,z:-21}})`);
      const samples=[];
      for(let i=0;i<20;i++){
        samples.push(await inside(`(()=>{const view=LAN.views.get('${id}');return{anim:view?.state?.getCurrent(0)?.animation?.name,tracked:!!view?.skeleton&&talulahBladeScreen001.seen.has(view.skeleton),skeleton:!!view?.skeleton};})()`));
        await page.waitForTimeout(45);
      }
      const events=await inside(`local23.events.filter(e=>e.id>__controlEventsStart&&e.from==='${id}').map(e=>[e.type,e.phase||'',e.to,e.n])`);
      const effects=await inside(`__swordState001().created.filter(e=>e.owner==='${id}').map(e=>e.type)`);
      const trace=await inside(`__rows001.filter(s=>s.acquired&&s.particles>0&&s.age<.14).map(s=>s.distPx)`);
      report.controls.push({...setup,accepted,samples,events,effects,trace});
      assert(accepted&&events.some(e=>e[0]==='hit'&&e[3]>0),'no actual hit '+id);
      assert(samples.some(s=>s.skeleton&&s.anim&&!/idle|move|die/i.test(s.anim)),'no attack animation '+id);
      if(setup.hero==='talulah'){
        assert(samples.some(s=>s.tracked)&&effects.includes('basicBlade')&&trace.length,'remote actor blade missing');
      }else{
        assert(samples.every(s=>!s.tracked)&&!effects.includes('basicBlade'),'unrelated actor touched Talulah blade path '+id);
      }
    }
    assert.equal(report.errors.length,0);report.passed=true;return;
  }
  for(const [label,dx,dz,empowered] of [['forward',0,3,false],['reverse',0,-3,false],['depth',3,0,false],['diagonal-q',2,-2,true]]){
    const initial=await inside(`__arm001(${dx},${dz})`);await page.waitForTimeout(180);
    if(empowered)report.skills.push({q:await inside(`local23.skill(local23.players.find(p=>p.id===LAN.id),0,local23.players.find(p=>p.id===LAN.id))`)});
    const accepted=await inside('__issue001()');
    try{await page.waitForFunction(()=>window.__rows001?.some(r=>r.particles>0),null,{timeout:4000});}catch{}
    const shot=path.join(dir,label+'.png');await page.screenshot({path:shot});
    await page.waitForTimeout(450);
    const result=await inside(`({samples:__rows001,events:local23.events.filter(e=>e.id>__startEvent&&e.from===LAN.id).map(e=>[e.type,e.phase||'',e.to,e.attack188Id,e.n]),effects:__swordState001().created.slice(-14),notes:__swordState001().raw?.notes,problem:__swordState001().fxError})`);
    report.attacks.push({label,initial,accepted,screenshot:hash(fs.readFileSync(shot)),...result});
    await inside(`(()=>{const p=local23.players.find(v=>v.id===LAN.id);p.target=null;p.moveTo=null;local23.players.find(v=>v.id===__foe001).x+=60;return true})()`);await page.waitForTimeout(1550);
  }
  const bladeCount=()=>inside(`__swordState001().created.filter(x=>x.type==='qBlade'||x.type==='basicBlade').length`);
  const before=await bladeCount();await inside(`local23.intent(LAN.id,{type:'attack',target:'no-unit-at-this-point',p:{x:125,z:20}})`);
  await page.waitForTimeout(700);report.noTarget={before,after:await bladeCount()};assert.equal(report.noTarget.before,report.noTarget.after);
  report.skills.push(await inside(`(()=>{const m=local23,p=m.players.find(u=>u.id===LAN.id),q=m.players.find(u=>u.id===__foe001);__arm001(2,1);return{wStart:m.skill(p,1,q)};})()`));await page.waitForTimeout(500);
  report.skills.push(await inside(`(()=>{const m=local23,p=m.players.find(u=>u.id===LAN.id),q=m.players.find(u=>u.id===__foe001);return{wSlash:m.skill(p,1,q)};})()`));await page.waitForTimeout(650);
  report.skills.push(await inside(`(()=>{const m=local23,p=m.players.find(u=>u.id===LAN.id);return{e:m.intent(p.id,{type:'talulahExtra',target:__foe001})};})()`));await page.waitForTimeout(800);
  report.skills.push(await inside(`(()=>{const m=local23,p=m.players.find(u=>u.id===LAN.id);return{r:m.skill(p,2,{x:p.x+2,z:p.z+8})};})()`));await page.waitForTimeout(7500);
  report.final=await inside(`(()=>{const s=__swordState001();return{created:s.created,remaining:s.raw?.effects?.map(e=>e.key),fxError:s.fxError,sounds:s.sounds.map(x=>x.key),notes:s.raw?.notes};})()`);
  assert.equal(report.rig.hero,'talulah');for(const a of report.attacks){assert(a.samples.some(r=>r.particles>0&&r.source===(a.label.endsWith('-q')?'oxi_skill_01_start_01':'oxi_attack_start_01')),a.label+' not rendered');assert(a.events.some(e=>e[0]==='hit'&&e[4]>0),a.label+' no hit');}
  assert.notEqual(report.attacks[0].samples[0].face,report.attacks[1].samples[0].face,'expected mirrored slashes');
  for(const a of report.attacks){const active=a.samples.filter(s=>s.acquired&&s.particles>0&&s.age<.14);assert(active.length>0,'no active rig sample '+a.label);
    const sorted=active.map(s=>s.distPx).sort((a,b)=>a-b);a.contactPixelError={frames:sorted.length,median:sorted[Math.floor(sorted.length/2)],max:sorted.at(-1)};
    assert(a.contactPixelError.median<3,'visible blade slips during launch '+a.label);}
  for(const kind of ['basicBlade','basicImpact','qBlade','qImpact','wShield','wBlade','wImpact','eTrail','rChannel','rWave'])
    assert(report.final.created.some(e=>e.type===kind),kind+' not observed');
  assert(!report.final.remaining?.some(k=>['oxi_attack_start_01','oxi_skill_01_start_01'].includes(k)),'blade survived');assert.equal(report.final.fxError,'');assert.equal(report.errors.length,0);
  report.passed=true;
})().catch(e=>{report.error=String(e.stack||e);process.exitCode=1;}).finally(async()=>{await browser?.close();if(server&&server.exitCode===null)server.kill();fs.writeFileSync(path.join(dir,'report.json'),JSON.stringify(report,null,2)+'\n',{flag:'wx'});console.log(report.passed,report.error||'',report.attacks.map(a=>[a.label,a.samples.length,a.accepted]),report.skills);});
