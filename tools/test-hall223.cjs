'use strict';
// node tools/test-hall223.cjs u7 [pc-prts]
// UI-223-01/02. Production menu, actual interactions and HTML audio playback.
// No service, gameplay injection, forced autoplay or manually seeded music preference.
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const { chromium } = require('./browser-dependencies.cjs');
const W = require('./workflow.cjs');
const root = path.resolve(__dirname, '..');
const [tag, only] = process.argv.slice(2);
const groups = ['pc', 'mobile'].flatMap(device => ['prts', 'industrial', 'champion', 'sanctum'].map(theme => device + '-' + theme));
assert(/^u[1-9]\d*$/.test(tag) && (only === undefined || groups.includes(only)) && process.argv.length <= 4,
  'Usage: node tools/test-hall223.cjs u7 [pc-prts]');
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
const mapId = 'prts-duel149h', art = 'laterano216', origin = 'https://hall223.invalid';
const map = read(path.join(game, 'lan-config.json')).maps17[mapId].map;
const original = read(path.join(root,'docs/releases/MAP-220-d3-source.json'));
assert.equal(W.sha(JSON.stringify(map)), original.mapArt.duelSHA256);
assert.equal(W.sha(JSON.stringify(map.solids23)), original.mapArt.duelSolidsSHA256);
const output = path.join(root, 'reports/ui221', tag, 'hall');
const harnessSHA256 = W.fileHash(__filename);

const sanctuary='sanctuary-forest-185', retired='summoners-rift-14-1';
const toggle='#hallMusic223', audio='#hallTrack223';
const mapCard=id=>'#mapPicker17 [data-map17="'+id+'"]';
const expectedMaps=[mapId,sanctuary].sort();

// Serve the local manifest from a reserved origin. HTMLMediaElement often
// requests the tail of an audio file first, so honor byte ranges on media.
async function localAssets(page, report) {
  const top = {'moba_single.html':'text/html;charset=utf-8', 'editor-map.js':'text/javascript', 'assets-manifest.json':'application/json'};
  await page.route('**/*', async route => {
    try {
      const req=route.request(), url=new URL(req.url());
      if(url.origin!==origin)return await route.abort();
      const file=decodeURIComponent(url.pathname.slice(1))||'moba_single.html', key=file.slice(7);
      const contentType=Object.hasOwn(top,file)?top[file]:
        file.startsWith('assets/')&&Object.hasOwn(manifest,key)&&manifest[key].mime;
      if(!contentType){
        if(file.startsWith('api/'))return await route.fulfill({json:{}});
        if(file.startsWith('assets/'))report.errors.push('Missing ' + file);
        return await route.fulfill({status:404,body:''});
      }
      const body=await fs.promises.readFile(path.join(game,file));
      if(file==='assets/'+ctx.meta.runtime)report.actualRuntime=W.sha(body);
      if(file==='moba_single.html')report.actualHTML=W.sha(body);
      if(req.resourceType()==='media'||contentType.startsWith('audio/')){
        const headers={'accept-ranges':'bytes'}, range=req.headers().range;
        const digest=W.sha(body);
        assert.equal(digest,ctx.inventory.files[file].sha256,file);
        report.media[file]={bytes:body.length,sha256:digest,mime:contentType};
        if(range){
          const pair=/^bytes=(\d*)-(\d*)$/.exec(range);
          if(!pair||(!pair[1]&&!pair[2]))return await route.fulfill({status:416,body:''});
          const start=pair[1]?Number(pair[1]):Math.max(0,body.length-Number(pair[2]));
          const end=pair[1]&&pair[2]?Math.min(body.length-1,Number(pair[2])):body.length-1;
          if(start>end)return await route.fulfill({status:416,body:''});
          headers['content-range']='bytes '+start+'-'+end+'/'+body.length;
          return await route.fulfill({status:206,headers,contentType,body:body.subarray(start,end+1)});
        }
        return await route.fulfill({headers,contentType,body});
      }
      await route.fulfill({contentType,body});
    } catch(e) {
      if(!page.isClosed())report.errors.push(e.message);
      await route.abort().catch(()=>{});
    }
  });
}

// Reads only. The browser decodes and runs the real audio element. Edge's
// output is muted at the host boundary, not in the page. Acoustic QA is separate.
function readTrack(el) {
  if(!el)return null;
  const src=el.currentSrc||el.src||'';
  return {audio:el instanceof HTMLAudioElement, connected:el.isConnected, paused:el.paused, ended:el.ended,
    muted:el.muted, volume:el.volume, loop:el.loop, currentTime:el.currentTime, duration:el.duration,
    rate:el.playbackRate, readyState:el.readyState, error:el.error?.code||null,
    source:src.startsWith('data:')?src.split(',',1)[0]+' … '+src.length+' chars':src.slice(0,180)};
}

