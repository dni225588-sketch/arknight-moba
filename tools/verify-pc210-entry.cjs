'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const {chromium}=require('./browser-dependencies.cjs');
const art=require('../art-source/skadi210/metadata.json').heroes.skadi;
const {reportDir}=require('./build-pc210.cjs');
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
    const request=page.waitForResponse(r=>r.url()===base+'/assets/'+m.runtime&&r.ok(),{timeout:100000});
    await page.goto(base+'/moba_single.html',{waitUntil:'domcontentloaded',timeout:100000});
    assert.equal(W.sha(await(await request).body()),m.runtimeSHA256);
    const card=page.locator('.heroCard').filter({has:page.locator('.hcName',{hasText:/^斯卡蒂$/})});
    await card.click();await capture('roster');
    await page.locator('#draftQuick149s').click();
    const deploy=page.locator('#matchDeployment .deployCard.mine[data-hero="skadi"]');
    await deploy.waitFor({state:'visible'});const portrait=await deploy.locator('.deployArt164').evaluate(async i=>{await i.decode();return i.getAttribute('src');});
    assert.equal(portrait,art.pc);await capture('deployment');
    await page.locator('#matchDeployment').waitFor({state:'hidden'});
    const ranks=()=>window.__EXPANSION?.inspect()?.lan?.snapshot?.units?.find(u=>u.id==='local23')?.skillLv;
    await page.waitForFunction(()=>!window.__LOAD_UI?.blocking&&window.__SKADI210_CLIENT?.status().hero==='skadi');
    assert.deepEqual(await page.evaluate(ranks),[0,0,0]);
    await page.waitForFunction(icons=>icons.every(src=>[...document.querySelectorAll('.skillSlot .skillAction img')].some(i=>i.getAttribute('src')===src&&i.naturalWidth>0)),art.icons);
    await page.evaluate(()=>document.activeElement?.blur());await page.keyboard.press('q');
    await page.waitForFunction(()=>window.__EXPANSION.inspect().lan.snapshot.units.find(u=>u.id==='local23')?.skillLv[0]===1);
    const learned=await page.evaluate(ranks);await capture('learned-q');assert.deepEqual(learned,[1,0,0]);assert.deepEqual(errors,[]);
    return {passed:true,runtimeSHA256:m.runtimeSHA256,source:'EXE extracted from distribution ZIP',renderer:'Microsoft Edge / SwiftShader',
      quickPractice:true,portrait,icons:art.icons,initial:[0,0,0],learned,shots,errors};
  }finally{await browser.close();}
};
