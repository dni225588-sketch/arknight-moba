'use strict';
const fs=require('fs'),{spawn}=require('child_process'),assert=require('node:assert/strict'),{chromium}=require('./browser-dependencies.cjs'),W=require('./workflow.cjs');
const [tag,dev,probe]=process.argv.slice(2),mobile=dev==='mobile',port=19979+Number(mobile),origin='http://127.0.0.1:'+port;
const c=require('../.local/duke234/'+tag+'.json'),m=require('../'+c.source),out='reports/duke234/'+tag+'/'+(probe?'scratch-':'')+'entries-'+dev+'/'+Date.now();
fs.mkdirSync(out,{recursive:true});console.log(out);
const report={tag,dev,probe:!!probe,passed:false,runtimeSHA256:m.runtimeSHA256,checks:[],shots:[],harnessSHA256:W.fileHash(__filename)};
(async()=>{
const child=spawn(process.execPath,['tools/start-duke234.cjs',String(port),tag],{windowsHide:true,stdio:'ignore'});let browser;
try{
 browser=await chromium.launch({headless:true,channel:'msedge',args:['--disable-sync','--mute-audio']});
 for(let k=0;k<100;k++){try{if((await fetch(origin+'/api/status')).ok)break}catch{}await new Promise(r=>setTimeout(r,200))}
 const sizes=mobile?[[940,440],[812,375],[667,375]]:[[1440,900],[1280,720],[1920,1080]];
 const page=await browser.newPage({viewport:{width:sizes[0][0],height:sizes[0][1]},deviceScaleFactor:1,isMobile:mobile,hasTouch:mobile});
 if(probe)await page.route('**/'+m.runtime,async route=>{
  const r=await route.fetch(),s=await r.text(),t=fs.readFileSync('art-source/duke234/trial-client.js','utf8');
  const body=s.slice(0,s.indexOf('function dukeEntry234(){'))+t.slice(t.indexOf('function dukeEntry234(){'),t.indexOf('function dukeStart234(){'))+s.slice(s.indexOf('function dukeStart234(){'));
  await route.fulfill({response:r,body});
 });
 await page.addInitScript(()=>localStorage.setItem('ark-scheme-chosen','1'));
 const digest=page.waitForResponse(r=>r.url().endsWith('/'+m.runtime)&&r.ok(),{timeout:100000}).then(r=>r.body()).then(W.sha);
 await page.goto(origin+'/moba_single.html'+(mobile?'?mobile=1':''),{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.__DUKE_TRIAL234&&!window.__LOAD_UI?.blocking,null,{timeout:80000});
 report.servedSHA256=await digest;if(!probe)assert.equal(report.servedSHA256,m.runtimeSHA256);
 for(const [width,height] of sizes){
  await page.setViewportSize({width,height});
  for(const theme of (width===sizes[0][0]&&!probe?['prts','champion','industrial','sanctum']:['prts'])){
   await page.evaluate(theme=>window.__UI20.set(theme),theme);
   const pair=page.locator('#select .prtsSelectActions button.bossEntry234');
   await pair.last().scrollIntoViewIfNeeded();await page.waitForTimeout(330);
   await pair.evaluateAll(es=>Promise.all(es.map(el=>el.querySelector('img').decode())));
   const info=await pair.evaluateAll(es=>es.map(el=>{
     const img=el.querySelector('img'),b=el.getBoundingClientRect(),a=img.getBoundingClientRect(),t=el.querySelector('b').getBoundingClientRect();
     const inside=r=>r.left>=b.left-1&&r.top>=b.top-1&&r.bottom<=b.bottom+1&&r.right<=b.right+1;
     const hit=r=>el.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2));
     const overlaps=[...el.parentElement.querySelectorAll('button')].filter(other=>{if(other===el)return false;const o=other.getBoundingClientRect();return Math.min(o.right,b.right)-Math.max(o.left,b.left)>1&&Math.min(o.bottom,b.bottom)-Math.max(o.top,b.top)>1}).map(x=>x.id);
     return {id:el.id,label:el.textContent,src:img.getAttribute('src'),b,a,t,hit:hit(a)&&hit(t),fit:inside(a)&&inside(t)&&a.right<=t.left+1&&a.width>=24&&a.height>=22&&img.naturalWidth>0&&b.left>=-1&&b.right<=innerWidth+1,overlaps};
   }));
   report.checks.push({theme,width,height,info});
   assert.equal(info.length,2);const [a,b]=info.map(i=>i.b),clip={x:Math.max(0,a.x-5),y:Math.max(0,a.y-5),width:b.right-a.x+10,height:Math.max(a.height,b.height)+10};
   const file=out+'/'+theme+'-'+width+'.png';await page.screenshot({path:file,clip});
   report.shots.push({path:file,sha256:W.fileHash(file)});
   console.log(width,theme,info.map(i=>[i.hit,i.fit,i.overlaps,i.b.width,i.a.width,i.t.width].join('/')).join(' '));
  }
 }
 for(const {info} of report.checks){assert.notEqual(info[0].src,info[1].src);assert.deepEqual(info.map(i=>i.label),['特雷西斯的试炼','血魔大君的试炼']);for(const i of info)assert(i.fit&&i.hit&&!i.overlaps.length,i.id)}
 report.passed=!probe;
}finally{if(browser)await browser.close();child.kill();fs.writeFileSync(out+'/report.json',JSON.stringify(report,null,2)+'\n')}
})().catch(e=>{console.error(e);process.exitCode=1});
