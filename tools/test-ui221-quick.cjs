'use strict';
// node tools/test-ui221-quick.cjs u1 [pc-prts]
// Real quick match. Use the game's own speed selector. No injected game state or winner.
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const { chromium } = require('./browser-dependencies.cjs');
const W = require('./workflow.cjs');
const root = path.resolve(__dirname, '..');
const [tag, only] = process.argv.slice(2);
const groups = ['pc', 'mobile'].flatMap(device => ['prts', 'industrial', 'champion'].map(theme => device + '-' + theme));
assert(/^u[1-9]\d*$/.test(tag) && (only === undefined || groups.includes(only)) && process.argv.length <= 4,
  'Usage: node tools/test-ui221-quick.cjs u1 [pc-prts]');
const read = file => JSON.parse(fs.readFileSync(file));
const info = read(path.join(root, '.local/ui221', tag + '.json'));
assert(info.tag === tag && info.game === '.local/ui221/' + tag + '/game' && info.preview && !info.formalRelease);
const ctx = W.context(root, info);
const game = path.join(root, info.game);
assert.equal(ctx.meta.game,info.game);
assert.equal(W.fileHash(path.join(root, info.source)),info.sourceSHA256);
assert.equal(W.fileHash(path.join(root, info.inventory)),info.inventorySHA256);
for (const f of ['moba_single.html','assets-manifest.json','lan-config.json','assets/'+ctx.meta.runtime,'assets/'+ctx.meta.bootstrap]) {
  assert.equal(W.fileHash(path.join(game,f)),ctx.inventory.files[f].sha256,f);
}
const manifest = read(path.join(game, 'assets-manifest.json'));
const mapId = 'prts-duel149h', art = 'laterano216', origin = 'https://ui221.invalid';
const map = read(path.join(game, 'lan-config.json')).maps17[mapId].map;
const original = read(path.join(root,'docs/releases/MAP-220-d3-source.json'));
assert.equal(W.sha(JSON.stringify(map)), original.mapArt.duelSHA256);
assert.equal(W.sha(JSON.stringify(map.solids23)), original.mapArt.duelSolidsSHA256);
const output = path.join(root, 'reports/ui221', tag, 'quick');
const harnessSHA256 = W.fileHash(__filename);

async function localAssets(page, report) {
  const top = { 'moba_single.html': 'text/html;charset=utf-8', 'editor-map.js': 'text/javascript', 'assets-manifest.json': 'application/json' };
  await page.route('**/*', async route => {
    try {
      const url = new URL(route.request().url());
      if (url.origin !== origin) return await route.abort();
      const file = decodeURIComponent(url.pathname.slice(1)) || 'moba_single.html';
      const key = file.slice(7);
      const contentType = Object.hasOwn(top, file) ? top[file] :
        file.startsWith('assets/') && Object.hasOwn(manifest, key) && manifest[key].mime;
      if (!contentType) {
        if (file.startsWith('api/')) return await route.fulfill({ json: {} });
        if (file.startsWith('assets/')) report.errors.push('Missing ' + file);
        return await route.fulfill({ status: 404, body: '' });
      }
      const body = await fs.promises.readFile(path.join(game, file));
      if (file === 'assets/' + ctx.meta.runtime) report.actualRuntime = W.sha(body);
      if (file === 'moba_single.html') report.actualHTML = W.sha(body);
      await route.fulfill({ contentType, body });
    } catch (e) {
      if (!page.isClosed()) report.errors.push(e.message);
      await route.abort().catch(() => {});
    }
  });
}


