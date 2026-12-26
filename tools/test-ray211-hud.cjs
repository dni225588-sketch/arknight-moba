'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const {sha} = require('./workflow.cjs');
const {chromium} = require('./browser-dependencies.cjs');
const root = path.resolve(__dirname, '..');
const [gameArg, outArg, device] = process.argv.slice(2);
assert(['pc','mobile'].includes(device));
const game = path.resolve(root, gameArg), out = path.resolve(root, outArg);
const mobile = device === 'mobile';
const themes = ['champion','prts','industrial'];
const cooldowns = [14,12.5,11,9.5,8];
const types = {html:'text/html', js:'text/javascript', css:'text/css', json:'application/json', png:'image/png', webp:'image/webp', wav:'audio/wav'};
const server = http.createServer((req,res) => {
  const file = path.resolve(game, '.' + decodeURIComponent(new URL(req.url, 'http://localhost').pathname));
  if (!file.startsWith(game+path.sep) || !fs.statSync(file,{throwIfNoEntry:false})?.isFile()) {
    res.writeHead(404).end(); return;
  }
  res.writeHead(200,{'content-type':types[path.extname(file).slice(1)] || 'application/octet-stream'});
  fs.createReadStream(file).pipe(res);
});

async function exercise() {
  fs.mkdirSync(out,{recursive:true});
  await new Promise(resolve => server.listen(0,'127.0.0.1',resolve));
  const host='http://127.0.0.1:'+server.address().port;
  const browser=await chromium.launch({channel:'msedge',headless:true,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']});
  const viewport=mobile?{width:915,height:430}:{width:1280,height:800};
  const page=await browser.newPage({viewport,isMobile:mobile,hasTouch:mobile});
  const html=fs.readFileSync(path.join(game,'moba_single.html'),'utf8');
  const runtime=html.match(/data-runtime-05="(assets\/[^"]+)"/)[1];
  const r={passed:false,device,renderer:'Edge / SwiftShader',runtimeSHA256:sha(fs.readFileSync(path.join(game,runtime))),viewport,rows:[],screenshots:[],errors:[]};
  page.setDefaultTimeout(90000);
  page.on('pageerror',e=>r.errors.push(e.message));
  const skill=page.locator(mobile?'#mobileSkill0':'#combatDock .skillAction').first();
  const tip=page.locator('#skillTooltip');
  async function capture(locator,surface,theme,rank) {
    const f=path.join(out,surface+'-'+theme+'-'+rank+'.png');
    const bytes=await locator.screenshot({path:f,timeout:30000});
    const bounds=await locator.boundingBox();
    const full=f.replace(/\.png$/,'-screen.png');
    const screen=await page.screenshot({path:full,timeout:30000});
    r.screenshots.push({theme,rank,surface,file:path.relative(root,f).replaceAll('\\','/'),sha256:sha(bytes),
      bounds,full:{file:path.relative(root,full).replaceAll('\\','/'),sha256:sha(screen)}});
  }
  async function setTheme(theme) {
    await page.evaluate(async t=>{window.__UI20.set(t);await new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(ok)));},theme);
  }
  async function desktopValue(rank) {
    await page.mouse.move(15,95);
    await skill.hover();
    await page.waitForFunction(rank=>{const e=document.querySelector('#skillTooltip');return e && !e.hidden &&
      e.textContent.includes('巡哨伙伴') && e.textContent.includes('等级 '+rank+' / 5');},rank);
    const text=await tip.locator('small').innerText();
    return Number(text.match(/冷却\s*([\d.]+)\s*秒/)[1]);
  }
  async function recall() {
    return page.evaluate(()=>{
      const m=window.__V23.test.match(),p=m.players.find(u=>u.id==='local23');
      const point=Array.from({length:8},(_,i)=>({x:p.x+2*Math.cos(i*Math.PI/4),z:p.z+2*Math.sin(i*Math.PI/4)})).find(pt=>m.nav.walkClear24(pt.x,pt.z));
      if(!point || !m.intent(p.id,{type:'skill',i:0,p:point}) || p.skillCd[0]!==0 ||
         !m.intent(p.id,{type:'skill',i:0,p:point})) throw Error('Ray deploy or recall failed');
      window.__V23.test.sync();
      return {actual:p.skillCd[0],haste:p.haste};
    });
  }
  async function elapse() {
    await page.evaluate(()=>{
      const m=window.__V23.test.match();
      for(let i=0;i<320;i++) m.tick(.05);
      window.__V23.test.sync();
    });
  }
  try {
    await page.addInitScript(()=>localStorage.setItem('ark-scheme-chosen','1'));
    const response=page.waitForResponse(res=>new URL(res.url()).pathname==='/'+runtime);
    await page.goto(host+'/moba_single.html?expTest=1',{waitUntil:'domcontentloaded'});
    assert.equal(sha(await(await response).body()),r.runtimeSHA256);
    const card=page.locator('.heroCard').filter({has:page.locator('.hcName',{hasText:/^莱伊$/})});
    await card.waitFor({state:'attached'});
    const pick=page.locator('#schemePick21 button').first();
    if(await pick.isVisible()) await pick.click();
    if(mobile) await card.tap(); else await card.click();
    if(mobile) {
      for(const theme of themes) {
        await setTheme(theme);
        await page.locator('#mobileDetails152').tap();
        const desc=page.locator('#selDetail').getByText(/冷却14\/12.5\/11\/9.5\/8秒/).last();
        await desc.scrollIntoViewIfNeeded();
        assert((await desc.innerText()).includes('召回'));
        await capture(desc,'skill-description',theme,0);
        await page.locator('#mobileDetailClose152').tap();
      }
    }
    await page.locator('#draftQuick149s').click();
    await page.locator('#matchDeployment .deployCard.mine[data-hero="ray"]').waitFor({state:'visible'});
    await page.locator('#matchDeployment').waitFor({state:'hidden'});
    await page.waitForFunction(()=>window.__V23?.test.match() && !window.__LOAD_UI?.blocking && window.__SKADI210_CLIENT?.status().hero==='ray');
    await page.evaluate(()=>{
      const m=window.__V23.test.match(),p=m.players.find(u=>u.id==='local23');
      window.__PRESENTATION.test.freeze(true);
      m.ai=()=>{};m.wave=1e8;p.xp+=14700;m.levelUp(p);window.__V23.test.sync();document.activeElement?.blur();
    });
    for (let rank=0; rank<=5; rank++) {
      if(rank) {
        if(mobile) await page.locator('#mobileLearn0').tap(); else await page.keyboard.press('Control+q');
      }
      await page.waitForFunction(n=>window.__EXPANSION.inspect().lan.snapshot.units.find(u=>u.id==='local23').skillLv[0]===n,rank);
      const base=cooldowns[Math.max(0,rank-1)],row={rank,base};
      if(!mobile) {row.displayedCooldown=await desktopValue(rank);assert.equal(row.displayedCooldown,base);}
      if(rank) {
        const cast=await recall(); assert.equal(cast.actual,base);Object.assign(row,cast);
        if(mobile) {
          const cd=skill.locator('.mobileCd149o');
          const formatted=base>=10?String(Math.ceil(base)):base.toFixed(1);
          await page.waitForFunction(t=>document.querySelector('#mobileSkill0 .mobileCd149o')?.textContent===t,formatted,{timeout:12000});
          row.liveCounter=await cd.innerText();
        }
      }
      if(!rank&&mobile) assert(await skill.evaluate(el=>el.classList.contains('unlearned149o')));
      if(rank===5) {
        for(const theme of themes) {
          await setTheme(theme);
          if(!mobile) {assert.equal(await desktopValue(rank),base);await capture(tip,'tooltip',theme,rank);}
          else await capture(skill,'cooldown',theme,rank);
        }
      }
      r.rows.push(row);
      if(rank) await elapse();
    }
    await page.evaluate(()=>{
      const m=window.__V23.test.match(),p=m.players.find(u=>u.id==='local23');
      if(!m.intent(p.id,{type:'recall'}))throw Error('Unable to recall to shop');
      for(let i=0;i<230;i++)m.tick(.05);
      if(!m.events.some(e=>e.type==='recallComplete'&&e.from===p.id))throw Error('Recall to shop interrupted');
      p.gold+=2000;
      if(!m.intent(p.id,{type:'buy',id:'arena_2020'}))throw Error('Normal shop purchase failed');
      window.__V23.test.sync();
    });
    const h=await recall();
    assert.equal(h.haste,10);assert.equal(h.actual,8*100/110);
    if(!mobile){
      h.displayed=await desktopValue(5);
      h.snapshotHaste=await page.evaluate(()=>window.__EXPANSION.inspect().lan.snapshot.units.find(u=>u.id==='local23').haste);
      assert.equal(h.displayed,Number(h.actual.toFixed(1)),JSON.stringify(h));
    }
    r.equipped=h;
    assert.deepEqual(r.errors,[]);
    r.passed=true;
  } catch(e) {
    r.failure=String(e.stack);
    r.visibleDiagnostic=await page.evaluate(()=>({tooltip:document.querySelector('#skillTooltip')?.innerText,
      hidden:document.querySelector('#skillTooltip')?.hidden,focus:document.activeElement?.outerHTML.slice(0,150)})).catch(()=>null);
    await page.screenshot({path:path.join(out,'failure.png'),timeout:5000}).catch(()=>{});
    throw e;
  } finally {
    fs.writeFileSync(path.join(out,'rank-hud.json'),JSON.stringify(r,null,2)+'\n');
    await browser.close(); server.close();
  }
}
exercise().catch(e=>{console.error(e.stack);server.close();process.exitCode=1;});
