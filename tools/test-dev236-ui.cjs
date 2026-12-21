'use strict';
// DEV-236-01 • normal settings, real roster selections, storage isolation and reload.
// Run node tools/test-dev236-ui.cjs b21 from the repository root.
const fs=require('node:fs'), path=require('node:path'), assert=require('node:assert/strict');
const net=require('node:net'), {spawn}=require('node:child_process');
const {chromium}=require('./browser-dependencies.cjs'), W=require('./workflow.cjs');
const root=path.resolve(__dirname,'..'), tag=process.argv[2];
assert(/^b\d+$/.test(tag));
const entry=require('../.local/duke234/'+tag+'.json'),ctx=W.context(root,entry),{meta,fp}=ctx;
const cwd=W.verifyGame(path.join(root,meta.game),ctx,{full:false});
const out='reports/dev236/'+tag+'/settings/'+Date.now(),dir=path.join(root,out);
fs.mkdirSync(dir,{recursive:true});
const report={schema:1,task:'DEV-236-01',tag,runtimeSHA256:fp.runtimeSHA256,fingerprint:fp,
 harnessSHA256:W.fileHash(__filename),passed:false,shots:[],checks:[],errors:[],
 method:'Headless Edge. Normal settings, keyboard, mouse and emulated touch. Separate clean browser contexts. Reload tests use local storage only. After the clean test, one existing trial result is used as a fixture per device to detect any changes on toggle. No Android device or performance claims.'};
