'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const {createHash} = require('node:crypto');
const {chromium} = require('./browser-dependencies.cjs');

const root = path.resolve(__dirname, '..');
const before = process.argv.includes('--before');
const stage = before ? 'before' : 'after';
const value=(key,fallback)=>process.argv.find(s=>s.startsWith('--'+key+'='))?.slice(key.length+3)||fallback;
const game = path.resolve(root,value('game',before ? '.local/ray211/game' : '.local/equip212/game'));
const dir = path.resolve(root,value('out','reports/equip212/attack'),stage);
const baselineDir=path.resolve(root,value('baseline','reports/equip212/attack/before'));
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const runtime = fs.readFileSync(path.join(game, 'moba_single.html'), 'utf8').match(/data-runtime-05="([^"]+)"/)[1];
const expected = sha(fs.readFileSync(path.join(game, runtime)));
const report = {stage, passed:false, renderer:'Edge / SwiftShader, emulated touch', runtimeSHA256:expected, samples:[]};
fs.mkdirSync(dir, {recursive:true});
const save = () => fs.writeFileSync(path.join(dir, 'result.json'), JSON.stringify(report, null, 2) + '\n');
const mime = {'.js':'text/javascript','.html':'text/html','.json':'application/json','.css':'text/css','.svg':'image/svg+xml','.webp':'image/webp','.png':'image/png','.ogg':'audio/ogg'};
const server = http.createServer((req, res) => {
  const f = path.resolve(game, '.' + decodeURIComponent(new URL(req.url, 'http://localhost').pathname));
  if (!f.startsWith(game + path.sep) || !fs.statSync(f, {throwIfNoEntry:false})?.isFile()) return res.writeHead(404).end();
  res.setHeader('Content-Type', mime[path.extname(f)] || 'application/octet-stream');
  fs.createReadStream(f).on('error', () => res.destroy()).pipe(res);
});

// Inspect painted pixels rather than assuming that the SVG viewport encloses
// symmetrical artwork. The colored ring is outside the two sampling regions.
async function measure(button, png) {
  const icon = button.querySelector('.mobileSvg151'), label = button.querySelector('.mobileLabel149o');
  const rect = button.getBoundingClientRect(), centerX = rect.left + rect.width/2, centerY = rect.top + rect.height/2;
  const visual = icon.firstElementChild.getBBox(), matrix = icon.getScreenCTM();
  const opticalCenter = new DOMPoint(visual.x + visual.width/2, visual.y + visual.height/2).matrixTransform(matrix);
  const img = new Image();
  img.src = 'data:image/png;base64,' + png;
  await img.decode();
  const canvas = document.createElement('canvas');
  canvas.width = img.width; canvas.height = img.height;
  const ctx = canvas.getContext('2d', {willReadFrequently:true});
  ctx.drawImage(img, 0, 0);
  const {data} = ctx.getImageData(0, 0, img.width, img.height);
  const ink = (el, x0, y0, x1, y1) => {
    const color = getComputedStyle(el).color.match(/[\d.]+/g).slice(0, 3).map(Number);
    let left=img.width, right=-1, top=img.height, bottom=-1, count=0;
    for (let y=Math.ceil(y0*img.height); y<y1*img.height; y++) {
      for (let x=Math.ceil(x0*img.width); x<x1*img.width; x++) {
        const i=4*(y*img.width+x);
        if (color.every((v,k) => Math.abs(v-data[i+k])<=47)) {
          left=Math.min(x,left); right=Math.max(x,right); top=Math.min(y,top); bottom=Math.max(y,bottom); count++;
        }
      }
    }
    if (count<8) throw Error('Cannot identify painted mark: '+el.outerHTML.slice(0,160));
    return {left,right,top,bottom,count,color,offsetX:(left+right+1-img.width)/2};
  };
  const sword = ink(icon, .2,.16,.79,.61), text = ink(label,.23,.61,.77,.87);
  const points=[[0,0],[.32,0],[-.32,0],[0,.32],[0,-.32]];
  const hit = points.every(([x,y]) => document.elementFromPoint(centerX+x*rect.width,centerY+y*rect.height)?.closest('button')===button);
  return {button:rect.toJSON(), hit, sword, text, opticalX:opticalCenter.x-centerX,
    groupOffsetY:(sword.top+text.bottom+1-img.height)/2, label:label.textContent, theme:window.__UI20.get?.(),
    swordPath:icon.firstElementChild.getAttribute('d'), stick:document.querySelector('#mobileStick149o').getBoundingClientRect().toJSON()};
}

