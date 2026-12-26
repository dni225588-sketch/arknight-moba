'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),cp=require('node:child_process'),net=require('node:net');
const S=require('./trio209-product.cjs'),W=require('./workflow.cjs'),{chromium}=require('./browser-dependencies.cjs');
const metadata=require('../art-source/trio209/metadata.json').heroes;
const names={ray:'莱伊',magallan:'麦哲伦',lee:'老鲤'};
async function port(){const s=net.createServer();await new Promise((ok,no)=>s.once('error',no).listen(0,'127.0.0.1',ok));const n=s.address().port;await new Promise(done=>s.close(done));return n;}
async function run(){
  const external=Number(process.argv[2])||0,dev=process.argv.includes('--dev');
  const meta=S.read(dev?'.local/trio209/dev-source.json':S.source),fp=W.fingerprint(meta),published=external>0;
  const out=path.join(S.root,dev?'reports/trio209/dev':S.reports,published?'package':'');
  fs.mkdirSync(out,{recursive:true});
  const address=external||await port(),url='http://127.0.0.1:'+address+'/moba_single.html';
  let host,browser;
  const operators={}; const ref=f=>({path:path.relative(S.root,f).replaceAll('\\','/'),sha256:W.fileHash(f)});
  try{
    if(!external){
      const env={...process.env,ARK_BIND_HOST:'127.0.0.1',ARK_OPEN_BROWSER:'0',ARK_PUBLIC_MODE:'0',ARK_LAN_LOG:path.join(out,'host.log')};
      for(const k of ['MAP_STUDIO','REPLAY','UI_SETTINGS','BALANCE_SETTINGS'])env['ARK_'+k+'_DIR']=path.join(out,'server',k);
      host=cp.spawn(process.execPath,[path.resolve(S.root,meta.game,'lan-server.cjs'),'--port',String(address)],{env,windowsHide:true,stdio:'ignore'});
      for(let i=0;i<80;i++){if(host.exitCode!==null)throw Error('Test host exited '+host.exitCode);try{if((await fetch(url)).ok)break;}catch{}await new Promise(ok=>setTimeout(ok,200));}
    }
    browser=await chromium.launch({channel:'msedge',headless:true,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-first-run']});
    for(const [id,name] of Object.entries(names)){
      const context=await browser.newContext({viewport:{width:1440,height:900}});const p=await context.newPage();
      p.setDefaultTimeout(45000);
      const errors=[];p.on('pageerror',e=>{errors.push(e.message);console.error(id,e.message);});
      try{
        await context.addInitScript(()=>{localStorage.setItem('ark-scheme-chosen','1');localStorage.setItem('ark_music_v2',JSON.stringify({enabled:false}));});
        const rt=p.waitForResponse(r=>new URL(r.url()).pathname==='/assets/'+meta.runtime && r.ok(),{timeout:90000});
        await p.goto(url,{waitUntil:'domcontentloaded',timeout:90000});assert.equal(W.sha(await(await rt).body()),fp.runtimeSHA256);
        const card=p.locator('.heroCard').filter({has:p.locator('.hcName',{hasText:name})});
        await card.waitFor({state:'visible',timeout:90000});const scheme=p.locator('#schemePick21 button').first();if(await scheme.isVisible())await scheme.click();
        await card.click();await p.waitForFunction(n=>document.getElementById('selDetail')?.textContent.includes(n),name);
        const menu=path.join(out,id+'-menu.png');await p.screenshot({path:menu});
        await p.locator('#draftQuick149s').click();
        const deploy=p.locator('#matchDeployment .deployCard.mine[data-hero="'+id+'"]');await deploy.waitFor({state:'visible',timeout:90000});
        const art=await deploy.locator('img.deployArt164').evaluate(async im=>{await im.decode();return {src:new URL(im.src).pathname.slice(1),w:im.naturalWidth,h:im.naturalHeight};});
        assert([metadata[id].pc,metadata[id].mobile].includes(art.src),JSON.stringify(art));
        const dp=path.join(out,id+'-deploy.png');await deploy.screenshot({path:dp});
        await p.locator('#matchDeployment').waitFor({state:'hidden',timeout:90000});
        await p.waitForFunction(icons=>!window.__LOAD_UI?.blocking && icons.every(src=>[...document.querySelectorAll('.skillSlot .skillAction img')].some(im=>im.src.endsWith(src)&&im.naturalWidth>0)),metadata[id].icons,{timeout:65000});
        const slots=await p.locator('.skillSlot').evaluateAll(nodes=>nodes.filter(n=>n.getBoundingClientRect().width>0).map(n=>({name:n.querySelector('.skillName')?.textContent,key:n.querySelector('kbd')?.textContent,icon:n.querySelector('img')?.getAttribute('src')})));
        const shot=path.join(out,id+'-battle.png');await p.screenshot({path:shot});
        assert.deepEqual(errors,[]);operators[id]={enteredBattle:true,art,slots,menu:ref(menu),deployment:ref(dp),screenshot:ref(shot)};
        console.log(id+' menu -> deployment -> live HUD');
      }catch(e){await p.screenshot({path:path.join(out,id+'-failure.png')}).catch(()=>{});throw e;}
      finally{await context.close();}
    }
    const result={schema:1,passed:true,version:meta.version,runtimeSHA256:fp.runtimeSHA256,fingerprint:fp,source:published?'Windows ZIP native host':'source loopback',renderer:'Edge headless SwiftShader',operators};
    fs.writeFileSync(path.join(out,published?'pc-battle.json':'preview-smoke.json'),JSON.stringify(result,null,2)+'\n');
  }finally{if(browser)await browser.close();if(host)host.kill();}
}
run().catch(e=>{console.error(e);process.exitCode=1;});
