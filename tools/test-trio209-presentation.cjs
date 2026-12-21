'use strict';
const fs = require('node:fs'), path = require('node:path'), http = require('node:http');
const assert = require('node:assert/strict'), crypto = require('node:crypto');
const {chromium} = require('./browser-dependencies.cjs');
const repo = path.resolve(__dirname,'..'), game=path.resolve(repo,process.argv[2]||'.local/trio209/game');
const reportDir=path.resolve(repo,process.argv[3]||'reports/trio209/presentation');
const devices=(process.argv[4]||'pc,mobile').split(',');
const stage=process.argv[5]||'all';
const ids=['ray','magallan','lee'], themeList=['champion','prts','industrial'];
const names={ray:'莱伊',magallan:'麦哲伦',lee:'老鲤'}, expected=require('../art-source/trio209/metadata.json');
const hash=data=>crypto.createHash('sha256').update(data).digest('hex');
const mime={js:'text/javascript',html:'text/html',json:'application/json',png:'image/png',svg:'image/svg+xml',webp:'image/webp',wav:'audio/wav',ogg:'audio/ogg',mp3:'audio/mpeg'};
const runtime=fs.readdirSync(path.join(game,'assets')).find(x=>/^trio209-[a-f\d]{16}\.js$/.test(x));
assert(runtime);const runtimeSHA256=hash(fs.readFileSync(path.join(game,'assets',runtime)));
const documentSHA256=hash(fs.readFileSync(path.join(game,'moba_single.html')));
const server=http.createServer((req,res)=>{
  const url=new URL(req.url,'http://localhost');
  const f=path.resolve(game,'.'+decodeURIComponent(url.pathname));
  if(!f.startsWith(game+path.sep)||!fs.existsSync(f)||!fs.statSync(f).isFile()){res.writeHead(404);res.end();return;}
  res.writeHead(200,{'Content-Type':mime[path.extname(f).slice(1)]||'application/octet-stream'});
  fs.createReadStream(f).pipe(res);
});

