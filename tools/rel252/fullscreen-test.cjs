'use strict';
// REL252-02/03. Run node tools/rel252/fullscreen-test.cjs baseline|b1
// All user gestures go to the real local game. No shim for the Fullscreen API,
// game state, navigation or load progress. A baseline run diagnoses the prior
// failure and can never be substituted for a passing release regression.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),net=require('node:net'),cp=require('node:child_process');
const {chromium}=require('../browser-dependencies.cjs'),W=require('../workflow.cjs');
process.chdir(path.resolve(__dirname,'../..'));
const tag=process.argv[2],baseline=tag==='baseline';
assert(baseline||/^b[1-9]\d*$/.test(tag));
const info=JSON.parse(fs.readFileSync(baseline?'.local/fx251/b2.json':'.local/rel252/'+tag+'.json','utf8'));
const meta=JSON.parse(fs.readFileSync(info.source,'utf8')),game=path.resolve(info.game),fp=info.fingerprint;
const parent='reports/rel252/'+(baseline?'b1':tag)+'/screen',dir=parent+'/'+tag,output=parent+'/'+tag+'.json';fs.mkdirSync(dir,{recursive:true});
assert.equal(W.fileHash(info.source),info.sourceSHA256);
assert.equal(meta.runtimeSHA256,fp.runtimeSHA256);
assert.equal(W.fileHash(path.join(game,'assets',meta.runtime)),fp.runtimeSHA256);
const report={tag,task:'REL252-02',requirements:['REL252-02','REL252-03'],passed:false,baseline,runtimeSHA256:fp.runtimeSHA256,fingerprint:fp,
  version:meta.version,sourceSHA256:info.sourceSHA256,harnessSHA256:W.fileHash(__filename),serverSHA256:W.fileHash(path.join(game,'lan-server.cjs')),
  method:'Unmodified local lan-server, Edge headless on loopback, new profile per case, real Fullscreen API. PC clicks the fullscreen button. Simulated mobile has no visible roster fullscreen button, so Alt+Enter activates fullscreen and touch controls select map, hero and deploy. All in-game exits are user initiated. No native or physical Android claim.',
  cases:[],shots:[],errors:[]};
async function run(probe){
  const listener=net.createServer();
  await new Promise(ok=>listener.listen(0,'127.0.0.1',ok));
  const port=listener.address().port;
  await new Promise(ok=>listener.close(ok));
  const base='http://127.0.0.1:'+port,env={...process.env,ARK_BIND_HOST:'127.0.0.1',ARK_PUBLIC_MODE:'0',ARK_OPEN_BROWSER:'0',ARK_LAN_LOG:path.resolve(dir,'server.log')};
  for(const k of ['REPLAY','BALANCE_SETTINGS','UI_SETTINGS','MAP_STUDIO'])env['ARK_'+k+'_DIR']=path.resolve(dir,k);
  const host=cp.spawn(process.execPath,[path.join(game,'lan-server.cjs'),'--port',String(port)],{cwd:game,env,windowsHide:true,stdio:'ignore'});
  let browser;
  try{
    const until=Date.now()+22000;while(Date.now()<until){try{if((await fetch(base+'/api/status')).ok) break;}catch{} await new Promise(r=>setTimeout(r,70));}
    browser=await chromium.launch({channel:'msedge',headless:true,args:['--mute-audio','--no-first-run','--disable-sync']});
    await probe(browser,base);
  }finally{await browser?.close();host.kill();}
}


