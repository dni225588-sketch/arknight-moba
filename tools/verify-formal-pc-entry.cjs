'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const {chromium}=require('./browser-dependencies.cjs');
const {profile} = require('./formal-release-profile.cjs').locate();
const art=require('../art-source/trio209/metadata.json').heroes[profile.operator];
const {reportDir}=require('./build-formal-pc.cjs');
const W=require('./workflow.cjs');

module.exports=async function verifyEntry(base,m) {
  const browser=await chromium.launch({channel:'msedge',headless:true,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  try{
    const context=await browser.newContext({viewport:{width:1440,height:900}});
    await context.route('**/*',r=>new URL(r.request().url()).origin===base||/^(data|blob):/.test(r.request().url())?r.continue():r.abort());
    await context.addInitScript(()=>localStorage.setItem('ark-scheme-chosen','1'));
    const page=await context.newPage(),errors=[],shots=[];
    page.setDefaultTimeout(90000);page.on('pageerror',x=>errors.push(x.message));
    async function capture(name){const file=path.join(reportDir,name+'.png'),b=await page.screenshot({path:file});shots.push({file,sha256:W.sha(b)});}
    const framed=['2.5.2','2.5.3'].includes(profile.version)?require('./native2520-frame.cjs'):null;
    const fullscreen=framed?{method:'Alt+Enter',events:[],stages:[]}:null;
    let game=page;
    async function enter(diagnostic){
      const request=page.waitForResponse(r=>r.url()===base+'/assets/'+m.runtime&&r.ok(),{timeout:100000});
      const url=base+'/moba_single.html'+(diagnostic?'?expTest=1':'');
      await page.goto(url,{waitUntil:'domcontentloaded',timeout:100000});
      assert.equal(W.sha(await(await request).body()),m.runtimeSHA256);
      if(framed)game=await framed.view(page,base);
      const card=game.locator('.heroCard').filter({has:game.locator('.hcName',{hasText:profile.operatorName})});
      await card.click();
      if(!diagnostic&&framed)await framed.start(page,fullscreen);
      if(!diagnostic)await capture('roster');
      await game.locator('#draftQuick149s').click();
      const deploy=game.locator('#matchDeployment .deployCard.mine[data-hero="'+profile.operator+'"]');
      await deploy.waitFor({state:'visible'});
      if(!diagnostic&&framed)await framed.check(page,fullscreen,'deployment');
      const portrait=await deploy.locator('.deployArt164').evaluate(async i=>{await i.decode();return i.getAttribute('src');});
      assert.equal(portrait,art.pc);
      if(!diagnostic)await capture('deployment');
      await game.locator('#matchDeployment').waitFor({state:'hidden'});
      await game.waitForFunction(key=>!window.__LOAD_UI?.blocking&&window.__SKADI210_CLIENT?.status().hero===key,profile.operator);
      if(!diagnostic&&framed)await framed.check(page,fullscreen,'battle');
      return portrait;
    }
    const portrait=await enter(false);
    const ranks=()=>window.__EXPANSION?.inspect()?.lan?.snapshot?.units?.find(u=>u.id==='local23')?.skillLv;
    await game.waitForFunction(key=>!window.__LOAD_UI?.blocking&&window.__SKADI210_CLIENT?.status().hero===key,profile.operator);
    assert.deepEqual(await game.evaluate(ranks),[0,0,0]);
    await game.waitForFunction(icons=>icons.every(src=>[...document.querySelectorAll('.skillSlot .skillAction img')].some(i=>i.getAttribute('src')===src&&i.naturalWidth>0)),art.icons);
    await game.evaluate(()=>document.activeElement?.blur());await page.keyboard.press('q');
    await game.waitForFunction(()=>window.__EXPANSION.inspect().lan.snapshot.units.find(u=>u.id==='local23')?.skillLv[0]===1);
    const learned=await game.evaluate(ranks);await capture('learned-q');assert.deepEqual(learned,[1,0,0]);assert.deepEqual(errors,[]);
    const activeEquipment=profile.equipmentPanel ? await require('./verify-packaged-equipment.cjs').verifyEquipmentPurchase(game,false,page.keyboard) : null;
    await enter(true);
    await game.evaluate(()=>{
      const match=window.__V23.test.match();
      const player=match.players.find(u=>u.id==='local23');
      player.xp+=14700;match.levelUp(player);window.__V23.test.sync();
    });
    const cooldowns=[];
    const q=game.locator('#combatDock .skillAction').first();
    for(const [i,expected] of [14,12.5,11,9.5,8].entries()){
      const rank=i+1;
      await page.keyboard.press('Control+q');
      await game.waitForFunction(n=>window.__EXPANSION.inspect().lan.snapshot.units.find(u=>u.id==='local23').skillLv[0]===n,rank);
      await page.mouse.move(15,95);
      await q.hover();
      await game.waitForFunction(n=>{
        const tip=document.querySelector('#skillTooltip');
        return !tip.hidden && tip.querySelector('small').innerText.includes('等级 '+n+' / 5');
      },rank);
      const detail=await game.locator('#skillTooltip small').innerText();
      const cd=Number(detail.match(/冷却\s*([\d.]+)\s*秒/)[1]);
      assert.equal(cd,expected,'Packaged Q rank '+rank);
      cooldowns.push(cd);
      if(rank===5)await capture('q-rank-5');
      await game.evaluate(()=>document.activeElement.blur());
    }
    assert.deepEqual(errors,[]);
    return {passed:true,rankTest:'In a second offline match the local QA entry grants XP, then normal Ctrl+Q increases rank.',cooldowns,runtimeSHA256:m.runtimeSHA256,source:'EXE extracted from distribution ZIP',renderer:'Microsoft Edge / SwiftShader',
      ...(fullscreen?{fullscreen}:{}),quickPractice:true,portrait,icons:art.icons,initial:[0,0,0],learned,shots,errors,activeEquipment};
  }finally{await browser.close();}
};
