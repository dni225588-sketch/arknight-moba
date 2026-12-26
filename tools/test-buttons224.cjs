'use strict';
// node tools/test-buttons224.cjs u11 [pc-prts]
// UI-224-01/02. Test real controls and record their post-volume Web Audio bus.
// No service, gameplay injection, forced autoplay or manually seeded music preference.
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const { chromium } = require('./browser-dependencies.cjs');
const W = require('./workflow.cjs');
const root = path.resolve(__dirname, '..');
const [tag, only] = process.argv.slice(2);
const groups = ['pc', 'mobile'].flatMap(device => ['prts'].map(theme => device + '-' + theme));
assert(/^u[1-9]\d*$/.test(tag) && (only === undefined || groups.includes(only)) && process.argv.length <= 4,
  'Usage: node tools/test-buttons224.cjs u11 [pc-prts]');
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
const mapId = 'prts-duel149h', art = 'laterano216', origin = 'https://buttons224.invalid';
const map = read(path.join(game, 'lan-config.json')).maps17[mapId].map;
const original = read(path.join(root,'docs/releases/MAP-220-d3-source.json'));
assert.equal(W.sha(JSON.stringify(map)), original.mapArt.duelSHA256);
assert.equal(W.sha(JSON.stringify(map.solids23)), original.mapArt.duelSolidsSHA256);
const output = path.join(root, 'reports/ui221', tag, 'buttons');
const harnessSHA256 = W.fileHash(__filename);

const sanctuary='sanctuary-forest-185', retired='summoners-rift-14-1';
const toggle='#hallMusic223', audio='#hallTrack223';
const mapCard=id=>'#mapPicker17 [data-map17="'+id+'"]';
const expectedMaps=[mapId,sanctuary].sort();

