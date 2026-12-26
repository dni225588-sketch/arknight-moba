'use strict';
// Sample the installed HUD across native animation frames, without forcing its
// 90 ms refresh. The earlier still-image checks always forced both painters.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),Module=require('node:module');
const file=path.join(__dirname,'test-playerhud194-browser.cjs');
let source=fs.readFileSync(file,'utf8');
function once(a,b){assert.equal(source.split(a).length,2,'Maintained HUD QA anchor '+a.slice(0,80));source=source.replace(a,b);}
async function probeIcons(c,label){
 const result=await E(`(async()=>{const samples=[],images=tacticalUI.slots.map(s=>s.img),src=images.map(i=>i.src),start=performance.now();let srcWrites=0;const watch=new MutationObserver(ms=>{srcWrites+=ms.filter(m=>m.attributeName==='src').length;});for(const img of images)watch.observe(img,{attributes:true,attributeFilter:['src']});try{for(let frame=0;frame<150;frame++){await new Promise(requestAnimationFrame);LAN.lastRx=performance.now();tacticalHudUpdate();const api=hero.key==='wisdel'?window.__EW195_UI:window.__LOGOS195_UI,prefix=hero.key==='wisdel'?'ew195':'logos195',states=api.state().buttons;samples.push({frame,time:performance.now()-start,stamp:tacticalStamp,buttons:tacticalUI.slots.map((slot,i)=>({expected:states[i],disabled:slot.btn.disabled,disabledClass:slot.btn.classList.contains(prefix+'Disabled'),activeClass:slot.btn.classList.contains(prefix+'Active'),active:slot.btn.classList.contains('active'),evolved:slot.btn.classList.contains('logos195Evolved'),filter:getComputedStyle(slot.img).filter,srcStable:slot.img===images[i]&&slot.img.src===src[i],loaded:slot.img.complete&&slot.img.naturalWidth>0}))});}}finally{watch.disconnect();}return{samples,srcWrites};})()`);
 const bad=result.samples.flatMap(s=>s.buttons.flatMap((b,i)=>b.disabled!==b.expected.disabled||b.disabledClass!==b.expected.disabled||b.activeClass!==b.expected.active||b.active!==b.expected.active||!b.srcStable||!b.loaded||c.hero==='logos'&&b.evolved!==b.expected.evolved?[{frame:s.frame,i,...b}]:[]));
 const transitions=[0,1,2].map(i=>result.samples.slice(1).filter((s,n)=>s.buttons[i].filter!==result.samples[n].buttons[i].filter).length);
 const entry={label,frames:result.samples.length,nativeRefreshes:new Set(result.samples.map(s=>s.stamp)).size,srcWrites:result.srcWrites,filterTransitions:transitions,mismatches:bad.length,examples:bad.slice(0,5),samples:result.samples};
 (c.iconProbes??=[]).push(entry);save();
 assert(entry.nativeRefreshes>5,'Must cross repeated native HUD refreshes');
 assert.equal(result.srcWrites,0,'Steady HUD never reloads skill artwork');
 if(!baseline){assert.equal(bad.length,0,'Authoritative icon state must survive EVERY native frame: '+label);assert(transitions.every(n=>n===0),'Steady authoritative state must not alternate brightness');}
}
async function iconScenarios(c){
 await E('gameSpeed=0;local23.players.find(u=>u.id===LAN.id).points=0;syncLocal23("tick");tacticalHudUpdate(true)');
 await probeIcons(c,'ready-and-empty-reserve');
 if(c.hero==='wisdel'){
  await E(`(()=>{const p=local23.players.find(u=>u.id===LAN.id);p.mp=p.maxMp;const a=local23.nav.resolve(p.x+2,p.z),b=local23.nav.resolve(p.x-2,p.z);if(!local23.intent(p.id,{type:'skill',i:0,p:a})||!local23.intent(p.id,{type:'skill',i:0,p:b}))throw Error('Both real Q summons must be accepted');syncLocal23('tick');tacticalHudUpdate(true);})()`);
  await probeIcons(c,'Q-empty-charges-and-two-shadows');
  await E(`(()=>{const p=local23.players.find(u=>u.id===LAN.id);if(!local23.intent(p.id,{type:'skill',i:1,p:{x:p.x,z:p.z}}))throw Error('Real E must be accepted');syncLocal23('tick');tacticalHudUpdate(true);})()`);
  await probeIcons(c,'E-active');
  await step(11);await probeIcons(c,'E-cooldown');
  await E(`(()=>{const p=local23.players.find(u=>u.id===LAN.id);p.ew195.reserveQuarters=4;p.mp=p.maxMp;if(!local23.intent(p.id,{type:'skill',i:2,p:{x:p.x,z:p.z}}))throw Error('Real R with one reserve round must be accepted');syncLocal23('tick');tacticalHudUpdate(true);})()`);
  await probeIcons(c,'R-active');
 }else{
  await E(`(()=>{const p=local23.players.find(u=>u.id===LAN.id);if(!local23.intent(p.id,{type:'skill',i:0,p:{x:p.x,z:p.z}}))throw Error('Real Logos Q must be accepted');syncLocal23('tick');tacticalHudUpdate(true);})()`);
  await probeIcons(c,'Logos-Q-active');
 }
 c.stableScreenshot=path.join(out,c.device+'-'+c.hero+'-stable-icons.png');await page.screenshot({path:c.stableScreenshot});
}
const probe=probeIcons.toString()+'\n'+iconScenarios.toString();
once("arg('devices')||'pc,mobile'","arg('devices')||'pc'");
once("arg('heroes')||'mudrock'","arg('heroes')||'wisdel,logos'");
once("kind:'playerhud194-native-browser-proof'","kind:'skill-icons1951-continuous-browser-proof'");
once('async function backgrounds194(c){',probe+'\nasync function backgrounds194(c){');
once("if(!baseline&&process.argv.includes('--exercise'))await exercise(c);","await iconScenarios(c);");
// Serve the large unchanged runtime + eval-only QA hook over a local HTTP
// sidecar; do not replace any game asset or hand the 80 MB file to CDP.
once('let child,browser,page;','let child,browser,page,sidecar;');
const a=source.indexOf("await page.route('**/assets/runtime-05-*.js',async r=>{"),b=source.indexOf('});await page.goto',a)+3;
assert(a>0&&b>a);source=source.slice(0,a)+"await page.route('**/assets/runtime-05-*.js',async r=>{assert.equal(U.sha256(await(await r.fetch()).body()),expected);await r.continue({url:'http://127.0.0.1:'+sidecar.address().port+'/hud-probe.js'});});"+source.slice(b);
once('browser=await chromium.launch(',"{const anchor='\\ninitClient23();';assert.equal(source.split(anchor).length,2);const body=Buffer.from(source.replace(anchor,'\\nwindow.__PLAYERHUD_QA194=s=>eval(s);\\n'+anchor));sidecar=http.createServer((req,res)=>{if(req.url!=='/hud-probe.js'){res.writeHead(404);return res.end();}res.writeHead(200,{'Content-Type':'text/javascript','Content-Length':body.length,'Access-Control-Allow-Origin':'*'});res.end(body);});await new Promise(resolve=>sidecar.listen(0,'127.0.0.1',resolve));}browser=await chromium.launch(");
once('child?.kill();report.after=',"child?.kill();if(sidecar)await new Promise(resolve=>sidecar.close(resolve));report.after=");
const child=new Module(file,module);child.filename=file;child.paths=Module._nodeModulePaths(__dirname);child._compile(source,file);
