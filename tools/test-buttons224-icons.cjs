'use strict';
// From repo root: node tools/test-buttons224-icons.cjs u11 [pc-prts]
// UI-224-03. Adapted from tools/test-hall223.cjs. Use the real roster, duel
// deployment and ordinary 5v5 draft controls to verify all seven summoner icons.
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const { chromium } = require(path.resolve(__dirname,'..')+'/tools/browser-dependencies.cjs');
const W = require(path.resolve(__dirname,'..')+'/tools/workflow.cjs');
const root = path.resolve(__dirname,'..');
const [tag, only] = process.argv.slice(2);
const groups = ['pc', 'mobile'].flatMap(device => ['prts', 'industrial', 'champion', 'sanctum'].map(theme => device + '-' + theme));
assert(/^u[1-9]\d*$/.test(tag) && (only === undefined || groups.includes(only)) && process.argv.length <= 4,
  'Usage: node tools/test-buttons224-icons.cjs u11 [pc-prts]');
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
const mapId = 'prts-duel149h', art = 'laterano216', origin = 'https://icons224.invalid';
const map = read(path.join(game, 'lan-config.json')).maps17[mapId].map;
const original = read(path.join(root,'docs/releases/MAP-220-d3-source.json'));
assert.equal(W.sha(JSON.stringify(map)), original.mapArt.duelSHA256);
assert.equal(W.sha(JSON.stringify(map.solids23)), original.mapArt.duelSolidsSHA256);
const output = path.join(root, 'reports/ui221', tag, 'icons');
const harnessSHA256 = W.fileHash(__filename);

const sanctuary='sanctuary-forest-185', toggle='#hallMusic223';
const icons=ctx.meta.summonerIcons;
const names={flash:'闪现',ignite:'引燃',heal:'治疗',ghost:'疾跑',barrier:'屏障',exhaust:'虚弱',smite:'惩戒'};
const keys=Object.keys(names);
const hashes={};
assert(icons,'Missing summonerIcons in source metadata');
for(const key of keys){
  const file=icons[key];
  assert.match(file,/^assets\/[0-9a-f]{64}\.svg$/,key);
  const sha256=W.fileHash(path.join(game,file));
  assert.equal(file,'assets/'+sha256+'.svg');
  assert.equal(ctx.inventory.files[file].sha256,sha256);
  assert.equal(manifest[file.slice(7)].mime,'image/svg+xml');
  hashes[file]=sha256;
}
assert.equal(Object.keys(hashes).length,7,'Summoner icons must be distinct');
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
      if(hashes[file]){
        const sha256=W.sha(body);
        assert.equal(sha256,hashes[file]);
        report.assets[file]={sha256,bytes:body.length,mime:contentType};
      }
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