const cond=async(test,label,ms=50000)=>{
 const end=Date.now()+ms;
 while(Date.now()<end){const v=await test();if(v)return v;await new Promise(r=>setTimeout(r,50));}
 throw Error('Timeout waiting for '+label);
};
async function play(browser,base,mobile,theme,mode){
  const device=mobile?'mobile-simulated':'pc',id=[device,theme,mode].join('-'),viewport=mobile?{width:940,height:440}:{width:1440,height:900};
  const c={id,device,theme,mode,viewport,passed:false,events:[],states:[],shots:[],errors:[],served:[]};report.cases.push(c);
  const page=await browser.newPage({viewport,deviceScaleFactor:1,isMobile:mobile,hasTouch:mobile,serviceWorkers:'block'});
  page.setDefaultTimeout(16000);
  const requests=[],documentSHA256=W.fileHash(path.join(game,'moba_single.html'));
  page.on('pageerror',e=>c.errors.push(String(e.stack||e).slice(0,550)));
  page.on('framenavigated',f=>c.events.push({event:'nav',top:f===page.mainFrame(),url:f.url().replace(base,'')}));
  page.on('console',m=>{if(m.text().startsWith('SCREEN252 '))c.events.push(JSON.parse(m.text().slice(10)))});
  page.on('response',r=>{
    if(r.ok()&&r.url()===base+'/assets/'+meta.runtime){
      requests.push(r.body().then(body=>c.served.push(W.sha(body))).catch(e=>c.errors.push(String(e))));
    }
  });
  const frame=async()=>baseline?page.mainFrame():page.locator('#game252').elementHandle().then(e=>e.contentFrame());
  const hit=async l=>mobile?l.first().tap():l.first().click();
  const shot=async name=>{
    const file=dir+'/'+id+'-'+name+'.png';
    await page.screenshot({path:file,timeout:23000});
    const item={device,theme,mode,name,path:file,sha256:W.fileHash(file)};
    c.shots.push(item);report.shots.push(item);
  };
  const sample=async(name,gameFrame)=>{
    const top=await page.evaluate(()=>{
      const node=document.getElementById('game252'),r=node?.getBoundingClientRect();
      return {full:!!document.fullscreenElement,tag:document.fullscreenElement?.tagName||null,
        size:[innerWidth,innerHeight],box:r?[r.x,r.y,r.width,r.height]:null,
        shellHit:node&&document.elementFromPoint(innerWidth*.5,innerHeight*.5)===node};
    });
    const state=await gameFrame.evaluate(()=>{
      const inspect=e=>{
        if(!e||!e.clientWidth)return null;
        const r=e.getBoundingClientRect();
        return {name:e.id||e.className,inside:r.left>=-1&&r.top>=-1&&r.right<=innerWidth+1&&r.bottom<=innerHeight+1,
          hit:e.contains(document.elementFromPoint(r.left+r.width*.5,r.top+r.height*.5)),box:[r.x,r.y,r.width,r.height]};
      };
      const visible=s=>[...document.querySelectorAll(s)].map(inspect).find(Boolean);
      const cards=[...document.querySelectorAll('#matchDeployment .deployCard')].filter(e=>e.clientWidth&&e.clientHeight);
      return {url:location.pathname+location.search,theme:document.querySelector(document.documentElement.classList.contains('mobile149o')?'#mobileTheme152':'#select .themeControl20 select')?.value,
        classes:document.documentElement.className,size:[innerWidth,innerHeight],full:!!document.fullscreenElement,
        btn:visible('#draftQuick149s'),fullscreen:visible('#select .fullscreenToggle8'),mine:visible('#matchDeployment .deployCard.mine'),
        cards:cards.map(e=>e.dataset.hero),combat:visible('#mobileAttack149o, #prtsMore summary, #tacticalTop [data-tool="shop"]'),
        hero:window.__TACTICALUI?.state()?.hero,child:!!document.querySelector('#game252'),blocking:!!window.__LOAD_UI?.blocking};
    });
    c.states.push({name,top,state});
    if(!baseline){
      assert.deepEqual(top.box,[0,0,...top.size],id+' shell dimensions '+name);
      assert.equal(top.shellHit,true,id+' shell hidden '+name);
      assert.equal(state.child,false,id+' nested shell');
      assert.deepEqual(state.size,top.size,id+' game bounds');
    }
    return {top,state};
  };
  const toggle=async(expect,fn)=>{
    await fn();
    await page.waitForFunction(want=>!!document.fullscreenElement===want,expect,{timeout:7000});
    await page.waitForTimeout(150);
  };
  try{
    await page.addInitScript(t=>{
      localStorage.setItem('ark-scheme-chosen','1');
      for(const k of ['ark-ui-theme','ark-ui-theme23','ark-ui-theme223'])localStorage.setItem(k,t);
      for(const event of ['fullscreenchange','fullscreenerror','pagehide','beforeunload'])
        window.addEventListener(event,()=>console.log('SCREEN252 '+JSON.stringify({event,top:window===window.top,url:location.pathname+location.search,full:!!document.fullscreenElement})));
    },theme);
    await page.goto(base+'/moba_single.html'+(mobile?'?mobile=1':''),{waitUntil:'domcontentloaded',timeout:60000});
    let f=await frame();assert(f);
    await f.waitForFunction(()=>window.__V23?.ready&&!window.__LOAD_UI?.blocking&&window.__THERESIS_TRIAL&&window.__DUKE_TRIAL234,null,{timeout:85000});
    const themeSel=f.locator(mobile?'#mobileTheme152':'#select .themeControl20 select').first();
    if(await themeSel.inputValue()!==theme)await themeSel.selectOption(theme);
    assert.equal(await themeSel.inputValue(),theme);
    await hit(f.locator('.heroCard[data-search234*="qiubai"]'));
    if(mode!=='window'){
      if(mobile){
        assert.equal(await f.locator('#select .fullscreenToggle8:visible').count(),0);
        await toggle(true,()=>page.keyboard.press('Alt+Enter'));
      }else await toggle(true,()=>hit(f.locator('#select .fullscreenToggle8:visible')));
      if(mode==='manual')await toggle(false,()=>mobile?page.keyboard.press('Alt+Enter'):hit(f.locator('#select .fullscreenToggle8:visible')));
    }
    const on=!['window','manual'].includes(mode),same=mode==='same',trial=['theresis','duke'].includes(mode);
    if(!same&&!trial){
      const card=f.locator('#mapPicker17 [data-map17="prts-duel149h"]');
      if(mobile&&!await card.isVisible())await hit(f.locator('#mobileMap152'));
      await hit(card);assert.equal(await card.getAttribute('aria-pressed'),'true');
      if(mobile&&await f.locator('#mobileDrawerBack152 button').isVisible())await hit(f.locator('#mobileDrawerBack152 button'));
    }
    await page.waitForTimeout(180);
    const entry=await sample('entry',f);assert.equal(entry.top.full,on);
    assert.equal(entry.state.theme,theme);
    assert(entry.state.btn?.inside&&entry.state.btn.hit,id+' blocked start button');
    await shot('entry');
    const begin=c.events.length;
    await hit(f.locator(mode==='theresis'?'#theresisTrialEntry':mode==='duke'?'#dukeTrialEntry234':'#draftQuick149s'));
    f=await cond(async()=>{for(const fr of page.frames())if(await fr.locator('#matchDeployment .deployCard.mine[data-hero="qiubai"]').isVisible().catch(()=>false))return fr;},'deployment',66000);
    await f.waitForFunction(()=>{const art=document.querySelector('#matchDeployment .deployCard.mine img.deployArt164');return art?.naturalWidth>0;},null,{timeout:7000});
    if(!same){
      const loading=await sample('loading',f);
      assert.equal(loading.top.full,on&&!baseline,id+' during load');
      await shot('loading');
    }
    await f.waitForFunction(()=>!window.__LOAD_UI?.blocking && document.querySelector('#matchDeployment .deployCard.mine')?.clientWidth,null,{timeout:9000});
    await page.waitForTimeout(150);
    const deploy=await sample('deployment',f);
    await shot('deployment');
    assert.equal(deploy.state.cards.length,same?10:2,id+' map/team mismatch');
    assert(deploy.state.mine?.inside,id+' deployment card clipped');
    if(trial)assert(deploy.state.cards.includes(mode==='theresis'?'theresis':'duke234'),id+' trial opponent mismatch');
    await f.locator('#matchDeployment').waitFor({state:'hidden',timeout:55000});
    await f.waitForFunction(()=>window.__TACTICALUI?.state().hero==='qiubai'&&!window.__LOAD_UI?.blocking&&!window.__PERFORMANCE204_WARMUP?.status().active,null,{timeout:66000});
    await page.waitForTimeout(420);
    const battle=await sample('battle',f);
    await shot('battle');
    assert(battle.state.combat?.inside,id+' combat controls unavailable');
    const transitions=c.events.slice(begin).filter(e=>e.top&&['fullscreenchange','beforeunload','pagehide','fullscreenerror'].includes(e.event));
    c.transitions=transitions;
    const keep=on&&!(baseline&&!same);
    assert.equal(deploy.top.full,keep,id+' fullscreen during deployment');
    assert.equal(battle.top.full,keep,id+' fullscreen during match');
    if(!baseline||same)assert.deepEqual(transitions,[],id+' top-level full screen or document changed');
    else assert(transitions.some(e=>e.event==='beforeunload'&&e.full));
    c.reproduced=!!(baseline&&on&&!same&&!deploy.top.full&&!battle.top.full);
    if(keep){
      if(mobile){
        await hit(f.locator('#mobileMenu149o'));
        await toggle(false,()=>hit(f.locator('#mobileMore149o [data-mobile-action="fullscreen"]')));
      }else await toggle(false,()=>page.keyboard.press('Alt+Enter'));
      const exited=await sample('explicit-exit',f);assert(!exited.top.full);
    }
    await Promise.all(requests);
    assert(c.served.length&&c.served.every(hash=>hash===fp.runtimeSHA256),id+' served runtime mismatch');
    assert.deepEqual(c.errors,[]);
    c.documentSHA256=documentSHA256;
    c.passed=true;
    console.log(id,'ok',c.states.map(s=>s.top.full));
  }catch(error){
    c.error=String(error.stack||error);report.errors.push({id,error:c.error});console.error(id,c.error);
    await shot('failure').catch(()=>{});
  }finally{await page.close();}
}


