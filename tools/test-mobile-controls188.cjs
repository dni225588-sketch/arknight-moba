'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),source=path.join(root,'art-source/mobile188');
const patch=require('./patch-mobile-controls188.cjs');
const html=fs.readFileSync(path.join(root,'game/moba_single.html'),'utf8');
const name=require('./jian186-patch-utils.cjs').linkedRuntime(html),runtime=fs.readFileSync(path.join(root,'game/assets',name),'utf8');
const next=patch.applyRuntime(runtime),nextHtml=patch.applyHtml(html);
assert.equal(patch.applyRuntime(next),next,'Runtime patch must be idempotent');
assert.equal(patch.applyHtml(nextHtml),nextHtml,'HTML patch must be idempotent');
const sandbox={console,performance:{now:()=>1000},innerWidth:740,innerHeight:360,URLSearchParams,location:{search:''}};
vm.createContext(sandbox);
vm.runInContext(`
class FakeTarget188{constructor(id){this.id=id;this.listeners={};this.dataset={};this.classes=new Set();this.classList={add:x=>this.classes.add(x),remove:x=>this.classes.delete(x)};this.capture=new Set();}
 addEventListener(t,f){(this.listeners[t]??=[]).push(f)}
 emit(t,e){for(const f of this.listeners[t]||[])f(e)}
 setPointerCapture(id){this.capture.add(id)}hasPointerCapture(id){return this.capture.has(id)}releasePointerCapture(id){this.capture.delete(id)}
}
var window=globalThis;window.listeners={};window.addEventListener=FakeTarget188.prototype.addEventListener;window.emit=FakeTarget188.prototype.emit;
var elements=[],document={documentElement:{style:{setProperty(){}}},querySelectorAll:()=>elements.filter(e=>e.dataset.pointerOwner188!==undefined)};
var MOBILE149O={enabled:true,stick:null,attack:null,vector:{x:.75,y:0},lastTouch:0};
var resetCalls=0,commands=[],originalAttacks=0,animations=0,projectiles=0;
function mobileReset149o(){resetCalls++;MOBILE149O.stick=null;MOBILE149O.attack=null;MOBILE149O.vector={x:0,y:0}}
function mobilePlayable149o(){return true}function mobileWorldVector149o(x,y){return{x,z:y}}function cameraBasis(){return{}}
function lolMoveDir21(){return{x:99,z:99}}function mobileAttack149o(){originalAttacks++}
function mobileMe149o(){return{id:'p',range:8}}function mobileDefaultPoint149o(){return{x:10,z:5}}function mobileMouse149o(){}
function lanCmd(c){commands.push(c)}
var LAN={id:'p',lastEvent:0,snapshot:{time:0},views:new Map()};var ATTACK_RANGE=8,NATIVE10={clock:0},mode='idle';
var ATTACK_ANIMATION149X={holds:new Map()},DIONYSUS_ATTACK156={poses:new Map()},SURTR_RECOVERY171={poses:new Map()};
var anim={name:'Attack',duration:1,timelines:[{events:[{time:.25,data:{name:'OnAttack'}}]}]};
var battle={data:{findAnimation:()=>anim},state:{entry:null,setAnimation(){animations++;this.entry={animation:anim};return this.entry},getCurrent(){return this.entry}}};
function attackBlocked149x(u){return !u.alive}function attackClip149x(){return{v:battle,a:anim}}
function attackStart149x(){animations++}
function lanSync(s){for(const e of s.events||[]){if(e.id<=LAN.lastEvent)continue;if(e.type==='attack'){projectiles++;attackStart149x(s.units[0],e)}if(e.type==='skill'){battle.state.entry={animation:{name:'Skill'}};ATTACK_ANIMATION149X.holds.set(e.from,{attack188Id:'newer-skill',until:99})}LAN.lastEvent=e.id}}
function nClear10(){}
function event188(id,x=50,y=50){return{pointerId:id,pointerType:'touch',button:0,clientX:x,clientY:y,cancelable:true,preventDefault(){},stopPropagation(){}}}
`,sandbox);
vm.runInContext(fs.readFileSync(path.join(source,'capture.js'),'utf8'),sandbox);
vm.runInContext(fs.readFileSync(path.join(source,'runtime.js'),'utf8'),sandbox);
const checks=vm.runInContext(`(()=>{
 const checks=[];const ok=(v,s)=>{if(!v)throw Error(s);checks.push(s)};
 const stick=new FakeTarget188('mobileStick149o');elements.push(stick);let releases=0,moves=0;
 mobileCapture149o(stick,e=>{MOBILE149O.stick={id:e.pointerId};return true},()=>moves++,()=>{releases++;MOBILE149O.stick=null});
 stick.emit('pointerdown',event188(11));stick.emit('pointerdown',event188(22));window.emit('pointermove',event188(11,400,300));
 window.emit('pointerup',event188(22));ok(MOBILE149O.stick?.id===11&&moves===1&&releases===0,'secondary finger release preserves joystick');
 window.emit('pointermove',event188(11,700,400));ok(moves===2,'drag outside joystick continues via window fallback');
 window.emit('pointerup',event188(11));window.emit('lostpointercapture',event188(11));ok(releases===1&&stick.capture.size===0,'owned up releases exactly once');
 stick.emit('pointerdown',event188(33));window.emit('pointercancel',event188(33));ok(MOBILE149O.stick===null&&releases===2,'cancel clears only its owned control');
 stick.emit('pointerdown',event188(44));window.innerHeight=390;mobileResize188();ok(MOBILE149O.stick?.id===44&&resetCalls===0,'browser height resize preserves held joystick');
 mobileReset149o();ok(MOBILE149O.stick===null&&stick.__mobilePointerBinding188.owner()===null,'focus reset clears capture ownership');
 window.innerWidth=390;window.innerHeight=740;mobileResize188();ok(resetCalls===2,'orientation change safely clears controls');
 MOBILE149O.vector={x:.75,y:.1};MOBILE149O.attack=77;ok(lolMoveDir21().x===.75,'attack finger no longer locks movement');
 mobileAttack149o();ok(commands.length===1&&commands[0].type==='attack','mobile attack does not inject a stop command');
 const unit=(id,phase,anim='attack')=>({id:'p',hero:'chen',alive:true,anim,attack188:{id,phase}});
 const push=(time,u,events)=>{LAN.snapshot={time,units:[u],events};NATIVE10.clock=time;lanSync(LAN.snapshot)};
 push(0,unit('one','windup'),[{id:1,type:'attackWindup188',from:'p',attack188Id:'one',windup188:.2,launchAt:.2,endAt:1}]);
 ok(animations===1&&ATTACK_ANIMATION149X.holds.size===1,'windup starts one aligned attack animation');
 push(.2,unit('one','recovery'),[{id:2,type:'attack',from:'p',attack188Id:'one',attackLaunched188:true}]);
 ok(animations===1&&projectiles===1,'launch keeps original projectile but does not replay animation');
 push(.3,unit('one','recovery','move'),[]);ok(ATTACK_ANIMATION149X.holds.size===0&&projectiles===1,'post-launch movement cuts recovery without deleting projectile');
 push(1.1,unit('two','windup'),[{id:3,type:'attackWindup188',from:'p',attack188Id:'two',windup188:.2,launchAt:1.3,endAt:2.1}]);
 ATTACK_ANIMATION149X.holds.set('p',{attack188Id:'newer-skill',until:99});
 push(1.2,unit('two','cancelled','move'),[{id:4,type:'attackCancel188',from:'p',attack188Id:'two'}]);
 ok(projectiles===1&&ATTACK_ANIMATION149X.holds.get('p')?.attack188Id==='newer-skill','cancel emits no projectile and preserves an unrelated newer hold');
 const oldAnimations=animations,oldProjectiles=projectiles;
 push(3.25,unit('three','recovery','move'),[{id:5,type:'attackWindup188',from:'p',attack188Id:'three',windup188:.2,launchAt:3.2,endAt:4},{id:6,type:'attack',from:'p',attack188Id:'three',attackLaunched188:true}]);
 ok(animations===oldAnimations&&projectiles===oldProjectiles+1,'one packet launch plus move preserves projectile without restarting recovery');
 const beforeRestart=animations;
 push(5,unit('restart2','windup'),[{id:7,type:'attackWindup188',from:'p',attack188Id:'restart1',windup188:.2,launchAt:5.2,endAt:6},{id:8,type:'attackCancel188',from:'p',attack188Id:'restart1'},{id:9,type:'attackWindup188',from:'p',attack188Id:'restart2',windup188:.2,launchAt:5.2,endAt:6}]);
 ok(WALK_CLIENT188.poses.get('p')?.attackId==='restart2'&&animations===beforeRestart+1,'ordered same-packet cancel and restart starts the newest windup once');
 push(5.05,unit('restart2','windup'),[{id:10,type:'attackCancel188',from:'p',attack188Id:'restart1'}]);
 ok(WALK_CLIENT188.poses.get('p')?.attackId==='restart2'&&ATTACK_ANIMATION149X.holds.get('p')?.attack188Id==='restart2','stale cancel cannot clear a newer windup or its hold');
 const beforeDelayedAnimations=animations,beforeDelayedProjectiles=projectiles;
 push(6.2,unit('next','windup'),[{id:11,type:'attack',from:'p',attack188Id:'restart2',attackLaunched188:true},{id:12,type:'attackWindup188',from:'p',attack188Id:'next',windup188:.2,launchAt:6.4,endAt:7.2}]);
 ok(animations===beforeDelayedAnimations+1&&projectiles===beforeDelayedProjectiles+1&&WALK_CLIENT188.poses.get('p')?.attackId==='next','delayed old launch keeps its projectile and plays only the newest windup');
 push(6.25,unit('next','windup'),[{id:13,type:'attackWindup188',from:'p',attack188Id:'next',windup188:.2,launchAt:6.4,endAt:7.2}]);
 ok(animations===beforeDelayedAnimations+1,'duplicate windup notification does not restart the active clip');
 const beforeSkillProjectiles=projectiles;
 push(7.4,unit('skill1','recovery','idle'),[{id:14,type:'attackWindup188',from:'p',attack188Id:'skill1',windup188:.2,launchAt:7.4,endAt:8.2},{id:15,type:'attack',from:'p',attack188Id:'skill1',attackLaunched188:true},{id:16,type:'skill',from:'p'}]);
 ok(battle.state.entry.animation.name==='Skill'&&projectiles===beforeSkillProjectiles+1&&ATTACK_ANIMATION149X.holds.get('p')?.attack188Id==='newer-skill','later skill keeps its pose and hold while launched projectile survives');
 push(8.2,unit('skill2','windup'),[{id:17,type:'attackWindup188',from:'p',attack188Id:'old-skill2',windup188:.2,launchAt:8.4,endAt:9.2},{id:18,type:'skill',from:'p'},{id:19,type:'attackCancel188',from:'p',attack188Id:'old-skill2'},{id:20,type:'attackWindup188',from:'p',attack188Id:'skill2',windup188:.2,launchAt:8.4,endAt:9.2}]);
 ok(battle.state.entry.animation.name==='Attack'&&WALK_CLIENT188.poses.get('p')?.attackId==='skill2','windup after a skill and stale cancel still starts the newest attack');
 push(9.4,unit('latest-no-event','recovery','idle'),[{id:21,type:'attackWindup188',from:'p',attack188Id:'late-old',windup188:.2,launchAt:9.6,endAt:10.4}]);
 ok(!WALK_CLIENT188.poses.has('p'),'obsolete delayed windup leaves no pending pose against a newer snapshot id');
 return checks;
})()`,sandbox);
console.log(JSON.stringify({unitPassed:true,checks:[...checks],idempotent:true,runtimeSource:name}));