async function run(browser,mobile,url) {
  const device=mobile?'mobile':'pc', dest=path.join(reportDir,device);
  fs.mkdirSync(dest,{recursive:true});
  const c=await browser.newContext({viewport:mobile?{width:915,height:430}:{width:1440,height:900},
    deviceScaleFactor:1,isMobile:mobile,hasTouch:mobile});
  await c.addInitScript(()=>{localStorage.setItem('ark-scheme-chosen','1');
    localStorage.setItem('ark_music_v2',JSON.stringify({enabled:false}));});
  const page=await c.newPage(), cdp=await c.newCDPSession(page), errors=[];
  page.setDefaultTimeout(90000);
  page.on('pageerror',e=>errors.push(e.message));
  const report={runtime,runtimeSHA256,documentSHA256,device,renderer:'Microsoft Edge / SwiftShader',
    visual:[],voices:[],errors,limitations:['Mobile is touch emulation. Browser playback events verify decoded sound reached the playing graph, not physical speaker output.']};
  async function home() {
    const next=page.waitForResponse(r=>new URL(r.url()).pathname==='/assets/'+runtime,{timeout:120000});
    const entry=await page.goto(url,{waitUntil:'domcontentloaded',timeout:120000});
    assert.equal(hash(await entry.body()),documentSHA256);
    assert.equal(hash(await (await next).body()),runtimeSHA256);
    await page.waitForFunction(()=>window.__V23?.ready && window.__TRIO209_PRESENTATION && !window.__LOAD_UI?.blocking,null,{timeout:90000});
  }
  async function theme(name){await page.evaluate(n=>window.__UI20.set(n),name);}
  async function shot(locator,name,entry){const f=path.join(dest,name+'.png');
    const rect=await locator.boundingBox();
    assert(rect && rect.width>0 && rect.height>0, 'Visible capture region: '+name);
    const {data}=await cdp.send('Page.captureScreenshot',{format:'png',captureBeyondViewport:false,
      clip:{x:Math.max(0,rect.x),y:Math.max(0,rect.y),width:rect.width,height:rect.height,scale:1}});
    const bytes=Buffer.from(data,'base64');fs.writeFileSync(f,bytes);
    report.visual.push({...entry,file:path.relative(repo,f),sha256:hash(bytes)});}
  function card(k){return page.locator('.heroCard').filter({has:page.locator('.hcName',{hasText:names[k]})});}
  try{
    if (stage!=='deployment') {
      await home();
      for (const th of themeList){
        await theme(th);
        for (const k of ids) {
          const item=card(k);await item.scrollIntoViewIfNeeded();await item.click();
          await page.waitForFunction(n=>document.querySelector('#selDetail')?.textContent.includes(n)&&!window.__LOAD_UI?.blocking,names[k]);
          const im=item.locator('img').first();
          const result=await im.evaluate(async e=>{await e.decode();return{src:e.getAttribute('src'),fit:getComputedStyle(e).objectFit,natural:e.naturalWidth,transform:getComputedStyle(e).transform};});
          assert.equal(result.src,expected.heroes[k].avatar);assert.equal(result.natural,180);
          await item.evaluate(node=>node.scrollIntoView({block:'center',inline:'nearest',behavior:'instant'}));
          const cardRect = await item.boundingBox();
          const nameRect = await item.locator('.hcName').boundingBox();
          assert(cardRect && nameRect && nameRect.y + nameRect.height <= cardRect.y + cardRect.height + 1,
            'Roster card clips its operator name: '+th+'/'+k);
          const avatarShot=path.join(dest,'avatar-'+th+'-'+k+'.png');
          const avatarBytes=await item.screenshot({path:avatarShot,timeout:15000});
          report.visual.push({view:'menu',key:k,theme:th,...result,cardRect,file:path.relative(repo,avatarShot),sha256:hash(avatarBytes)});
          if (stage==='avatar' && k==='lee') await page.screenshot({path:path.join(dest,'overview-'+th+'.png')});
          const detail = page.locator('#selDetail img.big').first();
          if (await detail.isVisible()) {
            await detail.scrollIntoViewIfNeeded();
            assert.equal(await detail.getAttribute('src'), result.src);
            await shot(detail,'detail-'+th+'-'+k,{view:'detail',key:k,theme:th,...result});
          }
        }
      }
      async function draft(){
        await page.locator('#startBtn').click();
        await page.waitForFunction(()=>window.__DRAFT149S?.visible());
        // The real draft, with a longer human turn to capture nine views.
        await page.evaluate(()=>window.__DRAFT149S.openLocal({turnMs:300000}));
        for (let n=0;n<3;n++) {
          await page.waitForFunction(()=>window.__DRAFT149S.state().turn?.seatId==='local23',null,{timeout:30000});
          const choice=await page.evaluate(ids=>window.__DRAFT149S.state().available.find(k=>!ids.includes(k)),ids);
          await page.locator('#draftGrid149s [data-draft-hero149s="'+choice+'"]').click();
          await page.locator('#draftSubmit149s').click();
        }
        await page.waitForFunction(()=>window.__DRAFT149S.state()?.phase==='pick',null,{timeout:120000});
      }
      if (stage!=='avatar') {
        await draft();
        for (const k of ids) {
          const button=page.locator('#draftGrid149s [data-draft-hero149s="'+k+'"]');
          for (let retry=0; !(await page.evaluate(()=>window.__DRAFT149S.state().available)).includes(k); retry++) {
            assert(retry<3,'Repeated AI bans of '+k);
            await page.evaluate(()=>window.__DRAFT149S.cancel());await draft();
          }
          await button.scrollIntoViewIfNeeded();await button.click();
          await page.waitForFunction(k=>document.querySelector('#draftE2Background149v')?.dataset.hero===k&&
            window.__DRAFT149S.preview().hero===k&&window.__DRAFT149S.preview().active,k,{timeout:45000});
          await page.waitForFunction(k=>window.__DRAFT149S.voice().played.some(r=>r.hero===k),k,{timeout:15000});
          const voice=await page.evaluate(k=>window.__DRAFT149S.voice().played.filter(r=>r.hero===k),k);
          assert(voice.some(x=>x.href.endsWith(expected.heroes[k].voice)&&x.duration>0));
          report.voices.push({key:k,...voice.at(-1)});
          for (const th of themeList) {
            await theme(th);
            const detail=await page.locator('#draftE2Background149v').evaluate(async e=>{
              await e.decode();return{src:e.getAttribute('src'),width:e.naturalWidth,fit:getComputedStyle(e).objectFit};
            });
            assert(detail.src.endsWith(expected.heroes[k][mobile?'mobile':'pc']));
            await shot(page.locator('#draftPanel149s'),'bp-'+th+'-'+k,{view:'draft',key:k,theme:th,...detail});
          }
        }
        await page.evaluate(()=>window.__DRAFT149S.cancel());
      }
    }
    if (stage==='all' || stage==='deployment') for (const k of ids) {
      await home();
      await page.evaluate(() => {
        const schedule = window.setTimeout;
        window.__presentationTimerHolds = 0;
        // Keep the real countdown screen visible during capture on a busy
        // software renderer. No user actions, UI, images or styles are mocked.
        window.setTimeout = function(callback,delay,...args) {
          if (delay===7000 && typeof callback==='function' &&
              callback.toString().includes('el.hidden=true;try{done()}')) {
            window.__presentationTimerHolds++;
            return schedule.call(this,callback,120000,...args);
          }
          return schedule.call(this,callback,delay,...args);
        };
      });
      await card(k).click();
      await page.locator('#draftQuick149s').click();
      const own=page.locator('#matchDeployment .deployCard.mine[data-hero="'+k+'"]');
      await own.waitFor({state:'visible',timeout:90000});
      await page.waitForFunction(()=>window.__presentationTimerHolds>0,null,{timeout:60000});
      for (const th of themeList) {
        await theme(th);
        const detail=await own.locator('.deployArt164').evaluate(async e=>{
          await e.decode();return{src:e.getAttribute('src'),width:e.naturalWidth,position:getComputedStyle(e).objectPosition,transform:getComputedStyle(e).transform};
        });
        assert.equal(detail.src,expected.heroes[k][mobile?'mobile':'pc']);
        assert.match(detail.transform,/^matrix/);
        await shot(own,'deployment-'+th+'-'+k,{view:'deployment',key:k,theme:th,countdownHeld:true,...detail});
        assert(await own.isVisible(),'Deployment disappeared during capture');
      }
    }
    assert.deepEqual(errors,[]);report.passed=true;
  } catch(e){report.error=e.stack;await page.screenshot({path:path.join(dest,'failure.png')}).catch(()=>{});throw e;}
  finally{fs.writeFileSync(path.join(dest,'report.json'),JSON.stringify(report,null,2)+'\n');await c.close();}
}
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));
  const browser=await chromium.launch({channel:'msedge',headless:true,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio','--disable-sync']});
  try{for(const device of devices)await run(browser,device==='mobile','http://127.0.0.1:'+server.address().port+'/moba_single.html?expTest=1');}
  finally{await browser.close();server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;server.close();});