async function sheet(browser){
  const rows=report.cases.filter(c=>c.passed).sort((a,b)=>a.id.localeCompare(b.id));
  if(!rows.length)return;
  const page=await browser.newPage();
  try{
    for(let i=0;i<rows.length;i+=4){
      const samples=rows.slice(i,i+4).map(c=>({id:c.id,values:c.states.filter(v=>['entry','deployment','battle'].includes(v.name)).map(s=>s.top.full?'FULL':'WINDOW'),
        shots:c.shots.filter(v=>['entry','deployment','battle'].includes(v.name)).map(shot=>fs.readFileSync(shot.path,'base64'))}));
      const img=await page.evaluate(async rows=>{
        const canvas=document.createElement('canvas');canvas.width=1200;canvas.height=rows.length*276;
        const g=canvas.getContext('2d');g.fillStyle='#132128';g.fillRect(0,0,canvas.width,canvas.height);g.font='15px sans-serif';g.fillStyle='white';
        for(let n=0;n<rows.length;n++){
          const y=n*276,d=rows[n];g.fillText(d.id+'     '+d.values.join(' > '),6,y+19);
          for(let j=0;j<d.shots.length;j++){
            const a=new Image();a.src='data:image/png;base64,'+d.shots[j];await a.decode();
            g.drawImage(a,4+j*400,y+25,392,392*a.height/a.width);
          }
        }
        return canvas.toDataURL().split(',')[1];
      },samples);
      const file=dir+'/grid-'+(i/4+1)+'.png';fs.writeFileSync(file,Buffer.from(img,'base64'));
      (report.grids??=[]).push({path:file,sha256:W.fileHash(file)});
    }
  }finally{await page.close();}
}
function save(){fs.writeFileSync(output,JSON.stringify(report,null,2)+'\n');}
run(async(browser,base)=>{
  report.browser=browser.version();
  const queue=baseline?[[false,'prts','switch'],[false,'prts','same'],[true,'prts','switch']]:
    [false,true].flatMap(m=>[['prts','switch'],['industrial','switch'],['champion','switch'],['prts','same'],['prts','manual'],['prts','window'],['prts',m?'duke':'theresis']].map(a=>[m,...a]));
  if(!baseline)queue.sort((a,b)=>a[2]==='switch'&&a[1]==='prts'?-1:b[2]==='switch'&&b[1]==='prts'?1:0);
  const worker=async()=>{while(queue.length){await play(browser,base,...queue.shift());save();}};
  await Promise.all([worker(),worker()]);
  await sheet(browser);
  assert.deepEqual(report.errors,[]);
  assert.equal(report.cases.length,baseline?3:14);
  assert(report.cases.every(c=>c.passed));
  if(baseline)report.reproduced=report.cases.filter(c=>c.reproduced).length===2;
  else report.passed=true;
}).catch(e=>{console.error(e);report.errors.push({error:String(e.stack||e)});process.exitCode=1;}).finally(()=>{save();console.log(output,report.passed,report.reproduced);});

