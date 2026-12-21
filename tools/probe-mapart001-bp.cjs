'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const {chromium}=require('./browser-dependencies.cjs'),root=path.resolve(__dirname,'..'),tag=process.argv[2]||'b2',port=Number(process.argv[3]||19771),profile=process.argv[4]||'pc';
assert(/^b[1-9]\d*$/.test(tag)&&Number.isInteger(port)&&port>1023&&port<65536&&['pc','mobile'].includes(profile));
const receipt='docs/releases/MAP-ART-001-'+tag+'-source.json',meta=JSON.parse(fs.readFileSync(path.join(root,receipt)));
const out=path.join(root,'reports/mapart001/bp-'+profile+'-'+tag+'-'+Date.now()),url='http://127.0.0.1:'+port,sha=bytes=>crypto.createHash('sha256').update(bytes).digest('hex');
fs.mkdirSync(out,{recursive:true});const report={passed:false,runtimeSHA256:meta.runtimeSHA256,profile,views:[],errors:[],limitations:['Real local draft engine; private QA chooses bots and pauses turn timer for inspection. No server, save or product byte changes. SwiftShader and phone simulation do not measure GPU or native Android performance.']};let browser,page;
async function run(){
  browser=await chromium.launch({channel:'msedge',headless:true,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio','--disable-component-update','--disable-sync']});
  const mobile=profile==='mobile',ctx=await browser.newContext(mobile?{viewport:{width:844,height:390},isMobile:true,hasTouch:true,deviceScaleFactor:1,userAgent:'Mozilla/5.0 (Linux; Android 13; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Mobile Safari/537.36'}:{viewport:{width:1440,height:900},deviceScaleFactor:1});page=await ctx.newPage();
  await ctx.addInitScript(()=>{localStorage.setItem('ark-scheme-chosen','1');localStorage.setItem('ark_music_v2',JSON.stringify({enabled:false}));localStorage.setItem('ark-theresis-trial-v1',JSON.stringify({version:1,unlocked:true}));});
  await page.route('**/*',async route=>{const address=new URL(route.request().url());if(address.origin!==url&&!['data:','blob:'].includes(address.protocol))return route.abort();if(address.pathname==='/assets/'+meta.runtime){const response=await route.fetch(),s=await response.text();assert.equal(sha(s),meta.runtimeSHA256);const key=' window.__DRAFT149S={';assert.equal(s.split(key).length,2);const code=' window.__BP_ART_QA={model:key=>({head:AVATARS[HEROES[key]?.avatar||key],portrait:PORTRAITS19[HEROES[key]?.avatar||key]}),stop:stopTimer,step(key){if(C.mode!=="local")throw Error("local only");const b=C.draft.snapshot(Date.now());const result=C.draft.choose(b.turn.seatId,key,Date.now());const n=C.draft.snapshot(Date.now());accept(n);stopTimer();return {ok:n.revision!==b.revision,from:b.turn,to:n.turn,error:result?.error}}};\n';return route.fulfill({response,body:s.replace(key,code+key)});}return route.continue();});
  page.on('pageerror',error=>report.errors.push(String(error)));
  await page.goto(url+'/?expTest=1',{waitUntil:'domcontentloaded',timeout:120000});await page.waitForFunction(()=>window.__V23?.ready&&!window.__LOAD_UI?.blocking&&window.__BP_ART_QA,null,{timeout:90000});
  await page.locator('.heroCard').filter({hasText:'塔露拉'}).first().click();await page.locator('#startBtn').click();await page.waitForFunction(()=>window.__DRAFT149S?.visible(),null,{timeout:30000});
  await page.evaluate(()=>{__DRAFT149S.openLocal({turnMs:600000,confirmMs:600000});__BP_ART_QA.stop();});
  const affected=['exusiai','mon3tr','mlynar','wang','dionysus'],picks=[...affected,'talulah','kaltsit','theresis','viviana','logos','wisdel','jian','ulpian'];
  const tracked=[...affected,'talulah','kaltsit','theresis','viviana','logos','wisdel'];
  async function save(label){
    const rows=await page.evaluate(async tracked=>{
      const imgs=Array.from(document.querySelectorAll('#draftPanel149s img')).filter(node=>node.closest('.draftBan149s,.draftSlot149s,.draftHero149s'));
      await Promise.all(imgs.map(node=>node.decode().catch(()=>{})));
      return imgs.map(node=>{const scope=node.closest('.draftBan149s,.draftSlot149s,.draftHero149s'),key=node.dataset.feedbackSeatHero201||node.dataset.portrait19||scope.dataset.draftHero149s,frame=node.closest('.draftSlotArt149s,.draftBan149s,.draftHero149s'),r=node.getBoundingClientRect(),f=frame?.getBoundingClientRect(),style=getComputedStyle(node),anc=[];
        for(let el=node;el&&el!==scope.parentElement;el=el.parentElement){const rect=el.getBoundingClientRect();if(tracked.includes(key))anc.push({class:el.className,rect:[rect.x,rect.y,rect.width,rect.height],opacity:getComputedStyle(el).opacity});}
        const model=key&&__BP_ART_QA.model(key),p=model?.portrait,eye=p&&f&&node.getAttribute('src')===p.src?[r.left+r.width*p.eye[0]/p.w-f.left,r.top+r.height*p.eye[1]/p.h-f.top]:null;
        return{key,kind:scope.className,src:node.getAttribute('src'),model,geometry:[r.x,r.y,r.width,r.height],frame:f&&[f.x,f.y,f.width,f.height],natural:[node.naturalWidth,node.naturalHeight],fit:style.objectFit,transform:style.transform,eye,anc};
      });
    },tracked);
    const filename=label+'.png';const bytes=await page.screenshot({path:path.join(out,filename)});report.views.push({label,rows,image:{file:filename,sha256:sha(bytes)}});
  }
  await page.evaluate(()=>__UI20.set('champion'));await save('ban-entry');
  if (Number(tag.slice(1)) >= 4) {
    report.grid = [];
    for (const theme of ['champion', 'prts', 'industrial']) {
      await page.evaluate(value => window.__UI20.set(value), theme);
      for (const width of (mobile ? [844] : [1280, 1440, 1920])) {
        if (!mobile) await page.setViewportSize({width, height:900});
        const grid = page.locator('#draftGrid149s');
        await grid.evaluate(node => { node.scrollTop = 0; });
        await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
        const layout = await grid.evaluate(node => {
          const cards = [...node.querySelectorAll('[data-draft-hero149s]')], rows = new Map();
          for (const card of cards) {
            const box = card.getBoundingClientRect();
            rows.set(box.top, Math.max(rows.get(box.top) || 0, box.bottom));
          }
          const ordered = [...rows].sort((a,b) => a[0]-b[0]);
          return {
            cards: cards.length, gaps: ordered.slice(1).map(([top], index) => top - ordered[index][1]),
            viewport: [innerWidth, innerHeight], clipHeight: node.clientHeight,
            contentHeight: node.scrollHeight, overflow: getComputedStyle(node).overflowY
          };
        });
        assert(layout.cards >= 37 && layout.clipHeight > 0 && layout.gaps.length, 'Missing live draft rows');
        assert(layout.gaps.every(gap => gap >= -0.5), 'Overlapping live draft rows: '+JSON.stringify(layout));
        const shot = 'grid-'+theme+'-'+width+'.png';
        if (mobile || width === 1440) {
          const data = await page.screenshot({path:path.join(out, shot)});
          layout.image = {file:shot, sha256:sha(data)};
        }
        const last = grid.locator('button[data-draft-hero149s]:enabled').last();
        const key = await last.getAttribute('data-draft-hero149s');
        await last.scrollIntoViewIfNeeded();
        const hittable = await last.evaluate(node => {
          const r=node.getBoundingClientRect(), grid=node.closest('#draftGrid149s').getBoundingClientRect();
          const x=(Math.max(r.left,grid.left)+Math.min(r.right,grid.right))/2;
          const y=(Math.max(r.top,grid.top)+Math.min(r.bottom,grid.bottom))/2;
          return node.contains(document.elementFromPoint(x,y));
        });
        assert(hittable, 'Last available draft hero obscured in '+theme+' at '+width);
        await last.click();
        assert.equal(await grid.locator('[data-draft-hero149s="'+key+'"]').getAttribute('aria-pressed'), 'true');
        report.grid.push({theme, width, lastSelectable:key, ...layout});
      }
    }
    if (!mobile) await page.setViewportSize({width:1440,height:900});
    await page.evaluate(() => window.__UI20.set('champion'));
  }
  report.steps=await page.evaluate(({picks})=>{
    const qa=__BP_ART_QA,draft=__DRAFT149S,used=new Set(),history=[];let previous;
    for(let index=0;index<15;index++){const state=draft.state();if(!state.turn||state.phase==='confirm')break;
      const priority=state.phase==='ban'?['silence2','bagpipe','amiya','mon3tr','dusk','surtr']:picks;
      const choices=[...new Set([...priority.filter(key=>state.available.includes(key)),...state.available])].filter(key=>!used.has(key)&&(state.phase!=='ban'||!picks.includes(key)));
      let step;for(const key of choices){step=qa.step(key);if(step.ok){used.add(key);history.push({key,phase:state.phase,team:state.turn.team});break;}}
      if(!step?.ok||state.revision===previous)throw Error('No legal draft choice: '+JSON.stringify({phase:state.phase,turn:state.turn,available:state.available,step}));previous=state.revision;
    }return history;
  },{picks});
  for(const theme of ['champion','prts','industrial']){
    await page.evaluate(theme=>__UI20.set(theme),theme);await page.waitForTimeout(150);await save('picked-'+theme);
  }
  const seats=report.views.at(-1).rows.filter(row=>row.kind.includes('draftSlot149s')&&affected.includes(row.key));
  report.nativeSeats=seats.map(row=>({key:row.key,src:row.src,natural:row.natural,declared:[row.model.portrait.w,row.model.portrait.h],expectedHead:row.model.head,width:row.geometry[2],frameWidth:row.frame[2]}));
  if(Number(tag.slice(1))>=3){assert.equal(new Set(seats.map(row=>row.key)).size,5,'Five affected heroes must be locked');
    for(const view of report.views.slice(1))for(const row of view.rows.filter(row=>row.kind.includes('draftSlot149s')&&affected.includes(row.key))){
      assert.deepEqual(row.natural,[180,180]);assert.equal(row.model.head,row.src);assert(row.model.portrait.nativeAvatar);assert.deepEqual([row.model.portrait.w,row.model.portrait.h],row.natural);
      assert(row.geometry[2]>0&&row.geometry[2]<=row.frame[2]*1.2&&row.frame[2]>0,'Seat image wrongly scaled: '+row.key);
    }
  }
  report.harnessSHA256=sha(fs.readFileSync(__filename));assert(report.views.length===4&&report.steps.some(step=>step.phase==='pick'&&step.team==='A')&&report.steps.some(step=>step.phase==='pick'&&step.team==='E'));assert(!report.errors.length,report.errors.join(';'));report.passed=true;
}
run().catch(async error=>{report.error=error.stack;process.exitCode=1;try{await page?.screenshot({path:path.join(out,'failure.png'),timeout:5000});}catch{}console.error(error);}).finally(async()=>{await browser?.close();fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify({passed:report.passed,out,steps:report.steps}));});