// Serve the local manifest from a reserved origin. HTMLMediaElement often
// requests the tail of an audio file first, so honor byte ranges on media.
async function localAssets(page, report) {
  const top = {'PRTS地图编辑器.html':'text/html;charset=utf-8','moba_single.html':'text/html;charset=utf-8', 'editor-map.js':'text/javascript', 'assets-manifest.json':'application/json'};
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
      if(file==='PRTS地图编辑器.html')report.actualEditor=W.sha(body);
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


async function run(browser,mobile){
 const name=mobile?'mobile-prts':'pc-prts',dir=path.join(output,name);
 fs.mkdirSync(dir,{recursive:true});
 const viewport=mobile?{width:920,height:440}:{width:1440,height:900};
 const page=await browser.newPage({viewport,isMobile:mobile,hasTouch:mobile,deviceScaleFactor:1,serviceWorkers:'block'});
 const r={schema:1,tag,name,viewport,browser:browser.version(),harnessSHA256,fingerprint:ctx.fp,runtimeSHA256:ctx.fp.runtimeSHA256,errors:[],shots:[],actions:[],media:{},passed:false};
 page.setDefaultTimeout(12000);
 page.on('pageerror',e=>r.errors.push(e.message));
 await localAssets(page,r);
 // Tap the actual cue gain node once. No artificial sound source or system audio.
 await page.addInitScript(()=>{
   const native=AudioNode.prototype.connect;
   AudioNode.prototype.connect=function(...args){
     const result=native.apply(this,args);
     if(this instanceof AudioBufferSourceNode&&args[0] instanceof GainNode&&this.buffer&&
       this.buffer.numberOfChannels===1&&[55,94,118,153,236,150,164].includes(Math.round(this.buffer.duration*1000))&&!window.buttonBus){
        const dest=this.context.createMediaStreamDestination();native.call(args[0],dest);
        window.buttonBus={dest,level:args[0],parts:[]};
     }
     return result;
   };
   for(const key of ['ark-layout185-seen','ark-arena160-seen','ark-release28','ark-release23'])localStorage.setItem(key,'1');
 });
 const state=()=>page.evaluate(()=>window.__BUTTONS224.state());
 const q=s=>page.locator(s).first();
 const pause=ms=>page.waitForTimeout(ms);
 async function shot(file){
    await pause(170);
    const bytes=await page.screenshot({path:path.join(dir,file)});
    r.shots.push({file,sha256:W.sha(bytes)});
 }
 async function hit(s,expected=1,how='tap',value){
   const b=q(s);await b.waitFor({state:'visible'});const before=await state();
   if(how==='enter')await b.press('Enter');
   else if(how==='key')await b.press(value);
   else if(how==='choose')await b.selectOption(value);
   else if(mobile)await b.tap();else await b.click();
   await pause(95);const after=await state();
   r.actions.push({s,how,value,expected,before,after});
   assert.equal(after.count-before.count,expected,s+' '+how+' cues');
   assert(!after.failure,s+' audio error');return after;
 }
 const open=mobile?'#mobileSettings152':'#select .settingsToggle21',close='#settings21 .st21x';
 const row='#buttonRow224',slider='#buttonLevel224',sound='#buttonSound224';
 const scheme='[data-scheme-pick21=ark]',theme=mobile?'#mobileTheme152':'#select .themeControl20 select';
 async function load(map=mapId){
   await page.goto(origin+'/?map='+map+'&mapArt184=laterano216&mobile='+Number(mobile),{waitUntil:'domcontentloaded',timeout:90000});
   await page.waitForFunction(()=>window.__LOAD_UI?.failed||document.querySelector('[data-scheme-pick21=ark]')?.getClientRects().length||(window.__V23?.ready&&!window.__LOAD_UI?.blocking),null,{timeout:95000});
   if(await q(scheme).isVisible())await hit(scheme,(await state()).enabled?1:0);
   await page.waitForFunction(()=>window.__V23?.ready&&!window.__LOAD_UI?.blocking&&document.querySelector('#uArt221')?.naturalWidth>0&&document.getElementById('hallMusic223'),null,{timeout:90000});
   await pause(740);
   assert.equal(r.actualRuntime,ctx.fp.runtimeSHA256);assert.equal(r.actualHTML,ctx.inventory.files['moba_single.html'].sha256);
 }
 try{
   await load();
   await hit('#uRole221-0');
   await page.waitForFunction(()=>window.buttonBus?.level.gain.value>0&&document.getElementById('hallTrack223').currentTime>.07);
   await page.evaluate(()=>{
     const a=window.buttonBus,rec=a.rec=new MediaRecorder(a.dest.stream,{mimeType:'audio/webm;codecs=opus',audioBitsPerSecond:160000});
     rec.ondataavailable=e=>a.parts.push(e.data);rec.start();
   });
   await pause(260);
   await hit(open);await pause(230);await hit('#settings21 [data-tab21=general]');await pause(240);
   await hit(close);await pause(240);
   if(mobile)await hit('#mobileMap152');
   await hit(mapCard(sanctuary));await pause(230);
   await hit(mapCard(mapId));await pause(220);
   if(mobile&&await q('#mobileDrawerBack152 button').isVisible())await hit('#mobileDrawerBack152 button');
   await hit('#uRole221-0',1,mobile?'tap':'enter');await pause(310);
   await hit('#uInput221',0);await q('#uInput221').fill('维什');
   await hit(mobile?'#selectCards .heroCard:visible':'#uInput221',1,mobile?'tap':'enter');
   await pause(320);
   await hit('#uReset221');
   await pause(460);
   const sample=await page.evaluate(async()=>{
     const a=window.buttonBus;await new Promise(ok=>{a.rec.onstop=ok;a.rec.stop()});
     const blob=new Blob(a.parts),buf=await a.level.context.decodeAudioData(await blob.arrayBuffer());
     const x=buf.getChannelData(0);let peak=0,energy=0;
     for(const v of x){peak=Math.max(peak,Math.abs(v));energy+=v*v}
     const url=await new Promise(ok=>{const f=new FileReader();f.onload=()=>ok(f.result);f.readAsDataURL(blob)});
     return {encoded:url.split(',')[1],duration:buf.duration,peak,rms:Math.sqrt(energy/x.length),gain:a.level.gain.value};
   });
   const bytes=Buffer.from(sample.encoded,'base64');delete sample.encoded;
   fs.writeFileSync(path.join(dir,'buttons.webm'),bytes);
   r.sound={...sample,sha256:W.sha(bytes),bytes:bytes.length};
   assert(sample.peak>.03&&sample.peak<.95&&sample.rms>.001);
   for(const t of ['prts','industrial','champion','sanctum']){
     if(t!=='prts')await hit(theme,1,'choose',t);
     await hit(open,1,mobile?'tap':'enter');await q(row).scrollIntoViewIfNeeded();
     await pause(100);
     const boxes=await q(row).evaluate(el=>[...el.querySelectorAll('label,input,output')].map(b=>{
       const r=b.getBoundingClientRect(),front=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);
       return {id:b.id||'title',x:r.x,y:r.y,w:r.width,h:r.height,inside:r.x>=0&&r.right<=innerWidth&&r.y>=0&&r.bottom<=innerHeight,hit:b.contains(front)};
     }));
     (r.settings??={})[t]=boxes;
     await shot(t+'.png');assert(boxes.length===4&&boxes.every(b=>b.inside&&b.hit),t+' sound control not visible');
     assert(boxes[1].x+boxes[1].w<=boxes[2].x&&boxes[2].x+boxes[2].w<=boxes[3].x);
     await hit(sound,0,mobile?'tap':'key','Space');
     assert.equal((await state()).enabled,false);
     assert(await q(slider).isDisabled());
     await hit(close,0);
     await hit(open,0);await hit(sound,1,mobile?'tap':'key','Space');
     await hit(close);
   }
   await hit(theme,1,'choose','prts');
   await hit(open);
   const adjusted=mobile?await hit(slider):await hit(slider,1,'key','ArrowRight');
   assert.notEqual(adjusted.level,55);
   await hit('#buttonRow224 label',0);
   assert.equal((await state()).enabled,false);
   assert(await page.evaluate(()=>!document.getElementById('hallTrack223').paused));
   await load(sanctuary);
   assert.equal((await state()).enabled,false);assert.equal((await state()).level,adjusted.level);
   await hit(open,0);await hit(sound);await hit(close);
   await hit('#startBtn',0);await q('.draftHero149s:enabled').waitFor({timeout:40000});
   await hit('.draftHero149s:enabled',0);
   await hit('#draftAudio149s');await hit('#draftAudio149s');await pause(460);
   r.cleanup=await state();assert.equal(r.cleanup.active,0);assert(!r.cleanup.failure);
   await shot('draft.png');
   await page.goto(origin+'/PRTS地图编辑器.html',{waitUntil:'domcontentloaded',timeout:50000});
   assert.equal(r.actualEditor,info.critical['PRTS地图编辑器.html']);
   await hit('#fit');await hit('[data-tool="wall"]');await hit('[data-tool="select"]');
   await pause(400);r.editor=await state();assert.equal(r.editor.active,0);
   assert.deepEqual(r.errors,[]);r.passed=true;
 }catch(e){r.failure=e.stack;console.error(e.message.slice(0,370));process.exitCode=1;await shot('failure.png').catch(()=>{})}
 finally{fs.writeFileSync(path.join(dir,'browser.json'),JSON.stringify(r,null,2)+'\n');await page.close();console.log(name,r.passed,r.actions.length,r.sound?.peak)}
}
(async()=>{const browser=await chromium.launch({channel:'msedge',headless:true,args:['--mute-audio','--no-first-run','--disable-sync','--disable-component-update']});try{
 await Promise.all((only?[only.startsWith('mobile')]:[false,true]).map(m=>run(browser,m)));
}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});

