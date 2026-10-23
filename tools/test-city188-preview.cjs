'use strict';
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const {chromium}=require('./browser-dependencies.cjs');
const {defaultDestination,title,requiredSites}=require('./build-city188-preview.cjs');
const root=path.resolve(__dirname,'..'),reportDir=path.join(root,'reports/sanctuary');
const file=process.argv[2]||path.join(defaultDestination,'圣城边界与三路精修_实景对比188.html');
async function decode(page,selector){await page.locator(selector).evaluateAll(async imgs=>Promise.all(imgs.filter(img=>img.hasAttribute('src')).map(img=>img.decode())));}
async function run(){
  assert(fs.existsSync(file),'Preview has not been generated from passed captures: '+file);
  let browser;const errors=[];let tabs,mobileViews;
  try{
    try{os.setPriority(process.pid,os.constants.priority.PRIORITY_BELOW_NORMAL);}catch{}
    browser=await chromium.launch({headless:true,executablePath:'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',args:['--use-angle=swiftshader','--disable-gpu','--num-raster-threads=1','--disable-background-networking']});
    const page=await browser.newPage({viewport:{width:1440,height:1000}});
    page.on('pageerror',e=>errors.push(e.message));
    page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
    await page.goto(pathToFileURL(file).href,{waitUntil:'load'});assert.equal(await page.title(),title);
    await decode(page,'figure img');tabs=await page.locator('#tabs button').count();assert(tabs>=requiredSites.length);
    for(const id of requiredSites)assert.equal(await page.locator('#tabs button[data-site="'+id+'"]').count(),1);
    for(let i=0;i<tabs;i++){
      await page.locator('#tabs button').nth(i).click();
      assert.equal(await page.locator('#tabs button[aria-selected="true"]').count(),1);
      for(const zoom of ['normal','close']){
        await page.locator('#zoom').selectOption(zoom);await decode(page,'#old,#new');
        assert(await page.locator('#oldFigure').isVisible(),'Before comparison must remain available at '+zoom);
        const sources=await page.locator('#old,#new').evaluateAll(imgs=>imgs.map(img=>img.getAttribute('src')));
        assert(sources.every(Boolean));assert.notEqual(sources[0],sources[1]);
      }
    }
    await page.locator('#compare').uncheck();assert(await page.locator('#oldFigure').isHidden());
    assert(await page.locator('#pair').evaluate(e=>e.classList.contains('single')));
    await page.locator('#compare').check();assert(await page.locator('#oldFigure').isVisible());
    await page.locator('#new').click();assert(await page.locator('#lightbox').isVisible());await decode(page,'#lightboxImage');
    const original=await page.locator('#new').getAttribute('src');assert((await page.locator('#lightboxImage').getAttribute('src')).endsWith(original));
    await page.locator('#actualSize').click();assert.equal(await page.locator('#actualSize').getAttribute('aria-pressed'),'true');
    assert(await page.locator('#imageScroll').evaluate(e=>e.classList.contains('actual')));
    await page.keyboard.press('Escape');assert(await page.locator('#lightbox').isHidden());
    await page.locator('[data-full="old"]').click();assert(await page.locator('#lightbox').isVisible());
    await page.locator('#closeLightbox').click();assert(await page.locator('#lightbox').isHidden());
    mobileViews=await page.locator('#mobileSite option').count();assert(mobileViews>0);
    for(let i=0;i<mobileViews;i++){await page.locator('#mobileSite').selectOption(String(i));await decode(page,'#mobile,#mobileOld');}
    await decode(page,'#overview,#overviewOld');
    assert((await page.locator('body').innerText()).includes('不能据此宣称真机帧率'));
    const packaged=await page.evaluate(()=>data.packaged);
    if(packaged){
      assert((await page.locator('body').innerText()).includes('已完成打包'));
      const links=await page.locator('#packages a').evaluateAll(as=>as.map(a=>a.href));
      assert.equal(links.length,2);assert(links.some(h=>h.endsWith('.apk'))&&links.some(h=>h.endsWith('.zip')));
    }else assert((await page.locator('body').innerText()).includes('尚未打包'));
    await page.locator('#tabs button').first().click();await page.locator('#zoom').selectOption('normal');await decode(page,'#old,#new');
    fs.mkdirSync(reportDir,{recursive:true});await page.screenshot({path:path.join(reportDir,'city188-preview-desktop.png')});
    await page.setViewportSize({width:440,height:900});assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'Mobile page overflows horizontally');
    await page.screenshot({path:path.join(reportDir,'city188-preview-mobile.png')});
    await page.locator('#new').click();assert(await page.locator('#lightbox').isVisible());await decode(page,'#lightboxImage');
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'Mobile original-image dialog overflows page');
    await page.locator('#closeLightbox').click();assert.deepEqual(errors,[]);
  }finally{await browser?.close();}
  const report={passed:true,file,tabs,mobileViews,normalAndCloseComparison:true,originalImageDialog:true,mobileOverflow:false,
    allImagesDecoded:true,browserClosed:true,foregroundUsed:false,hardwareFPSBenchmark:false};
  fs.writeFileSync(path.join(reportDir,'city188-preview-ui.json'),JSON.stringify(report,null,2)+'\n');return report;
}
if(require.main===module)run().then(result=>console.log(JSON.stringify(result,null,2))).catch(e=>{console.error(e);process.exitCode=1;});
module.exports={run};
