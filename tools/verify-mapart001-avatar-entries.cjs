'use strict';
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const assert = require('node:assert/strict');
const {chromium} = require('./browser-dependencies.cjs');
const root = path.resolve(__dirname, '..');
const [tag = 'b3', port = '19772', scope = 'all'] = process.argv.slice(2);
assert(['all','minimap'].includes(scope));
assert(/^b[1-9]\d*$/.test(tag) && /^\d{4,5}$/.test(port));
const meta = require('../docs/releases/MAP-ART-001-'+tag+'-source.json');
const base = 'http://127.0.0.1:'+port;
const out = path.join(root,'reports/mapart001/avatar-entries-'+tag+'-'+Date.now());
const digest = data => crypto.createHash('sha256').update(data).digest('hex');
const report = {passed:false, profile:'desktop', runtimeSHA256:meta.runtimeSHA256, menu:[], network:'localhost only'};
fs.mkdirSync(out,{recursive:true});
let browser, page;

async function capture(label, element) {
  const file = label+'.png';
  const data = await element.screenshot({path:path.join(out,file), timeout:10000});
  return {file,sha256:digest(data)};
}

async function run() {
  browser = await chromium.launch({channel:'msedge',headless:true,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio','--disable-sync']});
  const context = await browser.newContext({viewport:{width:1440,height:900}});
  await context.route('**/*', route => {
    const u = new URL(route.request().url());
    return u.origin===base || ['blob:','data:'].includes(u.protocol) ? route.continue() : route.abort();
  });
  await context.routeWebSocket('**/*', socket => {
    const u = new URL(socket.url());
    if (u.hostname==='127.0.0.1' && u.port===port) socket.connectToServer();
    else socket.close();
  });
  await context.addInitScript(() => {
    localStorage.setItem('ark-scheme-chosen','1');
    localStorage.setItem('ark_music_v2',JSON.stringify({enabled:false}));
    localStorage.setItem('ark-theresis-trial-v1',JSON.stringify({version:1,unlocked:true}));
  });
  page = await context.newPage();
  const got = page.waitForResponse(r => new URL(r.url()).pathname==='/assets/'+meta.runtime,{timeout:120000});
  await page.goto(base+'/?expTest=1',{waitUntil:'domcontentloaded',timeout:120000});
  assert.equal(digest(await (await got).body()),meta.runtimeSHA256);
  await page.waitForFunction(() => window.__V23?.ready && !window.__LOAD_UI?.blocking,null,{timeout:90000});
  for (const key of (scope==='minimap' ? ['mlynar'] : ['exusiai','mon3tr','mlynar','wang','dionysus','kaltsit','theresis'])) {
    const card = page.locator('#selectCards .heroCard').filter({has:page.locator('img[data-portrait19="'+key+'"]')});
    await card.click();
    const details = page.locator('#selDetail');
    const images = await page.evaluate(async key => {
      const stats = async selector => {
        const img = document.querySelector(selector);
        if (!img) return null;
        await img.decode();
        const box=img.getBoundingClientRect(), frame=img.parentElement.getBoundingClientRect();
        return {src:img.getAttribute('src'),natural:[img.naturalWidth,img.naturalHeight],box:[box.width,box.height],
          frame:[frame.width,frame.height],fit:getComputedStyle(img).objectFit};
      };
      return {card:await stats('#selectCards img[data-portrait19="'+key+'"]'),detail:await stats('#selDetail img.big')};
    },key);
    for (const img of [images.card,images.detail]) {
      assert(img && img.box.every(v=>v>0) && img.natural.join(',')==='180,180', 'Missing native avatar for '+key);
      assert(img.box[0]<=img.frame[0]*1.05 && img.box[1]<=img.frame[1]*1.05, 'Avatar overflows its frame for '+key);
    }
    assert.equal(images.card.src, images.detail.src);
    report.menu.push({key,...images,cardImage:await capture('card-'+key,card),
      detailImage:await capture('detail-'+key,details.locator('img.big').first())});
  }
  if (scope==='all') {
    await page.locator('#prtsSelectRoom').click();
    await page.locator('#lanPanel').waitFor({state:'visible'});
    report.lobby = {image:await capture('lobby-entry',page), images:await page.locator('#lanPanel img').evaluateAll(nodes=>nodes.map(n=>({src:n.getAttribute('src'),alt:n.alt}))),
      scope:'Initial lobby screen; no public connection or room creation.'};
    await page.reload({waitUntil:'domcontentloaded',timeout:120000});
    await page.waitForFunction(() => window.__V23?.ready && !window.__LOAD_UI?.blocking,null,{timeout:90000});
  }
  await page.locator('#selectCards .heroCard').filter({has:page.locator('img[data-portrait19="mlynar"]')}).click();
  const native = report.menu.find(row=>row.key==='mlynar').card.src;
  await page.evaluate(src => {
    const original = CanvasRenderingContext2D.prototype.drawImage;
    window.__mapArtMiniAvatarDraws = [];
    CanvasRenderingContext2D.prototype.drawImage = function(image, ...args) {
      if (image instanceof HTMLImageElement && image.getAttribute('src')===src && args.length===4 &&
          args[2]===args[3] && args[2]<=18 && window.__mapArtMiniAvatarDraws.length<20) {
        window.__mapArtMiniAvatarDraws.push({size:[image.naturalWidth,image.naturalHeight],canvas:this.canvas.id,args});
      }
      return original.call(this,image,...args);
    };
  },native);
  await page.locator('#draftQuick149s').click();
  await page.waitForFunction(() => {
    const deploy=document.getElementById('matchDeployment');
    return window.__V23?.test?.match?.() && (!deploy || deploy.hidden) &&
      getComputedStyle(document.getElementById('select')).display==='none' &&
      !window.__LOAD_UI?.blocking && !window.__PERFORMANCE204_WARMUP?.status?.().active;
  },null,{timeout:120000});
  await page.evaluate(()=>{window.__mapArtMiniAvatarDraws.length=0;});
  await page.waitForFunction(() => window.__TACTICAL163?.state().drawn.some(u=>u.kind==='hero'&&u.hero==='mlynar') &&
    window.__mapArtMiniAvatarDraws.length>0 && !window.__LOAD_UI?.blocking,null,{timeout:120000});
  const data = await page.evaluate(()=>{const {x,y,size}=window.__TACTICAL163.state().layout;return {x,y,size,draws:window.__mapArtMiniAvatarDraws};});
  const shot=await page.screenshot({path:path.join(out,'minimap.png'),clip:{x:data.x,y:data.y,width:data.size,height:data.size}});
  report.minimap={key:'mlynar',native,...data,image:{file:'minimap.png',sha256:digest(shot)}};
  assert(data.draws.some(d=>d.size.join(',')==='180,180' && d.args[2]===16));
  report.passed=true;
}
run().catch(async error=>{report.error=error.stack;process.exitCode=1;console.error(error);})
  .finally(async()=>{await browser?.close();fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify({out,passed:report.passed}));});