async function scenario(browser, name){
  const [device,theme]=name.split('-'),mobile=device==='mobile';
  const [width,height]=mobile?(theme==='industrial'?[844,390]:[920,440]):
    theme==='prts'?[1440,900]:theme==='champion'?[1920,1080]:[1280,720];
  const viewport={width,height},group=name;
  const dir=path.join(output,group);
  fs.mkdirSync(dir,{recursive:true});
  const report={schema:1,task:'UI-224',requirement:'UI-224-03',name:group,tag,device,theme,mobile,viewport,
    at:new Date().toISOString(),browser:browser.version(),harnessSHA256,htmlSHA256:ctx.inventory.files['moba_single.html'].sha256,
    fingerprint:ctx.fp,runtimeSHA256:ctx.fp.runtimeSHA256,shots:[],menus:[],summonerIcons:icons,assets:{},media:{},actions:[],views:{},
    method:'Local Edge with routed game assets. Roster skills via PC focus + Enter or simulated touch. Draft via native selects (selectOption). SVG response bytes, decoded images, rendered sizes and screenshots. Host audio muted.',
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
  async function load(id){
    const opts={waitUntil:'domcontentloaded',timeout:70000};
    report.actualHTML=null;report.actualRuntime=null;
    await page.goto(origin+'/?map='+id+'&mapArt184='+art+'&mobile='+Number(mobile),opts);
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
  }
  const pool='#sumPool .sumCard',slots='#sumSlots .sumSlot';
  const draft='#draftLoadout149s .draftSummons149s label';
  const deploy='#matchDeployment .deployCard[data-deploy="local23"] .deploySummons > span';
  const control=(slot)=>'#draftLoadout149s select[data-draft-summon149s="'+slot+'"]';
  async function inspect(label,selectors,wanted){
    await wait(selectors+' img',11000);
    const rows=await page.locator(selectors).evaluateAll(async nodes=>Promise.all(nodes.map(async (node,index)=>{
      const img=node.querySelector('img'),select=node.querySelector('select');
      if(!img)throw new Error('Missing image: '+node.outerHTML.slice(0,180));
      await img.decode();
      const b=img.getBoundingClientRect();
      const style=getComputedStyle(img);
      const text=(node.querySelector('.slName,.scName')?.textContent||select?.selectedOptions[0]?.textContent||node.title||'').trim();
      return {index,text,slot:node.querySelector('.slKey,kbd')?.textContent||null,value:select?.value||null,
        options:select?[...select.options].map(o=>o.value):null,
        src:img.getAttribute('src'),actualSrc:img.currentSrc||img.src,
        decoded:img.isConnected&&img.complete&&img.naturalWidth>0&&img.naturalHeight>0,
        natural:[img.naturalWidth,img.naturalHeight],x:b.left,y:b.top,w:b.width,h:b.height,
        visible:style.visibility!=='hidden'&&style.display!=='none'&&Number(style.opacity)>0&&b.width>0&&b.height>0,
        inside:b.left>=-1&&b.top>=-1&&b.right<=innerWidth+1&&b.bottom<=innerHeight+1,
        hit:node.contains(document.elementFromPoint(b.left+b.width/2,b.top+b.height/2))};
    })));
    report.views[label]=rows;
    assert.equal(rows.length,wanted.length,label);
    const actual=[];
    for(const row of rows){
      const key=keys.find(k=>names[k]===row.text);
      assert(key,label+' unknown label '+row.text);
      row.key=key;actual.push(key);
      assert.equal(row.actualSrc,origin+'/'+icons[key],label+' '+key);
      assert.equal(new URL(row.src,origin+'/').href,row.actualSrc,label);
      assert.equal(report.assets[icons[key]]?.sha256,hashes[icons[key]],label+' resource '+key);
      assert(row.visible&&row.decoded,label+' hidden or undecoded '+JSON.stringify(row));
      if(selectors===slots||selectors===draft)assert.equal(row.slot,'FG'[row.index],label+' keycap');
      if(selectors===draft){
        assert.equal(row.value,key,label+' selected value');
        assert.deepEqual(row.options.slice().sort(),keys.slice().sort(),label+' options');
      }
    }
    if(selectors===pool)assert.deepEqual(actual.slice().sort(),keys.slice().sort(),label);
    else assert.deepEqual(actual,wanted,label);
    return actual;
  }
  async function activate(loc,which){
    await loc.scrollIntoViewIfNeeded();
    if(mobile)await loc.tap();
    else {
      await loc.focus();
      assert(await loc.evaluate(el=>el===document.activeElement),'Cannot focus '+which);
      await loc.press('Enter');
    }
    report.actions.push({which,input:mobile?'tap':'focus + Enter'});
  }
  async function changeMenu(label,wanted){
    if(mobile&&!await page.locator(pool).first().isVisible())await click('#mobileLoadout152');
    await wait(pool,12000);
    await page.waitForTimeout(240);
    const order=await inspect(label+'Pool',pool,keys);
    const before=await inspect(label+'Before',slots,['flash','ignite']);
    await shot(label==='duel'?'01-pool':'04-pool-5v5');
    const current=before.slice();
    for(let i=0;i<2;i++){
      await activate(page.locator(slots).nth(i),label+' slot '+'FG'[i]);
      await page.waitForFunction(i=>document.querySelectorAll('#sumSlots .sumSlot')[i]?.classList.contains('sel'),i,{timeout:3500});
      await activate(page.locator(pool).nth(order.indexOf(wanted[i])),label+' '+wanted[i]);
      current[i]=wanted[i];
      await page.waitForFunction(({i,name})=>document.querySelectorAll('#sumSlots .slName')[i]?.textContent===name,{i,name:names[wanted[i]]},{timeout:4500});
      await inspect(label+'After'+'FG'[i],slots,current);
    }
    await inspect(label+'PoolAfter',pool,keys);
    await shot(label==='duel'?'02-custom':'05-custom-5v5');
    if(mobile&&await page.locator('#mobileDrawerBack152 button').isVisible())await click('#mobileDrawerBack152 button');
  }
  async function chooseDraft(i,key,expected){
    const loc=page.locator(control(i));
    assert(await loc.isEnabled());
    await loc.selectOption({value:key});
    report.actions.push({which:'draft '+'FG'[i]+' '+key,input:'selectOption'});
    await page.waitForFunction(({i,key})=>document.querySelectorAll('#draftLoadout149s select')[i]?.value===key,{i,key},{timeout:4000});
    await inspect('draftAfter'+'FG'[i],draft,expected);
  }
  try{
    console.log('Icons',group);
    await localAssets(page,report);
    await page.addInitScript(t=>{for(const k of ['ark-ui-theme','ark-ui-theme23','ark-ui-theme223'])localStorage.setItem(k,t)},theme);
    await load(mapId);
    const duelPicks=['heal','ghost'];
    await changeMenu('duel',duelPicks);
    await click('#draftQuick149s');await wait('#matchDeployment');
    await page.waitForFunction(()=>[...document.querySelectorAll('#matchDeployment .deployCard img.deployArt164')]
      .filter(e=>e.naturalWidth>0).length===2,null,{timeout:7000});
    assert.equal(await page.locator('#matchDeployment .deployCard').count(),2);
    assert((await page.locator('#matchDeployment').textContent()).includes('天律长廊'));
    await inspect('duelDeployment',deploy,duelPicks);
    await shot('03-deployment');
    await load(sanctuary);
    const draftPicks=['barrier','exhaust'];
    await changeMenu('sanctuary',draftPicks);
    await click('#startBtn');await wait('#draftPanel149s');
    await wait('.draftHero149s:enabled',15000);
    await click('.draftHero149s:enabled');
    await wait(control(0),10000);
    await inspect('draftInitial',draft,draftPicks);
    await shot('06-draft');
    await chooseDraft(0,'smite',['smite','exhaust']);
    await chooseDraft(1,'flash',['smite','flash']);
    await shot('07-draft-custom');
    assert.deepEqual(Object.keys(report.assets).sort(),Object.keys(hashes).sort());
    assert.deepEqual(report.errors,[]);
    report.passed=true;
  }catch(e){
    report.failure=e.stack;console.error(group,e.message.slice(0,420));process.exitCode=1;
    await shot('failure').catch(()=>{});
  }finally{
    fs.writeFileSync(path.join(dir,'browser.json'),JSON.stringify(report,null,2)+'\n');
    await page.close();console.log('Icons',group,report.passed);
  }
  return report.passed;
}

async function run() {
  const jobs=Number(process.env.UI224_JOBS||process.env.UI223_JOBS||2);
  assert(Number.isInteger(jobs)&&jobs>=1&&jobs<=6,'UI224_JOBS must be 1 through 6');
  const browser=await chromium.launch({channel:'msedge',headless:true,
    args:['--mute-audio','--no-first-run','--disable-sync','--disable-component-update']});
  try{
    const queue=only?[only]:groups.slice();
    await Promise.all(Array.from({length:Math.min(queue.length,jobs)},async()=>{
      while(queue.length)await scenario(browser,queue.shift());
    }));
  } finally {await browser.close()}
}
run().catch(e=>{process.exitCode=1;console.error(e.stack)});
