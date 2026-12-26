'use strict';
const fs=require('node:fs'),path=require('node:path');
const crypto=require('node:crypto'),assert=require('node:assert/strict');
const {chromium}=require('./browser-dependencies.cjs');
const art=require('../art-source/skadi210/metadata.json').heroes.skadi;
const repo=path.resolve(__dirname,'..');
const game=path.resolve(repo,process.argv[2]||'.local/skadi210/game');
const evidence=path.resolve(repo,process.argv[3]||'reports/skadi210/presentation');
const devices=(process.argv[4]||'pc,mobile').split(',');
const scope=process.argv[5]||'all';
assert(['all','battle'].includes(scope));
const sha=bytes=>crypto.createHash('sha256').update(bytes).digest('hex');
const html=fs.readFileSync(path.join(game,'moba_single.html'),'utf8');
const runtime=html.match(/data-runtime-05="([^"]+)"/)[1];
const runtimeSHA256=sha(fs.readFileSync(path.join(game,runtime)));
const {spawn}=require('node:child_process');
const net=require('node:net');
const delay=ms=>new Promise(ok=>setTimeout(ok,ms));
async function localServer(){
  const reserve=net.createServer();
  await new Promise(ok=>reserve.listen(0,'127.0.0.1',ok));
  const port=reserve.address().port;
  await new Promise(ok=>reserve.close(ok));
  fs.mkdirSync(evidence,{recursive:true});
  const env={...process.env,ARK_BIND_HOST:'127.0.0.1',ARK_LAN_LOG:path.join(evidence,'lan-service.log')};
  const proc=spawn(process.execPath,[path.join(game,'lan-server.cjs'),'--port',String(port)],{windowsHide:true,env,stdio:'ignore'});
  const base='http://127.0.0.1:'+port;
  for(let i=0;i<100;i++){
    if(proc.exitCode!==null) throw Error('Local game server exited '+proc.exitCode);
    try{if((await fetch(base+'/moba_single.html')).ok)return {base,proc};}catch{}
    await delay(150);
  }
  proc.kill();throw Error('Local game server startup timed out');
}

