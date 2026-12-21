'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const {chromium}=require('./browser-dependencies.cjs'),root=path.resolve(__dirname,'..'),tag=process.argv[2]||'b1',port=Number(process.argv[3]||19770);
assert(/^b[1-9]\d*$/.test(tag)&&Number.isInteger(port)&&port>=1024&&port<=65535);
const receipt='docs/releases/MAP-ART-001-'+tag+'-source.json',meta=JSON.parse(fs.readFileSync(path.join(root,receipt)));
const out=path.join(root,'reports/mapart001/mobile-'+tag+'-'+Date.now()),url='http://127.0.0.1:'+port,sha=bytes=>crypto.createHash('sha256').update(bytes).digest('hex');
fs.mkdirSync(out,{recursive:true});
const report={schema:1,taskId:'MAP-ART-001',passed:false,source:receipt,runtimeSHA256:meta.runtimeSHA256,environment:'mobile-simulated',harnessSHA256:sha(fs.readFileSync(__filename)),errors:[],shaderErrors:[],limitations:['Touch landscape emulation in desktop Edge. Actual normal menu, entry and game HUD at the blue spawn only. Not physical Android, native shell, performance or all-device acceptance.']};
let browser,page;
async function run(){
  const status=await fetch(url+'/api/status');assert(status.ok,'Start the actual loopback candidate first');
  browser=await chromium.launch({channel:'msedge',headless:true,args:['--mute-audio','--disable-sync','--disable-component-update']});
  const ctx=await browser.newContext({viewport:{width:844,height:390},screen:{width:844,height:390},isMobile:true,hasTouch:true,deviceScaleFactor:2,
    userAgent:'Mozilla/5.0 (Linux; Android 13; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Mobile Safari/537.36',serviceWorkers:'block'});
  await ctx.route('**/*',route=>{const target=new URL(route.request().url());return target.origin===url||['blob:','data:'].includes(target.protocol)?route.continue():route.abort();});
  await ctx.addInitScript(()=>{localStorage.setItem('ark-scheme-chosen','1');localStorage.setItem('ark_music_v2',JSON.stringify({enabled:false}));});
  page=await ctx.newPage();page.on('pageerror',error=>report.errors.push(String(error)));page.on('console',msg=>{if(msg.type()==='error'&&/THREE\.WebGLProgram|GL_INVALID|VALIDATE_STATUS|shader\s+error/i.test(msg.text()))report.shaderErrors.push(msg.text());});
  const runtimeResponse=page.waitForResponse(resp=>new URL(resp.url()).pathname==='/assets/'+meta.runtime,{timeout:120000});
  await page.goto(url+'/?expTest=1',{waitUntil:'domcontentloaded',timeout:120000});const served=await runtimeResponse;assert(served.ok());report.servedRuntimeSHA256=sha(await served.body());assert.equal(report.servedRuntimeSHA256,report.runtimeSHA256);
  await page.waitForFunction(()=>window.__V23?.ready&&!window.__LOAD_UI?.blocking&&window.__SCHEME21,null,{timeout:120000});
  await page.evaluate(()=>__SCHEME21.set('ark'));
  await page.locator('.heroCard').filter({hasText:'维什戴尔'}).first().tap();await page.locator('#draftQuick149s').tap();
  await page.waitForFunction(()=>{const deploy=document.getElementById('matchDeployment');return window.__V23?.test?.match?.()&&(!deploy||deploy.hidden)&&getComputedStyle(document.getElementById('select')).display==='none'&&!window.__LOAD_UI?.blocking&&!window.__PERFORMANCE204_WARMUP?.status?.().active;},null,{timeout:120000});
  await page.waitForTimeout(1200);
  report.viewport=await page.evaluate(()=>({width:innerWidth,height:innerHeight,dpr:devicePixelRatio,maxTouchPoints:navigator.maxTouchPoints,rootClass:document.documentElement.className}));
  assert(report.viewport.maxTouchPoints>0&&report.viewport.width>report.viewport.height);
  const image=await page.screenshot({path:path.join(out,'mobile-landscape.png')});report.image={file:'mobile-landscape.png',bytes:image.length,sha256:sha(image)};
  assert.equal(report.errors.length,0,report.errors.join(';'));assert.equal(report.shaderErrors.length,0,report.shaderErrors.join(';'));report.passed=true;
}
run().catch(async error=>{report.error=error.stack;process.exitCode=1;try{await page?.screenshot({path:path.join(out,'failure.png'),timeout:5000});}catch{}console.error(error);}).finally(async()=>{await browser?.close();fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify({passed:report.passed,out,viewport:report.viewport}));});
