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
    const framed=!mobile&&['2.5.2','2.5.3'].includes(m.version)?require('./native2520-frame.cjs'):null;
    const game=framed?await framed.view(page,base):page;
    const scheme=game.locator('#schemePick21 button').first();
    if(await scheme.isVisible())await action(scheme);
    await game.waitForFunction(()=>window.__V23?.ready&&window.__DUKE_TRIAL234&&window.__THERESIS_TRIAL&&!window.__LOAD_UI?.blocking);
    const lock=game.locator('#selectCards [data-duke-lock]').first();
    await lock.scrollIntoViewIfNeeded();
    assert.equal((await lock.textContent()).trim(),'通关试炼解锁');
    assert.equal(await lock.evaluate(el=>el.closest('.heroCard').getAttribute('aria-disabled')),'true');
    assert.equal(await game.evaluate(()=>window.__DUKE_TRIAL234.unlocked()),false);
    await capture('locked');

    const bossAccess=async enabled=>{
      await game.waitForFunction(on=>['theresis','duke'].every(key=>{
        const card=document.querySelector('#selectCards [data-'+key+'-lock]')?.closest('.heroCard');
        return card?.getAttribute('aria-disabled')===String(!on);
      }),enabled,{timeout:9000});
      const state=await game.evaluate(()=>({
        access:[window.__THERESIS_TRIAL.unlocked(),window.__DUKE_TRIAL234.unlocked()],
        dev:localStorage.getItem('ark-boss-dev-v1')==='1',
        trials:['ark-theresis-trial-v1','ark-duke234-trial-v1'].map(key=>localStorage.getItem(key))
      }));
      assert.equal(state.dev,enabled);
      assert.deepEqual(state.access,[enabled,enabled]);
      return state.trials;
    };
    const setting=game.locator(mobile?'#mobileSettings152':'#select .settingsToggle21:not(#noticeBtn21)').first();
    const toggle=game.locator('#bossDevToggle236');
    const switchAccess=async enable=>{
      await action(setting);
      await action(game.locator('#settings21 [data-tab21=general]'));
      await toggle.waitFor({state:'visible',timeout:9000});
      assert.equal(await toggle.getAttribute('aria-checked'),String(!enable));
      await action(toggle);
      await game.locator('#bossDevToggle236[aria-checked="'+enable+'"]').waitFor({state:'visible',timeout:9000});
      await toggle.scrollIntoViewIfNeeded();
      if(enable)await capture('dev-on');
      await action(game.locator('#settings21 .st21x').first());
      await game.locator('#settings21').waitFor({state:'hidden',timeout:9000});
      return bossAccess(enable);
    };
    const previous=await bossAccess(false);
    assert.deepEqual(await switchAccess(true),previous);
    await game.locator('#selectCards [data-duke-lock]').first().scrollIntoViewIfNeeded();
    await capture('dev-roster');
    assert.deepEqual(await switchAccess(false),previous);
    report.developerMode={passed:true,default:false,unlocked:['theresis','duke234'],restored:true,trialRecordsUnchanged:true};

    await action(game.locator('.heroCard').filter({has:game.locator('.hcName',{hasText:/^乌尔比安$/})}).first());
    if(framed){
      report.fullscreen={method:'Alt+Enter',events:[],stages:[]};
      await framed.start(page,report.fullscreen);
    }
    await action(game.locator('#dukeTrialEntry234'));
    await game.waitForURL(/dukeTrial234=1/);
    await game.locator('#matchDeployment .deployCard[data-hero="duke234"]').waitFor();
    if(framed)await framed.check(page,report.fullscreen,'deployment');
    await capture('deploy');
    await game.waitForFunction(()=>window.__DUKE_TRIAL234?.state().phase==='playing'&&window.__DUKE_TRIAL234.state().time>1&&!window.__LOAD_UI?.blocking);
    report.battle=await game.evaluate(()=>({state:window.__DUKE_TRIAL234.state(),roster:window.__EXPANSION.inspect().lan.snapshot.roster.map(p=>[p.hero,p.team,p.bot])}));
    assert(report.battle.roster.some(([h,t,bot])=>h==='duke234'&&t==='E'&&bot));
    assert(report.battle.roster.some(([h,t,bot])=>h==='ulpian'&&t==='A'&&!bot));
    if(framed)await framed.check(page,report.fullscreen,'battle');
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