async function browserLayout(){
 const {chromium}=require('./browser-dependencies.cjs');
 const head=(html.match(/<head\b[^>]*>([\s\S]*?)<\/head>/i)||[])[1].replace(/<script\b[\s\S]*?<\/script>/gi,'');
 const b=runtime.match(/style\.id='bpBroadcastStyle1516';style\.textContent=("(?:\\.|[^"\\])*")/);
 assert(b,'Production broadcast style was not found');
 const broadcast=JSON.parse(b[1]),css=fs.readFileSync(path.join(source,'mobile.css'),'utf8');
 const shop=`<section id="shop" class="open"><h3>补给终端</h3><div id="shopGold">当前龙门币 10000</div><div id="shopItems"><nav class="storeTabs">${['推荐','全部','攻击','法术','防御','恢复','冷却','移速','藏品'].map(x=>`<button>${x}</button>`).join('')}<button class="storeClose">关闭</button></nav><div class="storeBody"><div class="storeGrid">${Array.from({length:40},(_,i)=>`<button class="storeCard"><img alt=""><b>装备 ${i}</b><span>900 龙门币</span><small>装备详细描述</small></button>`).join('')}</div><aside id="storeDetail"><div class="prtsItemCopy"><h4>测试装备</h4><p>${'完整的装备属性与合成说明。'.repeat(25)}</p></div><button id="storePurchase">购买装备</button></aside></div><div class="storeInventory"><b>已装备 0 / 6</b><div>${'<span class="emptyGear">空</span>'.repeat(6)}</div></div></div></section>`;
 const slots=`<div class="draftTeamTitle149s"><h2>队伍阵容</h2></div><div class="draftSlots149s">${Array.from({length:5},(_,i)=>`<div class="draftSlot149s"><div class="draftSlotArt149s"><div class="draftPortrait149s"></div></div><div class="draftSlotInfo149s"><b>干员${i}</b><span>等待选择</span></div></div>`).join('')}</div>`;
 const draft=`<section id="draftPanel149s" class="bpBroadcast1516" hidden><header class="draftHeader149s"><div class="draftBrand149s"><h1>战术禁选</h1></div><div class="draftTurnBar149s"><div><small id="draftRound149s">第 1 / 4 轮</small><strong>蓝方 · 禁用干员</strong></div><div class="draftClock149s"><b>20</b></div></div><div class="draftHeaderTools149s"><button>音效</button><button>返回编组</button><label class="draftThemeControl149s"><select><option>PRTS竞技</option></select></label><select><option>赛事编组</option></select></div></header><div id="bpArenaBar1516"><div class="bpArenaBlue1516"><div class="bpTeamName1516"><b>蓝方分队</b></div><div class="draftBan149s"></div></div><div class="bpArenaMark1516"><b>VS</b></div><div class="bpArenaRed1516"><div class="bpTeamName1516"><b>红方分队</b></div><div class="draftBan149s"></div></div></div><div class="draftScroll149s"><div class="draftLayout149s"><aside class="draftTeam149s">${slots}</aside><main class="draftCenter149s"><section class="draftSelection149s"><div class="draftSpineStage149s"></div><section><h3>史尔特尔</h3><p>源石技艺战士</p></section></section><div class="draftPoolHeader149s"><h2>选择干员</h2><label class="draftSearch149s"><input placeholder="搜索干员"></label></div><nav class="draftFilters149s">${['全部','战士','坦克','法师','刺客','射手','辅助'].map(x=>`<button>${x}</button>`).join('')}</nav><div class="draftGrid149s">${Array.from({length:50},(_,i)=>`<button class="draftHero149s"><div class="draftPortrait149s"></div><b class="draftHeroName149s">干员${i}</b><small class="draftHeroState149s">可选择</small></button>`).join('')}</div></main><aside class="draftTeam149s red">${slots}</aside></div></div><footer class="draftFooter149s"><div class="draftFooterCenter149s"><div class="draftFooterActionRow149s"><div class="draftSummons149s">${['闪现','引燃'].map(x=>`<label><img alt=""><select><option>${x}</option></select></label>`).join('')}</div><button class="draftPrimary149s" id="draftSubmit149s">确认选择</button></div><p id="draftStatus149s">轮到你选择干员</p></div></footer></section>`;
 const browser=await chromium.launch({channel:'msedge',headless:true,args:['--disable-gpu','--mute-audio','--renderer-process-limit=1','--num-raster-threads=1']});
 const report=[];try{for(const size of [{width:740,height:360},{width:960,height:440}]){
  const page=await browser.newPage({viewport:size,isMobile:true,hasTouch:true});await page.route('**/*',r=>r.abort());
  await page.setContent('<!doctype html><html class="prts12 champion23 mobile149o mobile151"><head>'+head+'<style>'+broadcast+'</style><style>'+css+'</style></head><body>'+shop+draft+'</body></html>');
  const check=async(selector)=>page.$eval(selector,e=>{const r=e.getBoundingClientRect();return{left:r.left,right:r.right,top:r.top,bottom:r.bottom,width:r.width,height:r.height}});
  await page.$eval('#storeDetail',e=>e.scrollTop=e.scrollHeight);
  for(const selector of ['#shop','#storePurchase','.storeInventory','.storeClose']){const r=await check(selector);assert(r.left>=-1&&r.right<=size.width+1&&r.top>=-1&&r.bottom<=size.height+1,selector+' outside viewport at '+JSON.stringify(size)+': '+JSON.stringify(r));}
  assert(await page.$eval('.storeGrid',e=>e.scrollHeight>e.clientHeight),'Equipment list must scroll');
  await page.$eval('#shop',e=>e.classList.remove('open'));await page.$eval('#draftPanel149s',e=>e.hidden=false);
  for(const selector of ['#draftPanel149s','#draftSubmit149s','.draftHeaderTools149s','.draftGrid149s']){const r=await check(selector);assert(r.left>=-1&&r.right<=size.width+1&&r.top>=-1&&r.bottom<=size.height+1,selector+' outside viewport at '+JSON.stringify(size)+': '+JSON.stringify(r));}
  assert(await page.$eval('.draftGrid149s',e=>e.scrollHeight>e.clientHeight),'Hero pool must scroll');
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'Page overflow');
  report.push({viewport:size,passed:true});await page.close();
 }}finally{await browser.close()}
 console.log(JSON.stringify({browserLayoutPassed:true,fixture:'Production HTML styles + original broadcast styles + real shop/BP class structure; no game or GPU boot',viewports:report}));
}
if(process.argv.includes('--browser'))browserLayout().catch(e=>{console.error(e);process.exitCode=1});