async function scenario(browser, name, preference=false){
  const [device,theme]=name.split('-'),mobile=device==='mobile';
  const [width,height]=mobile?(theme==='industrial'?[844,390]:[920,440]):
    theme==='prts'?[1440,900]:theme==='champion'?[1920,1080]:[1280,720];
  const viewport={width,height},group=name+(preference?'-preference':'');
  const dir=path.join(output,group);
  fs.mkdirSync(dir,{recursive:true});
  const report={schema:1,task:'UI-223',name:group,tag,device,theme,mobile,viewport,preference,
    at:new Date().toISOString(),browser:browser.version(),harnessSHA256,htmlSHA256:ctx.inventory.files['moba_single.html'].sha256,
    fingerprint:ctx.fp,runtimeSHA256:ctx.fp.runtimeSHA256,shots:[],menus:[],maps:[],music:{},media:{},
    method:'Local Edge with routed assets, real mouse or touch input; host muted. Decoding, media clock and pause checked separately from acoustic quality.',
    visualReview:'pending',errors:[],passed:false};
  const page=await browser.newPage({viewport,isMobile:mobile,hasTouch:mobile,deviceScaleFactor:1,serviceWorkers:'block'});
  page.setDefaultTimeout(18000);
  page.on('pageerror',e=>report.errors.push(e.message));
  const wait=async(selector,timeout=70000)=>page.locator(selector).first().waitFor({state:'visible',timeout});
  const click=async selector=>{
    const el=page.locator(selector).first();
    if(mobile)await el.tap();else await el.click();
  };
  async function shot(file){
    await page.waitForTimeout(180);
    const bytes=await page.screenshot({path:path.join(dir,file+'.png'),timeout:18000});
    report.shots.push({file:file+'.png',sha256:W.sha(bytes)});
  }
  async function load(id,reload=false){
    const opts={waitUntil:'domcontentloaded',timeout:70000};
    report.actualHTML=null;report.actualRuntime=null;
    if(reload)await page.reload(opts);
    else await page.goto(origin+'/?map='+id+'&mapArt184='+art+'&mobile='+Number(mobile),opts);
    await page.waitForFunction(()=>window.__LOAD_UI?.failed||
      document.querySelector('[data-scheme-pick21="ark"]')?.getClientRects().length||
      (window.__V23?.ready&&!window.__LOAD_UI?.blocking),null,{timeout:100000});
    const scheme='[data-scheme-pick21="ark"]';
    if(await page.locator(scheme).isVisible()) {
      const el=page.locator(scheme).first();
      if(mobile)await el.tap({timeout:80000});else await el.click({timeout:80000});
    }
    await page.waitForFunction(()=>window.__LOAD_UI?.failed||(window.__V23?.ready&&!window.__LOAD_UI?.blocking&&
      document.querySelector('#uArt221')?.naturalWidth>0),null,{timeout:105000});
    assert(!await page.evaluate(()=>window.__LOAD_UI?.failed),'Load failed');
    await wait(toggle,18000);await wait('#uInput221',18000);
    assert.equal(report.actualRuntime,report.runtimeSHA256);
    assert.equal(report.actualHTML,report.htmlSHA256);
    // The loader can keep intercepting taps during its final opacity transition.
    await page.waitForFunction(()=>{const b=document.getElementById('hallMusic223'),r=b.getBoundingClientRect();
      return b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
    },null,{timeout:5000});
    await page.waitForTimeout(420);
    const menu=await page.evaluate(()=>{
      const el=document.getElementById('hallMusic223'),b=el.getBoundingClientRect(),studio=window.__STUDIO157.state();
      return {id:studio.map,teamSize:studio.teamSize,theme:window.__UI20.theme,
        mobile:document.documentElement.classList.contains('mobile149o'),
        music:{x:b.left,y:b.top,w:b.width,h:b.height,hit:el.contains(document.elementFromPoint(b.left+b.width/2,b.top+b.height/2)),
          pressed:el.getAttribute('aria-pressed')},heroes:document.querySelectorAll('#selectCards .heroCard').length};
    });
    report.menus.push(menu);
    assert.equal(menu.theme,theme);assert.equal(menu.mobile,mobile);assert.equal(menu.id,id);
    assert.equal(menu.teamSize,id===mapId?1:5);assert(menu.heroes>1);
    const r=menu.music;
    assert(r.hit&&r.w>0&&r.h>0&&r.x>=-1&&r.y>=-1&&r.x+r.w<=width+1&&r.y+r.h<=height+1,JSON.stringify(r));
    assert(['true','false'].includes(r.pressed));
    return r.pressed==='true';
  }
  const enabled=async()=>await page.locator(toggle).getAttribute('aria-pressed')==='true';
  async function setMusic(value){
    if(await enabled()!==value)await click(toggle);
    await page.waitForFunction(on=>document.getElementById('hallMusic223')?.getAttribute('aria-pressed')===String(on),value,{timeout:3000});
  }
  async function playing(label){
    const record=report.music[label]={};
    await page.waitForFunction(()=>{
      const el=document.getElementById('hallTrack223');
      return el instanceof HTMLAudioElement&&!el.paused&&!el.ended&&!el.muted&&el.volume>0&&
        el.loop&&el.readyState>=2&&el.currentSrc&&el.duration>0&&el.currentTime>.05;
    },null,{timeout:12000});
    const track=await page.locator(audio).elementHandle();
    record.first=await track.evaluate(readTrack);
    await page.waitForTimeout(360);
    const last=record.last=await track.evaluate(readTrack);
    assert(await enabled());
    assert(last.audio&&last.connected&&last.loop&&!last.error&&!last.paused&&!last.muted&&last.volume>0&&last.source);
    const advanced=last.currentTime-record.first.currentTime;
    assert(advanced>.08||(advanced<0&&last.duration+advanced>.08),'Audio clock did not advance '+label);
    return track;
  }
  async function quiet(label,handle=null,transition=false){
    const record=report.music[label]={};
    const then=Date.now();
    // Retain the prior element as well, so detaching a playing node cannot
    // make the pause test pass. Allow the one-second fade and scheduling slack.
    await page.waitForFunction(({old,strict})=>{
      const current=document.getElementById('hallTrack223');
      return [old,current].every(el=>!el||el.paused||el.ended||(!strict&&(el.muted||el.volume===0)));
    },{old:handle,strict:transition},{timeout:1800});
    record.waitMs=Date.now()-then;
    await page.waitForTimeout(240);
    record.before=handle?await handle.evaluate(readTrack):null;
    record.current=await page.evaluateHandle(()=>document.getElementById('hallTrack223')).then(async h=>{
      try{return await h.evaluate(readTrack)}finally{await h.dispose()}
    });
    for(const t of [record.before,record.current])if(t)assert(!t.error&&(t.paused||t.ended||(!transition&&(t.muted||t.volume===0))),label+' still playing');
    if(!transition)assert.equal(await enabled(),false);
    if(handle)await handle.dispose();
  }
  async function picker(label,capture=false){
    if(mobile&&!await page.locator(mapCard(mapId)).isVisible())await click('#mobileMap152');
    await wait(mapCard(mapId),12000);await wait(mapCard(sanctuary),12000);
    const cards=await page.locator('#mapPicker17 [data-map17]:visible').evaluateAll(nodes=>nodes.map(n=>{
      const b=n.getBoundingClientRect();
      return {id:n.dataset.map17,title:n.querySelector('b')?.textContent,selected:n.getAttribute('aria-pressed'),
        x:b.left,y:b.top,w:b.width,h:b.height,hit:n.contains(document.elementFromPoint(b.left+b.width/2,b.top+b.height/2))};
    }));
    report.maps.push({label,cards});
    assert.equal(await page.locator('[data-map17="'+retired+'"]:visible').count(),0);
    assert.deepEqual(cards.map(c=>c.id).sort(),expectedMaps);
    assert.equal(cards.filter(c=>c.selected==='true').length,1);
    for(const c of cards)assert(c.w>0&&c.h>0&&c.hit,'Map not actionable '+JSON.stringify(c));
    if(capture)await shot('04-maps');
  }
  async function chooseMap(id){
    await click(mapCard(id));
    await page.waitForFunction(id=>document.querySelector('#mapPicker17 [data-map17="'+id+'"]')?.getAttribute('aria-pressed')==='true',id,{timeout:3500});
    assert.equal(await page.locator('[data-map17="'+retired+'"]:visible').count(),0);
  }
  async function closeMap(){
    if(mobile&&await page.locator('#mobileDrawerBack152 button').isVisible())await click('#mobileDrawerBack152 button');
  }
  try{
    console.log('Start',group);
    await localAssets(page,report);
    await page.addInitScript(t=>{for(const k of ['ark-ui-theme','ark-ui-theme23','ark-ui-theme223'])localStorage.setItem(k,t)},theme);
    const defaultOn=await load(mapId);
    if(preference){
      // Isolated context: use the actual control to establish each preference.
      if(!defaultOn)await setMusic(true);
      await setMusic(false);
      assert.equal(await load(mapId,true),false,'Disabled preference lost');
      await click('#uRole221-0');await quiet('afterReloadOff');
      await shot('01-reload-off');
      await setMusic(true);await (await playing('beforeReloadOn')).dispose();
      assert.equal(await load(mapId,true),true,'Enabled preference lost');
      await click('#uRole221-0');await (await playing('afterReloadOn')).dispose();
      await shot('02-reload-on');
    } else {
      await shot('01-hall');
      await click('#uRole221-0');await setMusic(true);
      const start=await playing('gesture');
      await setMusic(false);await quiet('muted',start);
      await shot('02-music-off');
      await setMusic(true);await (await playing('unmuted')).dispose();
      await shot('03-music-on');
      await picker('duel');
      await chooseMap(sanctuary);
      await picker('selected-sanctuary',true);
      await chooseMap(mapId);await closeMap();
      const input=page.locator('#uInput221');
      await input.fill('维什');
      assert.equal(await page.locator('#selectCards .heroCard:visible').count(),1);
      if(mobile)await click('#selectCards .heroCard:visible');else await input.press('Enter');
      assert.equal(await page.locator('#selDetail .ddName').textContent(),'维什戴尔');
      await click('#uReset221');
      await page.waitForFunction(()=>document.querySelector('#uArt221')?.naturalWidth>0);
      await shot('05-selected');
      const beforeQuick=await playing('beforeQuick');
      await click('#draftQuick149s');await wait('#matchDeployment');
      await quiet('deployment',beforeQuick,true);
      await page.waitForFunction(()=>[...document.querySelectorAll('#matchDeployment .deployCard img.deployArt164')]
        .filter(e=>e.naturalWidth>0).length===2,null,{timeout:5000});
      assert.equal(await page.locator('#matchDeployment .deployCard').count(),2);
      assert((await page.locator('#matchDeployment').textContent()).includes('天律长廊'));
      await shot('06-deployment');
      assert.equal(await load(sanctuary),true);
      await picker('5v5');await chooseMap(sanctuary);await closeMap();
      await shot('07-hall-5v5');
      const beforeDraft=await playing('beforeDraft');
      await click('#startBtn');await wait('#draftPanel149s');
      await quiet('draft',beforeDraft,true);
      await wait('.draftHero149s:enabled',10000);
      await click('.draftHero149s:enabled');
      await page.waitForFunction(()=>window.__DRAFT149S?.music()?.mode==='draft',null,{timeout:16000});
      report.draftTrack=await page.evaluate(()=>window.__DRAFT149S.music().mode);
      await shot('08-draft');
      assert(await page.locator('#draftPanel149s').isVisible());
    }
    assert.deepEqual(report.errors,[]);
    report.passed=true;
  }catch(e){
    report.failure=e.stack;console.error(group,e.message.slice(0,420));process.exitCode=1;
    await shot('failure').catch(()=>{});
    if(await page.locator(audio).count().catch(()=>0))report.failedTrack=await page.locator(audio).first().evaluate(readTrack).catch(()=>null);
  }finally{
    fs.writeFileSync(path.join(dir,'browser.json'),JSON.stringify(report,null,2)+'\n');
    await page.close();console.log('Hall',group,report.passed);
  }
  return report.passed;
}

async function run() {
  const jobs=Number(process.env.UI223_JOBS||process.env.UI221_JOBS||2);
  assert(Number.isInteger(jobs)&&jobs>=1&&jobs<=6,'UI223_JOBS must be 1 through 6');
  const browser=await chromium.launch({channel:'msedge',headless:true,
    args:['--mute-audio','--no-first-run','--disable-sync','--disable-component-update']});
  try{
    const queue=only?[only]:groups.slice();
    const cases=queue.map(name=>({name,preference:false}));
    for(const name of queue.filter(n=>n.endsWith('-prts')))cases.push({name,preference:true});
    await Promise.all(Array.from({length:Math.min(cases.length,jobs)},async()=>{
      while(cases.length){
        const {name,preference}=cases.shift();
        await scenario(browser,name,preference);
      }
    }));
  } finally {await browser.close()}
}
run().catch(e=>{process.exitCode=1;console.error(e.stack)});