async function exercise(browser,device,url){
  const dir=path.join(evidence,device), mobile=device==='mobile';
  fs.mkdirSync(dir,{recursive:true});
  const ctx=await browser.newContext({viewport:mobile?{width:915,height:430}:{width:1440,height:900},isMobile:mobile,hasTouch:mobile,deviceScaleFactor:1});
  const allowed=new URL(url).origin;
  await ctx.route('**/*',r=>{const u=new URL(r.request().url());return u.origin===allowed||['blob:','data:'].includes(u.protocol)?r.continue():r.abort();});
  const page=await ctx.newPage(), cdp=await ctx.newCDPSession(page);
  page.setDefaultTimeout(60000);
  await ctx.addInitScript(()=>{localStorage.setItem('ark-scheme-chosen','1');localStorage.setItem('ark_music_v2',JSON.stringify({enabled:false}));});
  const report={device,scope,renderer:'Edge / SwiftShader',isMobileEmulation:mobile,documentSHA256:sha(html),runtime,runtimeSHA256,
    visual:[],voices:[],errors:[],limits:['仅验证浏览器音频播放事件，未实测扬声器。']};
  page.on('pageerror',e=>report.errors.push(e.message));
  const themes=['champion','prts','industrial'];
  const source=mobile?art.mobile:art.pc;
  const card=page.locator('.heroCard').filter({has:page.locator('.hcName',{hasText:'斯卡蒂'})});
  const theme=t=>page.evaluate(t=>window.__UI20.set(t),t);
  async function home(){
    const loaded=page.waitForResponse(r=>new URL(r.url()).pathname==='/'+runtime,{timeout:120000});
    const response=await page.goto(url,{waitUntil:'domcontentloaded',timeout:120000});
    assert.equal(sha(await response.body()),report.documentSHA256);
    assert.equal(sha(await (await loaded).body()),runtimeSHA256);
    await page.waitForFunction(()=>window.__V23?.ready&&window.__SKADI210_PRESENTATION&&!window.__LOAD_UI?.blocking,null,{timeout:120000});
  }
  async function img(node,src){
    await node.evaluate(e=>e.decode());
    const result=await node.evaluate(e=>({src:e.getAttribute('src'),width:e.naturalWidth,height:e.naturalHeight,fit:getComputedStyle(e).objectFit,position:getComputedStyle(e).objectPosition}));
    assert.equal(result.src,src);return result;
  }
  async function capture(node,view,t,data={}){
    const rect=await node.boundingBox();assert(rect&&rect.width>0&&rect.height>0,view);
    const bytes=Buffer.from((await cdp.send('Page.captureScreenshot',{format:'png',captureBeyondViewport:false,
      clip:{x:Math.max(0,rect.x),y:Math.max(0,rect.y),width:rect.width,height:rect.height,scale:1}})).data,'base64');
    const f=path.join(dir,view+'-'+t+'.png');fs.writeFileSync(f,bytes);
    report.visual.push({view,theme:t,file:path.relative(repo,f),sha256:sha(bytes),...data});
  }
  async function captureLockedSeat(seat,t){
    const asset=await img(seat.locator('img').first(),art.avatar);
    // Decoding can finish a frame before the theme change paints the locked portrait.
    const deadline=Date.now()+6500;
    while(Date.now()<deadline){
      await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done))));
      const box=await seat.boundingBox();
      if(!box||box.width<=0||box.height<=0)continue;
      const bytes=Buffer.from((await cdp.send('Page.captureScreenshot',{format:'png',captureBeyondViewport:false,
        clip:{x:Math.max(0,box.x),y:Math.max(0,box.y),width:box.width,height:box.height,scale:1}})).data,'base64');
      const painted=await page.evaluate(async encoded=>{
        const bitmap=await createImageBitmap(await (await fetch('data:image/png;base64,'+encoded)).blob());
        const canvas=document.createElement('canvas');
        canvas.width=bitmap.width;canvas.height=bitmap.height;
        const ctx=canvas.getContext('2d');
        ctx.drawImage(bitmap,0,0);bitmap.close();
        // This interior rectangle covers the head across desktop and compact seats,
        // clear of seat labels, edge trim, and the blue team panel.
        const {data}=ctx.getImageData(1,1,Math.floor(canvas.width*.35)-1,Math.floor(canvas.height*.57)-1);
        let bright=0,dark=0;
        for(let i=0;i<data.length;i+=4){
          const luminance=data[i]*.299+data[i+1]*.587+data[i+2]*.114;
          if(luminance>=145)bright++;
          if(luminance<=65)dark++;
        }
        return {brightFraction:bright/(data.length/4),darkFraction:dark/(data.length/4)};
      },bytes.toString('base64'));
      // Both pale hair and the dark hat are present across this operator in all three interface themes.
      if(painted&&painted.brightFraction>.075&&painted.darkFraction>.075){
        const f=path.join(dir,'bp-seat-'+t+'.png');
        fs.writeFileSync(f,bytes);
        report.visual.push({view:'bp-seat',theme:t,file:path.relative(repo,f),sha256:sha(bytes),...asset,painted});
        return;
      }
    }
    assert.fail('Locked Skadi portrait did not paint in '+device+'/'+t);
  }
  async function captureMinimap(t){
    await page.waitForFunction(()=>window.__TACTICAL163?.state()?.drawn?.some(u=>u.kind==='hero'&&u.hero==='skadi')&&window.__skadiMiniDraws?.length&&!window.__LOAD_UI?.blocking,null,{timeout:120000});
    const {x,y,size}=await page.evaluate(()=>window.__TACTICAL163.state().layout);
    const f=path.join(dir,'minimap-'+t+'.png'),bytes=await page.screenshot({path:f,clip:{x,y,width:size,height:size}});
    const draws=await page.evaluate(()=>window.__skadiMiniDraws);
    assert(draws.some(d=>d.naturalWidth===180&&d.size===(mobile?12:16)));
    report.visual.push({view:'minimap',theme:t,file:path.relative(repo,f),sha256:sha(bytes),draws});
  }
  async function hud(t) {
    const slots=[];
    for(let i=0;i<art.icons.length;i++){
      const nodes=page.locator('button img[src="'+art.icons[i]+'"]');
      let icon;
      for(const node of await nodes.all()) if(await node.isVisible()){icon=node;break;}
      assert(icon,'Visible original skill icon '+i+' in '+device+'/'+t);
      slots.push({...await img(icon,art.icons[i]),rect:await icon.boundingBox()});
    }
    const bounds=page.viewportSize();
    const x=Math.max(0,Math.floor(Math.min(...slots.map(s=>s.rect.x)))-4);
    const y=Math.max(0,Math.floor(Math.min(...slots.map(s=>s.rect.y)))-18);
    const right=Math.min(bounds.width,Math.ceil(Math.max(...slots.map(s=>s.rect.x+s.rect.width)))+4);
    const bottom=Math.min(bounds.height,Math.ceil(Math.max(...slots.map(s=>s.rect.y+s.rect.height)))+24);
    const f=path.join(dir,'hud-'+t+'.png'), bytes=await page.screenshot({path:f,clip:{x,y,width:right-x,height:bottom-y}});
    report.visual.push({view:'hud',theme:t,slots,file:path.relative(repo,f),sha256:sha(bytes)});
    const gameFile=path.join(dir,'battle-'+t+'.png');
    const gameBytes=await page.screenshot({path:gameFile});
    const state=await page.evaluate(async()=>{
      const b=await window.__SKADI210_PRESENTATION.loadModel('skadi210'),walk=await window.__SKADI210_PRESENTATION.loadModel('skadiWalk210');
      return {hero:window.__V23.test.match().players.find(u=>u.id==='local23')?.hero,battleReady:!!b.data.findAnimation('Idle'),walkReady:!!walk.data.findAnimation('Move'),foot:b.bottom,scale:b.scale};
    });
    assert(state.hero==='skadi'&&state.battleReady&&state.walkReady&&state.scale>0);
    report.visual.push({view:'battle',theme:t,...state,file:path.relative(repo,gameFile),sha256:sha(gameBytes)});
  }
  async function draft(){
    await page.locator('#startBtn').click();
    await page.waitForFunction(()=>window.__DRAFT149S?.visible());
    await page.evaluate(()=>window.__DRAFT149S.openLocal({turnMs:300000}));
    for(let turn=0;turn<3;turn++){
      await page.waitForFunction(()=>window.__DRAFT149S.state().turn?.seatId==='local23');
      const pick=await page.evaluate(()=>window.__DRAFT149S.state().available.find(k=>k!=='skadi'));
      await page.locator('#draftGrid149s [data-draft-hero149s="'+pick+'"]').first().click();
      await page.locator('#draftSubmit149s').click();
    }
    await page.waitForFunction(()=>window.__DRAFT149S.state()?.phase==='pick',null,{timeout:120000});
  }
  try{
    if(scope==='all'){
    await home();
    for(const t of themes){
      await theme(t);await card.scrollIntoViewIfNeeded();await card.click();
      await page.waitForFunction(()=>document.querySelector('#selDetail')?.textContent.includes('斯卡蒂')&&!window.__LOAD_UI?.blocking);
      await card.evaluate(e=>e.scrollIntoView({block:'center',behavior:'instant'}));
      const portrait=await img(card.locator('img').first(),art.avatar);
      assert.equal(portrait.width,180);
      await capture(card,'roster',t,portrait);
      const detail=page.locator('#selDetail img.big').first();
      if(await detail.isVisible()) {await detail.scrollIntoViewIfNeeded();await capture(detail,'detail',t,await img(detail,art.avatar));}
    }
    await draft();
    for(let retry=0;!(await page.evaluate(()=>window.__DRAFT149S.state().available.includes('skadi')));retry++){
      assert(retry<3,'AI banned Skadi in four drafts'); await page.evaluate(()=>window.__DRAFT149S.cancel());await draft();
    }
    for(const [index,t] of themes.entries()){
      await theme(t);
      if(index){
        const other=await page.evaluate(()=>window.__DRAFT149S.state().available.find(k=>k!=='skadi'));
        await page.locator('#draftGrid149s [data-draft-hero149s="'+other+'"]').click();
        await page.waitForFunction(k=>window.__DRAFT149S.preview().hero===k,other);
      }
      const before=await page.evaluate(()=>window.__DRAFT149S.voice().played.filter(r=>r.hero==='skadi').length);
      await page.locator('#draftGrid149s [data-draft-hero149s="skadi"]').click();
      await page.waitForFunction(()=>document.querySelector('#draftE2Background149v')?.dataset.hero==='skadi'&&window.__DRAFT149S.preview().hero==='skadi'&&window.__DRAFT149S.preview().active);
      await page.waitForFunction(n=>window.__DRAFT149S.voice().played.filter(r=>r.hero==='skadi').length>n,before);
      const voice=await page.evaluate(()=>window.__DRAFT149S.voice()), plays=voice.played.filter(r=>r.hero==='skadi');
      assert.equal(plays.length,before+1);
      assert(voice.active<=1);
      assert.deepEqual(voice.errors,[]);
      const last=plays.at(-1);
      assert(last.href.endsWith(art.voice)&&last.duration>0);
      report.voices.push({theme:t,activeAtSelection:voice.active,...last});
      const row=await img(page.locator('#draftE2Background149v'),source);
      await capture(page.locator('#draftPanel149s'),'bp',t,row);
    }
    await page.locator('#draftSubmit149s').click();
    const seat=page.locator('[data-draft-seat149s="local23"]');
    for(const t of themes){
      await theme(t);await captureLockedSeat(seat,t);
    }
    await page.evaluate(()=>window.__DRAFT149S.cancel());
    await page.waitForFunction(()=>window.__DRAFT149S.voice().active===0);
    report.voiceActiveAfterExit=await page.evaluate(()=>window.__DRAFT149S.voice().active);
    await home();
    await page.evaluate(()=>window.__INTEGRATED_ONLINE199.setMode('local'));
    await page.locator('#prtsSelectRoom').click();
    await page.locator('#lanHero').selectOption('skadi');
    await page.locator('#lanCreate').click();
    const lobby=page.locator('.roomSeat.mine');
    await lobby.waitFor({state:'visible',timeout:35000});
    for(const t of themes){
      await theme(t);
      await lobby.scrollIntoViewIfNeeded();
      const portrait=lobby.locator('img').first(), data=await img(portrait,art.avatar);
      const rect=await portrait.boundingBox();
      assert(rect && Math.min(rect.height,rect.width)>=(mobile&&t==='champion'?32:12), 'Room seat clips portrait: '+device+'/'+t);
      await capture(lobby,'lobby',t,{...data,rect});
    }
    await Promise.all([
      page.waitForURL(u=>u.pathname==='/moba_single.html'&&!u.search,{waitUntil:'domcontentloaded'}),
      page.locator('#lanLeave').click()
    ]);
    }
    await home();
    await page.evaluate(()=>{
      const draw=CanvasRenderingContext2D.prototype.drawImage;
      window.__skadiMiniDraws=[];
      CanvasRenderingContext2D.prototype.drawImage=function(image,...args){
        if(image instanceof HTMLImageElement&&image.getAttribute('src')===window.__SKADI210_ASSETS.heroes.skadi.avatar&&args.length===4&&args[2]===args[3]&&args[2]<=18&&window.__skadiMiniDraws.length<10){
          window.__skadiMiniDraws.push({naturalWidth:image.naturalWidth,canvas:this.canvas.id,size:args[2]});
        }
        return draw.call(this,image,...args);
      };
      const schedule=window.setTimeout;
      window.setTimeout=function(cb,ms,...args){
        if(ms===7000&&typeof cb==='function'&&cb.toString().includes('el.hidden=true;try{done()}')) {window.__resumeSkadiCountdown=()=>cb(...args);return schedule.call(this,cb,120000,...args);}
        return schedule.call(this,cb,ms,...args);
      };
    });
    await card.click();await page.locator('#draftQuick149s').click();
    const own=page.locator('#matchDeployment .deployCard.mine[data-hero="skadi"]');
    await own.waitFor({state:'visible'});
    for(const t of themes){
      await theme(t); const row=await img(own.locator('.deployArt164'),source);
      await capture(own,'deployment',t,{countdownHeld:true,...row});
    }
    await page.waitForFunction(()=>typeof window.__resumeSkadiCountdown==='function');
    await page.evaluate(()=>window.__resumeSkadiCountdown());
    await own.waitFor({state:'hidden',timeout:45000});
    for(const t of themes){await theme(t);await captureMinimap(t);await hud(t);}
    assert.deepEqual(report.errors,[]);report.passed=true;
  }catch(e){report.error=e.stack;await page.screenshot({path:path.join(dir,'failure.png')}).catch(()=>{});throw e;}
  finally{fs.writeFileSync(path.join(dir,'report.json'),JSON.stringify(report,null,2)+'\n');await ctx.close();}
}
(async()=>{
  const server=await localServer();
  const browser=await chromium.launch({channel:'msedge',headless:true,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio','--disable-sync']});
  try{for(const d of devices)await exercise(browser,d,server.base+'/moba_single.html?expTest=1');}
  finally{await browser.close();server.proc.kill();}
})().catch(e=>{console.error(e);process.exitCode=1;});
