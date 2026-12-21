'use strict';

const assert = require('node:assert/strict');
const cp = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const net = require('node:net');
const {sha} = require('./workflow.cjs');
const {chromium} = require('./browser-dependencies.cjs');
const root = path.resolve(__dirname, '..');
const [gameArg, outArg, mode] = process.argv.slice(2);
const game=path.resolve(root,gameArg), out=path.resolve(root,outArg);
const rayCheck=mode==='--ray';
const fixed=!(mode==='--baseline'||rayCheck);
const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms));
const expected=[[14,13,12,11,10],[12,11,10,9,8],[110,95,80]];
async function observeRayCast(page){
  return page.evaluate(()=>{
    const m=window.__V23.test.match(),p=m.players.find(u=>u.id==='local23');
    const clear=[0,1,2,3,4,5,6,7].map(i=>({x:p.x+2*Math.cos(i*Math.PI/4),z:p.z+2*Math.sin(i*Math.PI/4)})).find(pt=>m.nav.walkClear24(pt.x,pt.z));
    if(!clear)throw Error('No legal tile next to Ray');
    if(!m.intent(p.id,{type:'skill',i:0,p:clear})||!m.intent(p.id,{type:'skill',i:0,p:clear}))throw Error('Ray scout and recall failed');
    const cd=p.skillCd[0];
    for(let i=0;i<310;i++)m.tick(.05);
    window.__V23.test.sync();return cd;
  });
}
async function run(){
  fs.mkdirSync(out,{recursive:true});
  const reservation=net.createServer();await new Promise(ok=>reservation.listen(0,'127.0.0.1',ok));const port=reservation.address().port;
  await new Promise(ok=>reservation.close(ok));
  const env={...process.env,ARK_BIND_HOST:'127.0.0.1',ARK_LAN_LOG:path.join(out,'server.log'),ARK_OPEN_BROWSER:'0'};
  for(const k of ['MAP_STUDIO','UI_SETTINGS','REPLAY','BALANCE_SETTINGS'])env['ARK_'+k+'_DIR']=path.join(out,k);
  const host=cp.spawn(process.execPath,[path.join(game,'lan-server.cjs'),'--port',String(port)],{env,windowsHide:true,stdio:'ignore'});
  let browser,page;
  try {
    const url='http://127.0.0.1:'+port;
    let ready=false;
    for(const end=Date.now()+120000;Date.now()<end;){
      if(host.exitCode!==null)throw Error('Local game host exited '+host.exitCode);
      try{ready=(await fetch(url+'/api/status',{signal:AbortSignal.timeout(1000)})).ok;}catch{}
      if(ready)break;
      await delay(250);
    }
    assert(ready,'Local game host failed to start within 120s');
    browser=await chromium.launch({channel:'msedge',headless:true,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']});
    page=await browser.newPage({viewport:{width:1280,height:800}});
    const html=fs.readFileSync(path.join(game,'moba_single.html'),'utf8');
    const runtime=html.match(/data-runtime-05="(assets\/[^"]+)"/)[1];
    const load=page.waitForResponse(r=>new URL(r.url()).pathname==='/'+runtime,{timeout:120000});
    load.catch(()=>{});
    await page.addInitScript(()=>{localStorage.setItem('ark-scheme-chosen','1');});
    await page.goto(url+'/moba_single.html?expTest=1',{waitUntil:'domcontentloaded'});
    const runtimeSHA256=sha(await(await load).body());assert.equal(runtimeSHA256,sha(fs.readFileSync(path.join(game,runtime))));
    console.log('Client bytes verified');
    const hero=page.locator('.heroCard').filter({has:page.locator('.hcName',{hasText:rayCheck?/^莱伊$/:/^斯卡蒂$/})});await hero.waitFor({state:'attached',timeout:150000});
    const scheme=page.locator('#schemePick21 button').first();if(await scheme.isVisible())await scheme.click();await hero.click();console.log('Roster selection verified');
    await page.locator('#draftQuick149s').click();await page.locator(rayCheck?'#matchDeployment .deployCard.mine[data-hero="ray"]':'#matchDeployment .deployCard.mine[data-hero="skadi"]').waitFor({state:'visible'});
    await page.locator('#matchDeployment').waitFor({state:'hidden',timeout:130000});
    await page.waitForFunction(k=>window.__V23?.test?.match() && window.__SKADI210_CLIENT?.status().hero===k && !window.__LOAD_UI?.blocking,rayCheck?'ray':'skadi'); console.log('Entered the match');
    await page.evaluate(()=>{
      const m=window.__V23.test.match(),p=m.players.find(v=>v.id==='local23'); p.xp+=14700;m.levelUp(p);window.__V23.test.sync();
      document.activeElement?.blur();
    });
    const rows=[], screenshots=[];
    for(let i=0;i<(rayCheck?1:3);i++){
      const action=page.locator('#combatDock .skillAction').nth(i);
      for(let rank=0;rank<=expected[i].length;rank++){
        if(rank){
          await page.keyboard.press('Control+'+['q','e','r'][i]);
          await page.waitForFunction(({i,rank})=>window.__EXPANSION.inspect().lan.snapshot.units.find(v=>v.id==='local23').skillLv[i]===rank,{i,rank},{timeout:7000});
        }
        await action.focus();await page.waitForFunction(()=>!document.querySelector('#skillTooltip').hidden);
        const parts=await page.locator('#skillTooltip').evaluate(el=>({heading:el.querySelector('strong')?.textContent,
          text:el.innerText, small:el.querySelector('small')?.innerText, growth:el.querySelector('[data-skadi-rank]')?.innerText}));
        if(!rayCheck)assert(parts.heading.includes(['猎人的无畏','跃浪击','潮涌悲歌'][i]));assert(parts.small.includes('等级 '+rank+' / '+expected[i].length));
        const displayed=Number(parts.small.match(/冷却\s*([\d.]+)\s*秒/)[1]), actual=expected[i][Math.max(rank-1,0)];
        const row={skill:'QER'[i],rank,displayedCooldown:displayed,expectedBaseCooldown:rayCheck?[14,12.5,11,9.5,8][Math.max(0,rank-1)]:actual,growth:parts.growth};
        if(rayCheck && (rank===1||rank===5)) row.inMatchRecallCooldown=await observeRayCast(page);
        if(fixed){
          assert.equal(displayed,actual,JSON.stringify(row));assert(parts.growth,parts.text);
          if(rank===0)assert(parts.growth.includes('学习后'));
          if(rank>0)assert(parts.growth.includes('当前 '+rank+' 级'));
          if(rank<expected[i].length){const next=expected[i][rank];assert(parts.growth.includes('基础冷却 '+next+' 秒'));}
          else assert(!parts.growth.includes('下一级'));
          if(rank && i===1)assert(parts.growth.includes('每段伤害 '+[35,50,65,80,95][rank-1]+'＋55% 攻击力'));
          if(rank && i===2)assert(parts.growth.includes('护盾 '+[12,16,20][rank-1]+'% 最大生命'));
        }
        if(rank===expected[i].length || rayCheck&&rank===1){
          const file=path.join(out,'rank-'+['q','e','r'][i] + '-' + rank + '.png');
          const bytes=await page.locator('#skillTooltip').screenshot({path:file});
          screenshots.push({path:path.relative(root,file).replaceAll('\\','/'),sha256:sha(bytes)});
        }
        rows.push(row);
      }
    }
    const report={passed:fixed,diagnosticCompleted:true,operator:rayCheck?'ray':'skadi',baselineObservation:!fixed,environment:'desktop Edge / SwiftShader',runtimeSHA256,
      threshold:'Normal Ctrl+Q/E/R learns after deterministic XP grant via levelUp. Player has no equipment or skill haste.',rows,screenshots};
    fs.writeFileSync(path.join(out,'rank-hud.json'),JSON.stringify(report,null,2)+'\n');
    console.log(JSON.stringify(rows));
  }catch(e){if(page){console.error(await page.locator('body').innerText().then(t=>t.slice(0,420)).catch(()=>''));await page.screenshot({path:path.join(out,'failure.png'),timeout:5000}).catch(()=>{});}throw e;}finally{await browser?.close();host.kill();}
}
run().catch(e=>{console.error(e);process.exitCode=1;});
