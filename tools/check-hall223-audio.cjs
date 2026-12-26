'use strict';
// node tools/check-hall223-audio.cjs u7 [pc-prts]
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
  'Usage: node tools/check-hall223-audio.cjs u7 [pc-prts]');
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
const output = path.join(root, 'reports/ui221', tag, 'sound');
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


// Observe the real post-volume node through a parallel stream. The page keeps
// its existing destination. No test signal, speakers, microphone or network.
async function run(browser,mobile){
 const name=mobile?'mobile-prts':'pc-prts',dir=path.join(output,name);
 fs.mkdirSync(dir,{recursive:true});
 const viewport=mobile?{width:920,height:440}:{width:1440,height:900};
 const page=await browser.newPage({viewport,isMobile:mobile,hasTouch:mobile,deviceScaleFactor:1,serviceWorkers:'block'});
 const r={schema:1,tag,name,viewport,browser:browser.version(),harnessSHA256,fingerprint:ctx.fp,runtimeSHA256:ctx.fp.runtimeSHA256,errors:[],shots:[],media:{},passed:false};
 page.on('pageerror',e=>r.errors.push(e.message));
 await localAssets(page,r);
 await page.addInitScript(()=>{
    const native=AudioNode.prototype.connect;
    AudioNode.prototype.connect=function(...args){
      const result=native.apply(this,args);
      if(this instanceof MediaElementAudioSourceNode && this.mediaElement.id==='hallTrack223' && args[0] instanceof GainNode){
        const stream=this.context.createMediaStreamDestination();
        native.call(args[0],stream);
        window.audioProof223={stream,level:args[0]};
      }
      return result;
    };
    localStorage.setItem('ark-map17','summoners-rift-14-1');
    for(const key of ['ark-layout185-seen','ark-arena160-seen','ark-release28','ark-release23'])localStorage.setItem(key,'1');
 });
 async function shot(file){
   await page.waitForTimeout(350);
   const bytes=await page.screenshot({path:path.join(dir,file)});
   r.shots.push({file,sha256:W.sha(bytes)});
 }
 const click=async q=>{const b=page.locator(q).first();return mobile?b.tap():b.click()};
 try{
    await page.goto(origin+'/?'+(mobile?'':'map='+retired+'&')+'mapArt184=laterano216&mobile='+Number(mobile),{waitUntil:'domcontentloaded',timeout:90000});
    if(!mobile){
      await page.locator('[data-scheme-pick21=ark]').first().waitFor({timeout:80000});
      await shot('00-load.png');
      await page.waitForFunction(()=>!window.__LOAD_UI?.blocking||document.elementFromPoint(innerWidth*.5,innerHeight*.5)?.closest('#schemePick21'),null,{timeout:80000});
      await page.waitForTimeout(600);await shot('01-scheme.png');await click('[data-scheme-pick21=ark]');
    }
    await page.waitForFunction(()=>window.__V23?.ready&&!window.__LOAD_UI?.blocking&&document.getElementById('hallMusic223'),null,{timeout:85000});
    await page.waitForTimeout(880);
    r.fallback=await page.evaluate(()=>{const s=window.__STUDIO157.state();return {map:s.map,catalog:s.catalog.map(a=>a.id),theme:window.__UI20.theme}});
    assert.equal(r.fallback.theme,'prts');assert.equal(r.fallback.map,sanctuary);assert(!r.fallback.catalog.includes(retired));
    assert.equal(r.actualRuntime,ctx.fp.runtimeSHA256);assert.equal(r.actualHTML,ctx.inventory.files['moba_single.html'].sha256);
    await click('#uRole221-0');
    await page.waitForFunction(()=>window.audioProof223?.level.gain.value>.05&&document.getElementById('hallTrack223').currentTime>.3);
    await shot('02-main.png');
    const sample=await page.evaluate(async()=>{
       const el=document.getElementById('hallTrack223'),{stream,level}=window.audioProof223;
       const recorder=new MediaRecorder(stream.stream,{mimeType:'audio/webm;codecs=opus',audioBitsPerSecond:160000});
       const parts=[];
       recorder.ondataavailable=e=>parts.push(e.data);
       const stopped=new Promise(resolve=>recorder.onstop=resolve);
       const start=el.currentTime;
       recorder.start();
       await new Promise(resolve=>setTimeout(resolve,4150));recorder.stop();await stopped;
       const encoded=await new Promise(resolve=>{const r=new FileReader();r.onload=()=>resolve(r.result.split(',')[1]);r.readAsDataURL(new Blob(parts))});
       return {encoded,level:level.gain.value,from:start,to:el.currentTime,duration:el.duration,loop:el.loop,context:level.context.state,source:el.currentSrc,old:window.__PRESENTATION.music().playing,draft:window.__DRAFT149S.music().mode};
    });
    const data=Buffer.from(sample.encoded,'base64');delete sample.encoded;
    fs.writeFileSync(path.join(dir,'main.webm'),data);r.sound={...sample,sha256:W.sha(data),bytes:data.length};
    assert(sample.loop&&sample.duration>159.8&&sample.to>sample.from+3&&!sample.old&&sample.draft!=='draft'&&data.length>12000);
    assert(sample.source.endsWith(ctx.meta.menuSong));
    if(!mobile){
      await page.locator('#hallVolume223').press('ArrowRight');
      await page.waitForTimeout(350);
      r.changed=await page.evaluate(()=>window.audioProof223.level.gain.value);
      assert(r.changed>sample.level);
    }
    await page.evaluate(()=>{const a=document.getElementById('hallTrack223');a.currentTime=a.duration-.63});
    await page.waitForFunction(()=>{const a=document.getElementById('hallTrack223');return !a.paused&&a.currentTime<2&&a.currentTime>.08},null,{timeout:8500});
    r.wrapped=true;
    const pick=mobile?'#mobileTheme152':'#select .themeControl20 select';
    for(const t of ['sanctum','prts']){
      await page.locator(pick).selectOption(t);
      await page.waitForFunction(v=>window.__UI20.theme===v,t);
      await shot('03-'+t+'.png');
    }
    await click('#prtsSelectRoom');await page.waitForTimeout(600);
    await shot('04-rooms.png');
    r.roomOptions=await page.locator('#lanMap17 option').evaluateAll(os=>os.map(o=>o.value));
    assert(!r.roomOptions.includes(retired));assert.deepEqual(r.errors,[]);
    r.passed=true;
 }catch(e){r.failure=e.stack;console.error(e.message.slice(0,320));process.exitCode=1;await shot('failure.png').catch(()=>{})}
 finally{fs.writeFileSync(path.join(dir,'browser.json'),JSON.stringify(r,null,2)+'\n');await page.close();console.log(name,r.passed,r.fallback,r.roomOptions,r.sound?.bytes)}
}
(async()=>{const browser=await chromium.launch({channel:'msedge',headless:true,args:['--mute-audio','--no-first-run','--disable-sync','--disable-component-update']});try{
 for(const mobile of (only?[only.startsWith('mobile')]:[false,true]))await run(browser,mobile);
}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});

