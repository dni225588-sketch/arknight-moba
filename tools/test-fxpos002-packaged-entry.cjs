'use strict';
const path=require('node:path'), fs=require('node:fs'), assert=require('node:assert/strict');
const {chromium}=require('./browser-dependencies.cjs'),W=require('./workflow.cjs');
const root=path.resolve(__dirname,'..'), c=require('../docs/releases/FX-POS-002-b2-source.json');
const port=Number(process.argv[2]), out=path.join(root,'reports/fx-pos-002/package');
assert(Number.isInteger(port)&&port>=18787&&port<18797,'Expected a native Windows loopback host');
async function run(){
  fs.mkdirSync(out,{recursive:true});
  const url='http://127.0.0.1:'+port+'/moba_single.html', browser=await chromium.launch({channel:'msedge',headless:true,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio']});
  try {
    const page=await browser.newPage({viewport:{width:1440,height:900}});
    const errors=[];page.on('pageerror',e=>errors.push(e.message));
    const js=page.waitForResponse(r=>new URL(r.url()).pathname==='/assets/'+c.runtime && r.ok(),{timeout:100000});
    await page.goto(url,{waitUntil:'domcontentloaded',timeout:100000});
    const runtimeSHA256=W.sha(await (await js).body()); assert.equal(runtimeSHA256,c.runtimeSHA256);
    const scheme=page.locator('#schemePick21 button').first(),card=page.locator('.heroCard').filter({has:page.locator('.hcName',{hasText:'塔露拉'})});
    await card.waitFor({state:'attached',timeout:90000});
    if(await scheme.isVisible())await scheme.click();
    await card.click({timeout:90000});
    await page.waitForFunction(()=>document.getElementById('selDetail')?.textContent.includes('塔露拉'));
    await page.locator('#draftQuick149s').click();
    await page.locator('#matchDeployment .deployCard[data-hero="talulah"].mine').waitFor({state:'visible',timeout:60000});
    await page.locator('#matchDeployment').waitFor({state:'hidden',timeout:90000});
    await page.waitForFunction(()=>!window.__LOAD_UI?.blocking && !!document.querySelector('#talulah202-preview-hud .t202-skill') && document.querySelector('#talulah202-preview-hud').getBoundingClientRect().width>0,null,{timeout:90000});
    const file=path.join(out,'pc-battle.png');await page.screenshot({path:file});
    assert.deepEqual(errors,[]);
    const report={passed:true,platform:'pc',url,runtimeSHA256,source:'Packaged Windows host, unmodified HTTP response',steps:['select Talulah','quick practice','deployment','live skill HUD'],renderer:'Edge headless / SwiftShader',errors,screenshot:{path:path.relative(root,file).replaceAll('\\','/'),sha256:W.fileHash(file)}};
    fs.writeFileSync(path.join(out,'pc-battle.json'),JSON.stringify(report,null,2)+'\n');
    console.log(report);
  } finally {await browser.close();}
}
run().catch(e=>{console.error(e);process.exitCode=1;});
