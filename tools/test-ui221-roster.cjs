'use strict';
// node tools/test-ui221-roster.cjs u1 [pc-prts]
// Actual menu, loadout, quick deployment and draft controls. No game hooks.
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const { chromium } = require('./browser-dependencies.cjs');
const W = require('./workflow.cjs');
const root = path.resolve(__dirname, '..');
const [tag, only] = process.argv.slice(2);
const groups = ['pc', 'mobile'].flatMap(device => ['prts', 'industrial', 'champion'].map(theme => device + '-' + theme));
assert(/^u[1-9]\d*$/.test(tag) && (only === undefined || groups.includes(only)) && process.argv.length <= 4,
  'Usage: node tools/test-ui221-roster.cjs u1 [pc-prts]');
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
const output = path.join(root, 'reports/ui221', tag, 'roster');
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
  harnessSHA256,htmlSHA256:ctx.inventory.files['moba_single.html'].sha256,fingerprint:ctx.fp,method:'Real selection and draft buttons, offline assets, isolated browser profile, no host, no gameplay injection.'};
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
   if(!mobile){
     await wait('[data-scheme-pick21="ark"]');await page.waitForTimeout(450);
     await shot('00-load');
     await page.waitForFunction(()=>document.elementFromPoint(innerWidth*.5,innerHeight*.5)?.closest('#schemePick21')||
      !document.querySelector('#deploymentLoad')||document.querySelector('#deploymentLoad').hidden||document.querySelector('#deploymentLoad').classList.contains('leaving'),null,{timeout:80000});
     await page.waitForTimeout(620);await shot('00-controls');await click('[data-scheme-pick21="ark"]');
   }
   await wait('#uInput221');
   await page.waitForFunction(()=>window.__V23?.ready&&!window.__LOAD_UI?.blocking&&document.querySelector('#uArt221')?.naturalWidth>0,null,{timeout:70000});
   assert.equal(report.actualRuntime,ctx.fp.runtimeSHA256);
   assert.equal(await page.evaluate(()=>window.__UI20.theme),theme);
   await page.waitForTimeout(540);await shot('01-roster');
   const rects=await page.evaluate(()=>{
     const all=['#uInput221','#uMark221','#uFavorites221','#startBtn','#draftQuick149s','#theresisTrialEntry','#hex206-entry','#trainingEntry176','#replayLibraryButton165',
       ...(document.documentElement.classList.contains('mobile149o')?['#mobileMap152','#mobileDetails152','#mobileSettings152']:['.settingsToggle21','#noticeBtn21','#mapStudio25','#equipmentEntry171'])];
     return all.map(q=>{const n=document.querySelector(q),b=n.getBoundingClientRect();return {q,x:b.left,y:b.top,w:b.width,h:b.height,hit:n.contains(document.elementFromPoint(b.left+b.width/2,b.top+b.height/2))}});
   });
   report.controls=rects;
   for(const r of rects)assert(r.w>0&&r.h>0&&r.x>=-1&&r.y>=-1&&r.x+r.w<=width+1&&r.y+r.h<=height+1&&r.hit,JSON.stringify(r));
   const cards=page.locator('#selectCards .heroCard:visible');report.total=await cards.count();assert.equal(report.total,40);
   await click('#uMark221');await click('#uFavorites221');assert.equal(await cards.count(),1);
   await click('#uFavorites221');await click('#uRole221-2');report.marksmen=await cards.count();
   assert(report.marksmen>0&&report.marksmen<report.total);await click('#uRole221-0');
   const input=page.locator('#uInput221');
   await input.fill('空结果测试');await wait('#uAll221');await click('#uAll221');
   await input.fill('维什');assert.equal(await cards.count(),1);
   if(mobile)await click('#selectCards .heroCard:visible');else await input.press('Enter');
   assert.equal(await page.locator('#selDetail .ddName').textContent(),'维什戴尔');
   await click('#uReset221');await page.waitForFunction(()=>document.querySelector('#uArt221').naturalWidth>0);
   await shot('02-selected');
   if(mobile){
    await click('#mobileDetails152');await shot('03-file');await click('#mobileDetailClose152');
    await click('#mobileLoadout152');
   }
   await click('#sumSlots .sumSlot');await click('#sumPool .sumCard:nth-child(3)');
   assert.equal(await page.locator('#sumSlots .sumSlot:first-child .slName').textContent(),'治疗');
   if(mobile)await click('#mobileDrawerBack152 button');
   if(!mobile){await click('#noticeBtn21');await shot('03-notice');await click('#noticePanel21 .u21x')}
   await click('#replayLibraryButton165');await wait('#replayLibrary165');await shot('04-replay');await click('#replayLibrary165 [data-close]');
   await click(mobile?'#equipmentEntryMobile171':'#equipmentEntry171');await wait('#equipmentBook171');await shot('05-equipment');await click('.eb-close');
   await click(mobile?'#mobileSettings152':'#select .settingsToggle21:not(#noticeBtn21)');await wait('#settings21 .st21x');await click('#settings21 .st21x');
   if(mobile){await click('#mobileMap152');await shot('06-maps')}
   await click('[data-map17="prts-duel149h"]');
   if(mobile&&await page.locator('#mobileDrawerBack152 button').isVisible())await click('#mobileDrawerBack152 button');
   await click('#draftQuick149s');await wait('#matchDeployment');await page.waitForTimeout(870);
   await shot('07-deployment');
   assert((await page.locator('#matchDeployment').textContent()).includes('天律长廊'));
   assert.equal(await page.locator('#matchDeployment .deployCard').count(),2);
   report.cards=await page.locator('#matchDeployment .deployCard').evaluateAll(cards=>cards.map(c=>{
     const {x,y,width,height}=c.getBoundingClientRect();return {x,y,width,height,decoded:c.querySelector('img.deployArt164')?.naturalWidth||0};
   }));
   const [lhs,rhs]=report.cards;
   assert(lhs.x+lhs.width<rhs.x&&lhs.decoded&&rhs.decoded,'Duel composition or art load');
   assert(report.cards.every(r=>r.y>=0&&r.y+r.height<=height+1&&r.x>=0&&r.x+r.width<=width+1));
   await page.goto(url.replace(mapId,'sanctuary-forest-185'),{waitUntil:'domcontentloaded',timeout:60000});
   await wait('#uInput221');await page.waitForFunction(()=>window.__V23?.ready&&!window.__LOAD_UI?.blocking&&window.__LATERANO216?.active,null,{timeout:70000});
   await click('#uFavorites221');assert.equal(await cards.count(),1);await click('#uFavorites221');
   await click('#startBtn');await wait('#draftPanel149s');await page.waitForTimeout(780);
   const option=page.locator('.draftHero149s:enabled').first();
   if(await option.isVisible()){if(mobile)await option.tap();else await option.click();report.draftChoice=true}
   await page.waitForTimeout(450);await shot('08-draft');
   assert(report.draftChoice,'No available operator in draft');
   report.draftSkills=await page.locator('.draftSkillPreview149s>span').evaluateAll(nodes=>nodes.map(n=>{
     const r=n.getBoundingClientRect(),p=n.closest('#draftSelection149s').getBoundingClientRect();
     return {x:r.x,y:r.y,w:r.width,h:r.height,inside:r.left>=p.left-1&&r.right<=p.right+1&&r.top>=p.top-1&&r.bottom<=p.bottom+1};
   }));
   assert.equal(report.draftSkills.length,3);
   for(const r of report.draftSkills)assert(r.inside&&r.w>0&&r.h>0,JSON.stringify(r));
   assert.equal(report.actualRuntime,ctx.fp.runtimeSHA256);
   assert.deepEqual(report.errors,[]);report.passed=true;
 }catch(e){
   report.failure=e.stack;console.error(name,e.message.slice(0,310));process.exitCode=1;
   await shot('failure').catch(()=>{});
 }finally{
   fs.writeFileSync(path.join(dir,'browser.json'),JSON.stringify(report,null,2)+'\n');
   await page.close();console.log('Roster',name,report.passed);
 }
}
async function run() {
  const browser = await chromium.launch({ channel: 'msedge', headless: true,
    args: ['--mute-audio', '--no-first-run', '--disable-sync', '--disable-component-update'] });
  try {
    const queue = only ? [only] : groups.slice();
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