async function comparison(browser, baseline) {
  const page=await browser.newPage({viewport:{width:540,height:354},deviceScaleFactor:1});
  try {
    const cards=[['before','修正前',baseline],['after','修正后',report]].map(([folder,title,result])=>{
      const row=result.samples.find(s=>s.width===740&&s.theme==='industrial');
      const bytes=fs.readFileSync(path.join(folder==='before'?baselineDir:dir,row.file));
      assert.equal(sha(bytes),row.sha256);
      const caption=row.sword.offsetX===0?'剑图与文字居中':'剑图向左偏 '+Math.abs(row.sword.offsetX)+' px';
      return `<article><h2>${title}</h2><figure><img src="data:image/png;base64,${bytes.toString('base64')}" alt=""></figure><p>${caption}</p></article>`;
    });
    await page.setContent(`<meta charset="utf-8"><style>
      *{box-sizing:border-box}body{margin:0;background:#142126;color:#f4f7ee;font:16px "Microsoft YaHei",sans-serif}
      main{display:flex;gap:12px;margin:16px}article{flex:1;text-align:center;border:1px solid #41504f;background:#1d2b2f}
      h2{font-size:18px;margin:12px auto}figure{position:relative;display:grid;place-items:center;height:197px;margin:0}
      figure::before,figure::after{content:"";position:absolute;left:50%;width:1px;height:12px;background:#c1c9c8}
      figure::before{top:3px}figure::after{bottom:3px}img{width:164px;height:164px;image-rendering:pixelated}
      p{font-size:14px;margin:9px auto 16px}footer{text-align:center;color:#c2ceca;font-size:13px}
    </style><main>${cards.join('')}</main><footer>740 × 360 横屏 · 工业主题 · 对局原图放大 2 倍</footer>`);
    await page.locator('img').evaluateAll(images=>Promise.all(images.map(i=>i.decode())));
    const file=path.join(dir,'../comparison.png'), bytes=await page.screenshot({path:file});
    return {file:path.relative(root,file),sha256:sha(bytes)};
  } finally {
    await page.close();
  }
}

async function main() {
  await new Promise(r => server.listen(0,'127.0.0.1',r));
  let browser;
  try {
    browser = await chromium.launch({channel:'msedge', headless:true, args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
    const page = await browser.newPage({viewport:{width:740,height:360}, isMobile:true, hasTouch:true, deviceScaleFactor:1});
    await page.addInitScript(() => {
      localStorage.setItem('ark-scheme-chosen','1');
      localStorage.setItem('ark_music_v2', JSON.stringify({enabled:false}));
    });
    const served = page.waitForResponse(r => new URL(r.url()).pathname==='/'+runtime, {timeout:120000});
    await page.goto('http://127.0.0.1:'+server.address().port+'/moba_single.html?expTest=1', {waitUntil:'domcontentloaded',timeout:120000});
    assert.equal(sha(await (await served).body()),expected);
    const card = page.locator('.heroCard').filter({has:page.locator('.hcName',{hasText:/^斯卡蒂$/})});
    await card.waitFor({state:'attached',timeout:120000});
    const pick = page.locator('#schemePick21 button').first();
    if (await pick.isVisible()) await pick.tap();
    await card.tap();
    await page.locator('#draftQuick149s').tap();
    await page.locator('#matchDeployment .deployCard.mine[data-hero="skadi"]').waitFor({state:'visible',timeout:120000});
    await page.locator('#matchDeployment').waitFor({state:'hidden',timeout:120000});
    await page.waitForFunction(() => window.__V23?.test.match() && !window.__LOAD_UI?.blocking, null, {timeout:120000});
    await page.evaluate(() => window.__PRESENTATION.test.freeze(true));
    const button = page.locator('#mobileAttack149o');
    for (const [width,height] of [[740,360],[915,430],[1024,480]]) {
      await page.setViewportSize({width,height});
      for (const theme of ['industrial','champion','prts']) {
        await page.evaluate(t => window.__UI20.set(t),theme);
        await button.waitFor({state:'visible'});
        const file=width+'x'+height+'-'+theme+'.png';
        const png=await button.screenshot({path:path.join(dir,file), animations:'disabled'});
        const sample=await button.evaluate(measure,png.toString('base64'));
        Object.assign(sample,{file,width,height,theme,sha256:sha(png)});
        report.samples.push(sample); save();
        assert.equal(sample.label,'攻击');
        assert(sample.hit && Math.abs(sample.button.width-sample.button.height)<.01);
        if (!before) {
          assert(Math.abs(sample.opticalX)<.15 && Math.abs(sample.sword.offsetX)<=1.5,JSON.stringify(sample));
          assert(Math.abs(sample.text.offsetX)<=1.5 && Math.abs(sample.groupOffsetY)<=3,JSON.stringify(sample));
          assert(sample.text.top-sample.sword.bottom>=3);
        }
      }
    }
    if (!before) {
      const baseline=JSON.parse(fs.readFileSync(path.join(baselineDir,'result.json'),'utf8'));
      assert(baseline.passed);
      for (const s of report.samples) {
        const b=baseline.samples.find(i=>i.width===s.width&&i.height===s.height&&i.theme===s.theme);
        assert(b && Math.abs(b.opticalX)>4);
        assert.deepEqual(s.button,b.button);
        assert.deepEqual(s.stick,b.stick);
        assert.equal(s.swordPath,b.swordPath);
        assert.deepEqual(s.sword.color,b.sword.color);
        assert.deepEqual(s.text.color,b.text.color);
      }
      await page.evaluate(() => {
        const sim=window.__V23.test.match(), original=sim.intent;
        window.attackTouch212=[];
        sim.intent=function(player,command) {
          const ok=original.apply(this,arguments);
          if(command.type==='attack') window.attackTouch212.push({player,type:command.type,ok:!!ok});
          return ok;
        };
        window.__V23.test.sync();
      });
      await button.tap();
      await page.waitForFunction(()=>window.attackTouch212?.some(c=>c.player==='local23'&&c.ok),null,{timeout:10000});
      report.attackTap=await page.evaluate(()=>window.attackTouch212);
      report.comparison=await comparison(browser,baseline);
    }
    report.passed=true;
  } catch (e) {
    report.error=e.stack; throw e;
  } finally {
    save(); await browser?.close(); server.closeAllConnections(); server.close();
  }
}
main().catch(e=>{console.error(e);process.exitCode=1;});