async function runGroup(browser,name){
 const [device,theme]=name.split('-'),mobile=device==='mobile';
 const [width,height]=mobile?(theme==='industrial'?[844,390]:[920,440]):theme==='prts'?[1440,900]:theme==='champion'?[1920,1080]:[1280,720];
 const dir=path.join(output,name),viewport={width,height};fs.mkdirSync(dir,{recursive:true});
 const report={tag,name,device,theme,mobile,viewport,at:new Date().toISOString(),browser:browser.version(),errors:[],shots:[],passed:false,
  harnessSHA256,htmlSHA256:ctx.inventory.files['moba_single.html'].sha256,fingerprint:ctx.fp,method:'Quick match, idle human vs AI. Offline assets. No test mode or injected winner.'};
 console.log('Start',name);
 const page=await browser.newPage({viewport,serviceWorkers:'block',isMobile:mobile,hasTouch:mobile,deviceScaleFactor:1});
 page.setDefaultTimeout(16000);page.on('pageerror',e=>report.errors.push(e.message));
 const click=async s=>{const el=page.locator(s).first();if(mobile)await el.tap();else await el.click()};
 async function shot(file){
   await page.waitForTimeout(220);
   const bytes=await page.screenshot({path:path.join(dir,file+'.png')});
   report.shots.push({file:file+'.png',sha256:W.sha(bytes)});
 }
 const wait=async s=>page.locator(s).first().waitFor({state:'visible',timeout:70000});
 try{
   await localAssets(page,report);
   await page.addInitScript(theme=>{for(const key of ['ark-ui-theme','ark-ui-theme23'])localStorage.setItem(key,theme)},theme);
   const url=origin+'/?map='+mapId+'&mapArt184='+art+'&mobile='+Number(mobile);
   await page.goto(url,{waitUntil:'domcontentloaded',timeout:60000});
   if(!mobile){await wait('[data-scheme-pick21="ark"]');await click('[data-scheme-pick21="ark"]')}
   await wait('#uInput221');
   await page.waitForFunction(()=>window.__V23?.ready&&!window.__LOAD_UI?.blocking&&document.querySelector('#uArt221')?.naturalWidth>0,null,{timeout:70000});
   assert.equal(report.actualRuntime,ctx.fp.runtimeSHA256);
   assert.equal(await page.evaluate(()=>window.__UI20.theme),theme);
   await page.waitForTimeout(540);await shot('01-roster');
   await click(mobile?'#mobileSettings152':'#select .settingsToggle21:not(#noticeBtn21)');
   await wait('#settings21 .st21x');
   await click('#settings21 [data-tab21=general]');
   await click('#settings21 [data-speed21="2"]');
   await wait('#settings21 [data-speed21="2"].on');
   report.speedPreference='快速 x2';
   await click('#settings21 .st21x');
   await click('#draftQuick149s');
   await wait('#matchDeployment');
   await page.waitForFunction(()=>window.__EXPANSION?.inspect().lan?.snapshot?.time>0.5&&
     !document.querySelector('#matchDeployment:not([hidden])'),null,{timeout:105000});
   report.opening=await page.evaluate(()=>{
     const {map,lan:{snapshot:s}}=window.__EXPANSION.inspect();
     return {map,training:!!s.training176?.enabled,test:!!window.__V23.test,time:s.time,roster:s.roster.map(u=>[u.team,u.id,u.bot])};
   });
   assert.equal(report.opening.map,mapId);assert(!report.opening.training&&!report.opening.test);
   assert.equal(report.opening.roster.length,2);
   await shot('01-spawn');
   async function score(){
     if(mobile)await click('#matchSummary');else await page.keyboard.press('Tab');
     await wait('#matchBoard:not([hidden])');
   }
   async function dismiss(){
     if(mobile)await click('#scoreClose');else await page.keyboard.press('Tab');
     await page.locator('#matchBoard').waitFor({state:'hidden',timeout:5500});
   }
   await score();await shot('02-score');await dismiss();
   report.input=mobile?'touch':'Tab';
   report.progress=[];
   for(let n=0;n<46;n++){
     const sample=await page.evaluate(()=>{
       const s=window.__EXPANSION.inspect().lan.snapshot;
       return {time:s.time,buildings:s.units.filter(u=>u.kind==='base'||u.kind==='tower').map(u=>[u.team,u.kind,Math.round(u.hp)]),
        outcome:document.querySelector('#matchBoard:not([hidden])')?.dataset.outcome221};
     });
     report.progress.push(sample);console.log(name,JSON.stringify(sample));
     if(sample.outcome)break;
     await page.waitForFunction(()=>document.querySelector('#matchBoard:not([hidden])')?.dataset.outcome221,null,{timeout:12000,polling:300})
       .catch(e=>{if(e.name!=='TimeoutError')throw e});
   }
   report.outcome=await page.locator('#matchBoard').getAttribute('data-outcome221');
   assert(['胜利','失败'].includes(report.outcome),'No natural result within the observation window');
   await shot('03-result');await dismiss();
   report.closed=true;assert.equal(report.actualRuntime,ctx.fp.runtimeSHA256);
   assert.deepEqual(report.errors,[]);report.passed=true;
 }catch(e){
   report.failure=e.stack;console.error(name,e.message.slice(0,310));process.exitCode=1;
   await shot('failure').catch(()=>{});
 }finally{
   fs.writeFileSync(path.join(dir,'browser.json'),JSON.stringify(report,null,2)+'\n');
   await page.close();console.log('Quick',name,report.passed);
 }
}
async function run() {
  const browser = await chromium.launch({ channel: 'msedge', headless: true,
    args: ['--mute-audio', '--no-first-run', '--disable-sync', '--disable-component-update'] });
  try {
    const queue = only ? [only] : groups.filter(name=>name.endsWith('-prts'));
    // Keep input and storage isolated in one browser context per viewport.
    // Limited concurrency avoids six simultaneous asset loads on one machine.
    const concurrency = Number(process.env.UI221_JOBS || '2');
    assert(Number.isInteger(concurrency) && concurrency >= 1 && concurrency <= 6);
    await Promise.all(Array.from({length:Math.min(queue.length,concurrency)},async () => {
      while (queue.length) await runGroup(browser,queue.shift());
    }));
  } finally { await browser.close(); }
}
run().catch(e => { process.exitCode = 1; console.error(e); });
