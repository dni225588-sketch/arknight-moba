'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const {chromium}=require('./browser-dependencies.cjs'),root=path.resolve(__dirname,'..'),tag=process.argv[2]||'b3',port=Number(process.argv[3]||19772);
assert(/^b[1-9]\d*$/.test(tag)&&Number.isInteger(port)&&port>=1024&&port<=65535);
const url='http://127.0.0.1:'+port,meta=JSON.parse(fs.readFileSync(path.join(root,'docs/releases/MAP-ART-001-'+tag+'-source.json'))),sha=data=>crypto.createHash('sha256').update(data).digest('hex');
const out=path.join(root,'reports/mapart001/grid-'+tag+'-'+Date.now());fs.mkdirSync(out,{recursive:true});
let browser;
const report={runtimeSHA256:meta.runtimeSHA256,passed:false,variants:{},sourceFilesModified:false};
async function run(){
  browser=await chromium.launch({channel:'msedge',headless:true,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio','--disable-sync','--disable-component-update']});
  const page=await browser.newPage({viewport:{width:1440,height:900}});await page.addInitScript(()=>{localStorage.setItem('ark-scheme-chosen','1');localStorage.setItem('ark_music_v2',JSON.stringify({enabled:false}));});
  await page.route('**/*',route=>{const address=new URL(route.request().url());return address.origin===url||['data:','blob:'].includes(address.protocol)?route.continue():route.abort();});
  const got=page.waitForResponse(resp=>new URL(resp.url()).pathname==='/assets/'+meta.runtime,{timeout:120000});await page.goto(url+'/?expTest=1',{waitUntil:'domcontentloaded',timeout:120000});assert.equal(sha(await(await got).body()),meta.runtimeSHA256);
  await page.waitForFunction(()=>window.__V23?.ready&&!window.__LOAD_UI?.blocking,null,{timeout:90000});await page.locator('#startBtn').click();await page.waitForFunction(()=>window.__DRAFT149S?.visible());await page.evaluate(()=>{__DRAFT149S.openLocal({turnMs:600000});__UI20.set('champion');});
  for(const rule of ['original','max-content','min-content','fixed']){
    const variants=[];
    for(const width of [1280,1440,1920]){
      await page.setViewportSize({width,height:900});await page.evaluate(rule=>{const grid=document.querySelector('#draftGrid149s');grid.style.removeProperty('grid-auto-rows');if(rule!=='original')grid.style.setProperty('grid-auto-rows',rule==='fixed'?'90px':rule,'important');},rule);
      await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
      const entry=await page.evaluate(()=>{const grid=document.querySelector('#draftGrid149s'),cards=[...grid.querySelectorAll('[data-draft-hero149s]')],style=getComputedStyle(grid),rows=new Map();
        for(const card of cards){const bounds=card.getBoundingClientRect();rows.set(bounds.top,Math.max(rows.get(bounds.top)||0,bounds.bottom));}
        const ordered=[...rows].sort((a,b)=>a[0]-b[0]),gaps=ordered.slice(1).map(([top],index)=>top-ordered[index][1]);return{width:innerWidth,gridRows:style.gridTemplateRows,gap:style.rowGap,actualGaps:gaps,cards:cards.length,overflow:style.overflowY,scrollable:grid.scrollHeight>grid.clientHeight};});
      variants.push(entry);
      if(width===1440){const filename='grid-'+rule+'.png';await page.screenshot({path:path.join(out,filename)});}
    }
    report.variants[rule]=variants;
  }
  report.passed=true;
}
run().catch(error=>{report.error=error.stack;process.exitCode=1;console.error(error);}).finally(async()=>{await browser?.close();fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify({out,passed:report.passed,variants:report.variants}));});
