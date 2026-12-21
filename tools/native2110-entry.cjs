'use strict';
// Supplemental normal flow on shipped files only, without duel shortcuts or save injection.
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const W=require('./workflow.cjs');
const {chromium}=require('./browser-dependencies.cjs');
const root=path.resolve(__dirname,'..');

async function trial(context,base,m,output,mobile){
  const page=await context.newPage(),shots=[],errors=[],missing=[];
  const report={version:m.version,runtimeSHA256:m.runtimeSHA256,fingerprint:W.fingerprint(m),
    passed:false,actualAndroidDeviceTested:false,environment:mobile?'Edge touch simulation using the signed APK shell and assets':'Edge over the host from the ZIP executable',shots,errors,missing};
  page.setDefaultTimeout(100000);
  page.on('pageerror',e=>errors.push(e.message));
  page.on('response',r=>{
    if(r.url().startsWith(base+'/')&&r.url().includes('/assets/')&&r.status()>=400)missing.push(r.url());
  });
  const action=async locator=>{
    await locator.scrollIntoViewIfNeeded();
    await locator[mobile?'tap':'click']();
  };
  async function capture(step){
    const file=path.join(output,'trial-'+step+'.png');
    const bytes=await page.screenshot({path:file,timeout:20000});
    shots.push({path:path.relative(root,file).split(path.sep).join('/'),sha256:W.sha(bytes)});
  }
  try{
    if(mobile){
      await page.goto(base+'/shell/index.html',{waitUntil:'domcontentloaded'});
      await page.locator('.device').filter({hasText:'v'+m.version}).waitFor();
    }
    const runtime=page.waitForResponse(r=>r.url().endsWith('/'+m.runtime)&&r.ok());
    if(mobile)await action(page.getByRole('link',{name:/离线作战/}));
    else await page.goto(base+'/moba_single.html',{waitUntil:'domcontentloaded'});
    assert.equal(W.sha(await(await runtime).body()),m.runtimeSHA256);
    const scheme=page.locator('#schemePick21 button').first();
    if(await scheme.isVisible())await action(scheme);
    await page.waitForFunction(()=>window.__DUKE_TRIAL234&&!window.__LOAD_UI?.blocking);
    const lock=page.locator('#selectCards [data-duke-lock]').first();
    await lock.scrollIntoViewIfNeeded();
    assert.equal((await lock.textContent()).trim(),'通关试炼解锁');
    assert.equal(await lock.evaluate(el=>el.closest('.heroCard').getAttribute('aria-disabled')),'true');
    assert.equal(await page.evaluate(()=>window.__DUKE_TRIAL234.unlocked()),false);
    await capture('locked');
    await action(page.locator('.heroCard').filter({has:page.locator('.hcName',{hasText:/^乌尔比安$/})}).first());
    await action(page.locator('#dukeTrialEntry234'));
    await page.waitForURL(/dukeTrial234=1/);
    await page.locator('#matchDeployment .deployCard[data-hero="duke234"]').waitFor();
    await capture('deploy');
    await page.waitForFunction(()=>window.__DUKE_TRIAL234?.state().phase==='playing'&&window.__DUKE_TRIAL234.state().time>1&&!window.__LOAD_UI?.blocking);
    report.battle=await page.evaluate(()=>({state:window.__DUKE_TRIAL234.state(),roster:window.__EXPANSION.inspect().lan.snapshot.roster.map(p=>[p.hero,p.team,p.bot])}));
    assert(report.battle.roster.some(([h,t,bot])=>h==='duke234'&&t==='E'&&bot));
    assert(report.battle.roster.some(([h,t,bot])=>h==='ulpian'&&t==='A'&&!bot));
    await capture('battle');
    assert.deepEqual(errors,[]);assert.deepEqual(missing,[]);report.passed=true;
    return report;
  }catch(e){
    report.failure=String(e.stack).slice(0,1024);
    await capture('failure').catch(()=>{});
    throw e;
  }finally{
    fs.writeFileSync(path.join(output,'trial-entry.json'),JSON.stringify(report,null,2)+'\n');
    await page.close();
  }
}

async function desktop(base,m,output) {
  const browser=await chromium.launch({channel:'msedge',headless:true,args:['--mute-audio','--disable-sync','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  try {
    const context=await browser.newContext({viewport:{width:1440,height:900}});
    await context.route('**/*',r=>new URL(r.request().url()).origin===base||/^(data|blob):/.test(r.request().url())?r.continue():r.abort());
    await context.addInitScript(()=>localStorage.setItem('ark-scheme-chosen','1'));
    return await trial(context,base,m,output,false);
  } finally {await browser.close();}
}
module.exports={desktop,trial};