const toggle='#bossDevToggle236',devKey='ark-boss-dev-v1',keys=['ark-theresis-trial-v1','ark-duke234-trial-v1'];
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const png=(name,bytes)=>{const file=out+'/'+name+'.png';fs.writeFileSync(path.join(root,file),bytes);return {path:file,sha256:W.sha(bytes)}};
let host,browser,origin;
async function listen(){
 const probe=net.createServer();await new Promise(ok=>probe.listen(0,'127.0.0.1',ok));
 const port=probe.address().port;await new Promise(ok=>probe.close(ok));
 const env={...process.env,ARK_BIND_HOST:'127.0.0.1',ARK_OPEN_BROWSER:'0',ARK_PUBLIC_MODE:'0',ARK_LAN_LOG:path.join(dir,'server.log')};
 for(const k of ['REPLAY','BALANCE_SETTINGS','UI_SETTINGS','MAP_STUDIO'])env['ARK_'+k+'_DIR']=path.join(dir,k);
 host=spawn(process.execPath,['lan-server.cjs','--port',String(port),'--managed-host'],{env,cwd,windowsHide:true,stdio:'ignore'});
 origin='http://127.0.0.1:'+port;
 for(let i=0;i<120;i++){
  assert.equal(host.exitCode,null);
  if(await fetch(origin+'/api/status').then(r=>r.ok).catch(()=>false))return;
  await wait(160);
 }
 throw Error('Local host did not become available');
}
async function run(mobile){
 const device=mobile?'mobile-simulated':'pc',viewport=mobile?{width:940,height:440}:{width:1440,height:900};
 const page=await browser.newPage({viewport,deviceScaleFactor:1,isMobile:mobile,hasTouch:mobile,serviceWorkers:'block'});
 page.on('pageerror',e=>report.errors.push({device,message:String(e.stack||e).slice(0,500)}));
 page.setDefaultTimeout(10000);
 const q=s=>page.locator(s).first(),tap=l=>mobile?l.tap():l.click();
 const open=mobile?'#mobileSettings152':'#select .settingsToggle21',themeSelect=mobile?'#mobileTheme152':'#select .themeControl20 select';
 const names=['特雷西斯','血魔大君'],saves=[null,null],url=origin+'/moba_single.html'+(mobile?'?mobile=1':'');
 const card=i=>page.locator('#selectCards .heroCard').filter({has:page.locator('.hcName',{hasText:names[i]})}).first();
 let theme='prts';
 async function shot(name){
  const image=png(device+'-'+theme+'-'+name,await page.screenshot({timeout:25000}));
  report.shots.push({device,theme,name,...image});
 }
 async function load(initial){
  const served=initial?page.waitForResponse(r=>r.url()===origin+'/assets/'+meta.runtime&&r.ok(),{timeout:100000}).then(r=>r.body()).then(W.sha):null;
  if(initial)await page.goto(url,{waitUntil:'domcontentloaded',timeout:90000});
  else await page.reload({waitUntil:'domcontentloaded',timeout:90000});
  await page.waitForFunction(()=>window.__V23?.ready&&!window.__LOAD_UI?.blocking&&document.getElementById('uRoles221')&&window.__DUKE_TRIAL234&&window.__THERESIS_TRIAL,null,{timeout:100000});
  if(initial){const sha=await served;assert.equal(sha,fp.runtimeSHA256);report.checks.push({device,servedSHA256:sha,viewport});}
  await wait(220);
 }
 async function check(label,enabled){
  const snapshot=await page.evaluate(({keys,devKey,names})=>{
   const cfg=window.__EXPANSION.config();
   const cards=names.map(name=>[...document.querySelectorAll('#selectCards .heroCard')].find(c=>c.querySelector('.hcName')?.textContent===name));
   return {saves:keys.map(k=>localStorage.getItem(k)),setting:localStorage.getItem(devKey),
    trial:[window.__THERESIS_TRIAL.unlocked(),window.__DUKE_TRIAL234.unlocked()],cfg:[cfg.theresisUnlocked,cfg.dukeTrialUnlocked],
    disabled:cards.map(c=>c.getAttribute('aria-disabled')),badges:cards.map(c=>c.querySelector('[data-duke-lock],[data-theresis-lock]')?.textContent),
    selected:cards.map(c=>c.getAttribute('aria-pressed')==='true')};
  },{keys,devKey,names});
  report.checks.push({device,theme,label,...snapshot});
  assert.deepEqual(snapshot.saves,saves,label+' unexpected change to earned trial records');
  assert.equal(snapshot.setting==='1',enabled,label+' dev setting');
  const available=saves.map(s=>!!s||enabled);
  assert.deepEqual(snapshot.trial,available,label+' effective eligibility');
  assert.deepEqual(snapshot.cfg,available,label+' match eligibility');
  assert.deepEqual(snapshot.disabled,available.map(v=>String(!v)),label+' disabled cards');
  available.forEach((v,i)=>{if(!v)assert(!snapshot.selected[i],label+' left a locked BOSS selected')});
 }
 async function show(){
  await tap(q(open));await tap(q('#settings21 [data-tab21=general]'));
  await q(toggle).waitFor({state:'visible'});
  assert.equal(await page.locator(toggle).count(),1);
  await q(toggle).evaluate(b=>b.scrollIntoView({block:'center',behavior:'instant'}));await wait(170);
 }
 async function close(){
  await tap(q('#settings21 .st21x'));await q('#settings21').waitFor({state:'hidden'});await wait(120);
 }
 async function inspect(enabled){
  const result=await q(toggle).evaluate(b=>{
   const row=b.closest('.st21row')||b.parentElement, r=b.getBoundingClientRect(), box=row.getBoundingClientRect();
   const hit=[.12,.5,.88].map(f=>b.contains(document.elementFromPoint(r.left+r.width*f,r.top+r.height/2)));
   const collisions=[...row.parentElement.children].filter(e=>e!==row).filter(e=>{
    const x=e.getBoundingClientRect();
    return Math.min(x.bottom,r.bottom)-Math.max(x.top,r.top)>1&&Math.min(x.right,r.right)-Math.max(x.left,r.left)>1;
   }).map(el=>el.id||el.innerText.slice(0,15));
   return {row:row.innerText,role:b.getAttribute('role'),checked:b.getAttribute('aria-checked'),hit,collisions,
    bounds:r,rowBounds:box,overflow:b.scrollWidth-b.clientWidth,vertical:b.scrollHeight-b.clientHeight,
    inside:r.left>=0&&r.top>=0&&r.right<=innerWidth&&r.bottom<=innerHeight};
  });
  report.checks.push({device,theme,enabled,...result});
  await shot(enabled?'enabled':'default');
  assert.equal(result.role,'switch');assert.equal(result.checked,String(enabled));
  assert(result.row.includes('开发模式'));assert(/BOSS/i.test(result.row));
  assert(result.inside&&result.hit.every(Boolean),'Control occluded in '+device+' '+theme);
  assert(result.overflow<=2&&result.vertical<=2,'Control clipped in '+device+' '+theme);
  assert.deepEqual(result.collisions,[]);
 }
 async function flip(on){
  if(!mobile&&on)await q(toggle).press('Space');else await tap(q(toggle));
  await page.waitForFunction(({toggle,on})=>document.querySelector(toggle)?.getAttribute('aria-checked')===String(on),{toggle,on});
  await wait(160);
 }
 try{
  await page.addInitScript(()=>localStorage.setItem('ark-scheme-chosen','1'));
  await load(true);
  for(const mode of ['prts','industrial','champion','sanctum']){
   theme=mode;
   if(await q(themeSelect).inputValue()!==mode){await q(themeSelect).selectOption(mode);await wait(220);}
   assert.equal(await q(themeSelect).inputValue(),mode);
   await check('before',false);
   await show();await inspect(false);await flip(true);await inspect(true);await close();await check('enabled',true);
   if(mode==='prts'){await load(false);await check('persisted',true);}
   for(const i of mobile?[1,0]:[0,1]){
    await tap(card(i));await page.waitForFunction(name=>document.querySelector('#selectCards .heroCard[aria-pressed=true] .hcName')?.textContent===name,names[i]);
   }
   await shot('roster');
   await show();assert.equal(await q(toggle).getAttribute('aria-checked'),'true');await flip(false);await close();await check('restored',false);
   console.log(device,theme,'passed');
   if(mode==='prts'){
    const i=mobile?1:0;
    saves[i]=JSON.stringify({version:1,unlocked:true,matchId:'existing-save-'+device,completedAt:'2026-12-01T09:00:00.000Z'});
    await page.evaluate(([k,v])=>localStorage.setItem(k,v),[keys[i],saves[i]]);
    await load(false);await check('one-preserved',false);
   }
  }
 }catch(e){
  report.errors.push({device,theme,message:String(e.stack||e).slice(0,1800)});
  await shot('failure').catch(()=>{});throw e;
 }finally{await page.close()}
}
async function sheet(){
 const page=await browser.newPage({viewport:{width:1440,height:900}});
 try{
  const items=report.shots.filter(s=>s.name==='enabled'||s.name==='default').sort((a,b)=>a.theme.localeCompare(b.theme)||a.device.localeCompare(b.device)||a.name.localeCompare(b.name));
  if(!items.length)return;
  const payload=items.map(s=>({label:s.device+' / '+s.theme+' / '+s.name,data:fs.readFileSync(path.join(root,s.path),'base64')}));
  const data=await page.evaluate(async list=>{
   const canvas=document.createElement('canvas'),w=540,h=355;
   canvas.width=w*4;canvas.height=h*Math.ceil(list.length/4);
   const g=canvas.getContext('2d');g.fillStyle='#132128';g.fillRect(0,0,canvas.width,canvas.height);
   g.fillStyle='#fff';g.font='15px sans-serif';
   for(const [i,item] of list.entries()){
    const img=new Image();img.src='data:image/png;base64,'+item.data;await img.decode();
    const x=i%4*w,y=Math.floor(i/4)*h;
    g.fillText(item.label,x+8,y+18);g.drawImage(img,x+4,y+22,w-8,(w-8)*img.height/img.width);
   }
   return canvas.toDataURL().split(',')[1];
  },payload);
  report.reviewSheet=png('review-grid',Buffer.from(data,'base64'));
 }finally{await page.close()}
}
(async()=>{
 console.log(out);await listen();
 browser=await chromium.launch({channel:'msedge',headless:true,args:['--mute-audio','--no-first-run','--disable-sync']});
 report.browser=browser.version();
 const results=await Promise.allSettled([run(false),run(true)]);
 await sheet();
 for(const item of results)if(item.status==='rejected')throw item.reason;
 assert.deepEqual(report.errors,[]);report.passed=true;
})().catch(e=>{console.error(e);process.exitCode=1}).finally(async()=>{
 await browser?.close().catch(()=>{});host?.kill();
 fs.writeFileSync(path.join(dir,'report.json'),JSON.stringify(report,null,2)+'\n');console.log(out,report.passed);
});

