'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{pathToFileURL}=require('node:url'),{chromium}=require('../../../tools/browser-dependencies.cjs');
const root=path.resolve(__dirname,'../../..'),arg=n=>process.argv.find(x=>x.startsWith('--'+n+'='))?.slice(n.length+3),output=path.resolve(arg('report-dir')||path.join(root,'reports/review203')),guideFile=path.resolve(arg('guide')||path.join(root,'reports/handoff203/灰烬交汇开发与交接指导.html'));fs.mkdirSync(output,{recursive:true});
(async()=>{const browser=await chromium.launch({channel:'msedge',headless:true,args:['--no-first-run','--disable-sync']}),errors=[];const page=await browser.newPage({viewport:{width:1440,height:950}});page.on('pageerror',e=>errors.push(e.message));try{
 await page.goto(pathToFileURL(path.join(__dirname,'index.html')).href);
 await page.evaluate(async()=>{for(const img of document.images)img.loading='eager';await Promise.all([...document.images].map(img=>img.decode()));});
 const imgs=await page.evaluate(()=>[...document.images].map(img=>({src:img.getAttribute('src'),width:img.naturalWidth,height:img.naturalHeight})));
 assert(imgs.length>=23);assert(imgs.every(x=>x.width&&x.height));
 const sliders=page.locator('input[type=range]');assert.equal(await sliders.count(),7);
 await sliders.first().fill('25');await sliders.first().dispatchEvent('input');assert.equal(await page.locator('.compare .after').first().evaluate(e=>e.style.clipPath),'inset(0px 0px 0px 25%)');
 await page.screenshot({path:path.join(output,'review-desktop.png')});
 await page.locator('h2').filter({hasText:'塔露拉技能视觉'}).scrollIntoViewIfNeeded();await page.screenshot({path:path.join(output,'review-native-skills.png')});
 await page.setViewportSize({width:390,height:844});await page.evaluate(()=>scrollTo(0,0));assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));await page.screenshot({path:path.join(output,'review-mobile.png')});
 await page.setViewportSize({width:900,height:1150});await page.goto(pathToFileURL(guideFile).href);await page.evaluate(()=>document.fonts.ready);
 const guide=page.locator('.page');assert.equal(await guide.count(),8);const pages=[];
 for(let i=0;i<8;i++){const box=await guide.nth(i).boundingBox();assert(box.width<=900);assert(box.height<=1056,'handoff page '+(i+1)+' exceeds Letter height');const overflow=await guide.nth(i).evaluate(e=>({horizontal:e.scrollWidth>e.clientWidth,vertical:e.scrollHeight>e.clientHeight+1}));assert(!overflow.horizontal&&!overflow.vertical);await guide.nth(i).screenshot({path:path.join(path.dirname(guideFile),'page-'+(i+1)+'.png')});pages.push({page:i+1,...box,overflow});}
 await page.emulateMedia({media:'print'});const printHeights=await guide.evaluateAll(es=>es.map(e=>e.getBoundingClientRect().height));assert(printHeights.every(h=>h<=1056),'print page overflow '+JSON.stringify(printHeights));
 assert.deepEqual(errors,[]);const report={passed:true,images:imgs,sliders:7,guidePages:pages,printHeights,errors};fs.writeFileSync(path.join(output,'report.json'),JSON.stringify(report,null,2));console.log(JSON.stringify({passed:true,images:imgs.length,sliders:7,guidePages:pages.length}));
}finally{await page.close();await browser.close();}})().catch(e=>{console.error(e.stack);process.exitCode=1;});
