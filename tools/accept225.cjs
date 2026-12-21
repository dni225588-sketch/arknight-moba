'use strict';
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs');
const S=require('./release225.cjs'),W=require('./workflow.cjs');
const state=S.read(S.stateFile),c=state.candidate,receipt=S.read(c.acceptance),{fp}=W.context(S.root,c);
assert.equal(state.task.id,S.id);assert.equal(c.version,'2.1.0');assert.equal(receipt.status,'draft');assert.equal(state.task.stage,'acceptance');
const runtimeSHA256=fp.runtimeSHA256,files=new Map(),reviews=new Set(),root=S.reports+'/';
function evidence(file,kind='report',expected){
 if(!files.has(file)){
   const sha256=S.hash(file);
   if(kind==='report'){
    const r=S.read(file);assert.equal(r.passed,true,file);assert.equal(r.runtimeSHA256,runtimeSHA256,file);
    if(r.fingerprint)assert.deepEqual(r.fingerprint,fp,file);
    if(r.actualRuntime)assert.equal(r.actualRuntime,runtimeSHA256,file);
   }
   files.set(file,{path:file,sha256,runtimeSHA256,kind});
 }
 const e=files.get(file);if(expected)assert.equal(e.sha256,expected,file);return e;
}
const rep=(p)=>evidence(root+p),photo=(p,h)=>evidence(root+p,'image',h);
const logic=rep('logic.json'),assembly=rep('assembly.json'),x=S.read(logic.path);
assert(x.integrity.exactRuntimeReplay&&x.integrity.exactRuntimeStrip&&x.integrity.fullInventoryVerified);
assert.equal(x.integrity.identicalAudioFiles,459);
assert.deepEqual(x.profiles.find(p=>p.id==='prts-duel149h').options,['laterano216','legacy183']);
for(const a of Object.values(x.engines.runs)){
 assert(a.five.passed&&a.duel.passed);assert.equal(a.five.paths.lanes.length,6);assert.equal(a.five.paths.wallsTested,94);
 assert.equal(a.duel.vision.length,2);assert.equal(a.duel.paths.length,4);
}
assert(x.geometry.length===2&&x.geometry.every(g=>g.passed&&g.testedViews===19));
const themes=['prts','industrial','champion','sanctum'];
const runMobile=process.argv[2]||'run5';assert(/^run\d+$/.test(runMobile));
function ui(suite,d,theme='prts'){
 const name=d+'-'+theme;
 const run=suite==='buttons-match'?runMobile:suite==='hall'&&d==='pc'&&['prts','industrial','champion'].includes(theme)?'run3':'run1';
 const prefix='ui/'+run+'/'+suite+'/'+name+'/';
 const ref=rep(prefix+'browser.json'),data=S.read(ref.path);
 assert.equal(data.actualRuntime,runtimeSHA256);assert.deepEqual(data.errors,[]);
 assert.equal(data.actualHTML,S.read(c.source).roots['moba_single.html'].sha256);
 function shot(file){const s=data.shots.find(a=>a.file===file);assert(s?.sha256,prefix+file);return photo(prefix+file,s.sha256);}
 function audio(){const a=data.recordings[0];assert(a.rms>0&&a.peak>0&&a.duration>0);return evidence(root+prefix+a.file,'audio',a.sha256);}
 return {data,ref,shot,audio};
}
const device={};
for(const d of ['pc','mobile']){
 const button=ui('buttons',d),icons=ui('icons',d),music=ui('sound',d),match=ui('buttons-match',d);
 assert.equal(match.data.menu.studio.teamSize,1);assert.equal(match.data.menu.scene,'laterano216');
 assert.equal(match.data.exit.buttons.active,0);assert(match.data.exit.hall.playing&&!match.data.exit.game.playing);
 for(const t of themes)assert(button.data.settings[t].every(el=>el.inside&&el.hit));
 assert.equal(match.data.recordings[0].mode,"post-gain-AudioWorklet-PCM");
 const sounds=[button,icons,music,match].flatMap(v=>[v.ref,v.audio()]);
 const life={};
 for(const [style,tag] of Object.entries(d==='pc'?{laterano216:'pc',crown216:'cc'}:{laterano216:'mobile',crown216:'mc'})){
  const dir='entry-'+tag+'-b/',ref=rep(dir+'report.json'),data=S.read(ref.path);
  assert.equal(data.servedSHA256,runtimeSHA256);assert(!data.match.testMode&&data.match.quickPractice);
  assert.equal(data.match.style,style);assert.equal(data.device,d);assert.equal(data.match.warmup.timedOut,0);
  for(const r of [data.returned.hidden,data.returned.menu])assert(!r.active&&!r.cleanupPending&&!r.ownedGpuTextures&&!r.leases);
  life[style]={ref,data,pic:photo(dir+'match.png',data.screenshotSHA256)};
 }
 const fxdir='shot-'+d+'-c/',fx=rep(fxdir+'report.json'),fd=S.read(fx.path);
 assert.equal(fd.served,fd.diagnosticSHA256);
 assert(fd.frames.every(a=>a.finite));
 const shot=k=>{const f=fd.frames.find(a=>a.file==='frame-'+k);return {...photo(fxdir+f.file+'.png',f.sha256),payloadSHA256:fd.diagnosticSHA256}};
 const fly=fd.frames.filter(a=>a.shots.length);assert(fly.length>=3);
 assert(fly.every((a,i)=>a.shots[0].h==='exusiai'&&(i===0||a.shots[0].z>fly[i-1].shots[0].z)));
 const hit=fd.attack.find(a=>a.type==='hit'&&a.from===fd.ids[0]&&a.to===fd.ids[1]);
 assert(hit&&hit.z===6&&hit.x===0);assert(fd.frames[6].hp<fd.frames[5].hp);
 assert(fd.frames[6].groups.some(g=>g[1]==='hit'));assert.equal(fd.clear.shotsData.length,0);assert.equal(fd.clear.groups.length,0);
 device[d]={life,fx,shot,button,icons,music,match,sounds};
}
const perf={};
for(const [style,k]of Object.entries({laterano216:'l1',crown216:'c1'})){
 const dir='reports/perf217/bench/rel225-'+k+'/',ref=evidence(dir+'report.json'),data=S.read(ref.path);
 assert.equal(data.receiptSHA256,c.sourceSHA256);assert.equal(data.entry.style,style);assert.equal(data.entry.roster.length,10);
 assert(data.entry.gl.includes('NVIDIA')&&data.entry.local&&!data.entry.online&&data.stages.walking.pathDistance>3&&data.combat.hits>0&&data.combat.teams===2);
 assert.equal(data.harnessSHA256,S.hash('tools/bench-map217.cjs'));
 for(const [k,v]of Object.entries(data.stages))assert.equal(v.rawSHA256,S.hash(dir+k+'.json'));
 perf[style]={ref,data,image:evidence(dir+'match.png','image',data.screenshotSHA256)};
}
for(const r of receipt.cases){
 if(r.phase==='deliver')continue;
 r.environment={device:r.device};const d=r.device==='mobile-simulated'?'mobile':'pc',D=device[d];
 const note=(s)=>{assert(['audio','visual'].includes(r.review));r.review={method:r.review,by:'Codex',note:s};reviews.add(r.id)};
 let list=[];
 switch(r.category){
 case 'ui-layout':{
  const set=r.theme==='prts'?['prts','sanctum']:[r.theme];
  for(const t of set){
   const h=ui('hall',d,t),i=ui('icons',d,t);
   list.push(h.ref,i.ref,D.button.ref);
   if(r.surface==='normal-entry')list.push(h.shot('01-hall.png'),i.shot('01-pool.png'),i.shot('03-deployment.png'));
   if(r.surface==='scale-and-overlap')list.push(D.button.shot(t+'.png'),i.shot('07-draft-custom.png'),i.shot('01-pool.png'));
  }
  if(r.theme==='prts')list.push(D.music.ref,D.match.ref,D.match.shot('09-summoners.png'),D.match.shot('04-shop.png'),D.match.shot('12-return.png'));
  if(r.review)note('核对首屏、技能池与部署卡，按钮音量可见，禁选可切换技能，PRTS 项含圣城主题补充检查。'+(d==='mobile'?'横屏名称条覆盖部分底色，七图可辨认，触控命中。':'未发现阻断选择的遮挡。'));
  break;
 }
 case 'map':{
  list=[logic,D.match.ref,D.music.ref,...Object.values(D.life).map(l=>l.ref)];
  if(r.review){list.push(D.match.shot('01-spawn.png'),D.match.shot('duel-picker.png'),...Object.values(D.life).map(l=>l.pic),D.shot(4));
    note('抽查天律长廊及两套 5V5 主基地和中路。干员可辨识，塔、墙、拱顶与地面交接未见明显断裂。草丛视野与通路另由双核心验证。');}
  break;
 }
 case 'vfx-audio':{
  if(r.surface==='audio'){list=D.sounds;note('试听两端主界面配乐、菜单及确认短音和战斗按键的实际旁路回录。主旋律和短音可辨，战斗按住与释放未重复触发。');}
  else if(r.surface==='cleanup')list=[D.button.ref,D.match.ref,D.fx,D.shot(11)];
  else{
   const [idx,description]={cast:[2,'攻击起手生成发射粒子'],travel:[3,'投射物在两者之间沿目标方向推进'],impact:[5,'命中阶段扣血且投射物消失'], 'range-alignment':[4,'目标处于攻击方向，命中点与目标坐标一致']}[r.surface];
   list=[D.fx,D.shot(idx),D.match.ref,D.match.shot('10-held.png')];note('新约能天使普通攻击的定点分帧抽查，'+description+'。训练操作另外检查，未声称全干员逐技能验收。');
  }break;
 }
 case 'pc-performance':{
  const p=perf[r.target],l=D.life[r.target];assert.equal(l.data.match.gpu,p.data.entry.gl);
  r.environment={device:r.device,renderer:'hardware',gpu:p.data.entry.gl,browser:p.data.browser,backend:'D3D11'};
  list=[p.ref,l.ref,l.pic,p.image];break;
 }
 case 'platform':{
  const src=rep('native/'+r.target+'/native-source.json');assert.equal(S.read(src.path).sourceSHA256,c.sourceSHA256);
  list=[assembly,src];break;
 }
 default:throw Error(r.category);
 }
 r.evidence=[...new Map(list.map(a=>[a.path,a])).values()];r.status='passed';
}
receipt.limitations=['本轮电脑压力测试为 1080p 固定十人阵容各一轮。云冠、拉特兰最慢帧为 83.3、201.4 毫秒。正常快速演习另测，不能据此推算全局帧率。','移动为横屏模拟，未验证安卓真机性能、实际安装、公网开房或整局。','四套主题核对编成、音量、部署、技能图标与禁选。训练操作集中于新版 PRTS，分帧只抽查新约能天使，未验全部干员及所有视角。','首轮并发出现界面等待超时，分主题重测。1V1 按跨页后的真实点击解锁声音，移动端短音另做完整波形回录。'];
receipt.status='approved';receipt.approvedAt=new Date().toISOString();
for(const r of state.task.requirements)if(r.phase!=='deliver')r.status='verified';
state.task.stage='package_ready';state.task.remaining=['构建并核对电脑、安卓与游戏源码，交付至本地目录。'];
state.nextAction=state.task.nextAction='通过相应门禁后核验双端实际包并交付。';state.updatedAt=new Date().toISOString();
console.log('Reviewed',reviews.size,'evidence',files.size);
if(process.argv.includes('--approve')){
 assert.deepEqual(S.read(S.stateFile).candidate,c);assert.equal(S.read(S.stateFile).task.stage,'acceptance');
 S.save(c.acceptance,receipt);
 S.update(s=>{assert.equal(s.task.id,S.id);s.task=state.task;s.nextAction=state.nextAction});
 const check=W.gate({root:S.root,phase:'package'});S.save(root+'package-gate.json',check);console.log(check.version,check.phase,check.passed);
}
