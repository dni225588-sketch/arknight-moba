'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const http=require('node:http');
const crypto=require('node:crypto');
const {chromium}=require('./browser-dependencies.cjs');
const root=path.resolve(__dirname,'..');
const game=path.resolve(root,process.argv[2]||'.local/skadi210/game');
const touch=process.argv.includes('--touch');
const out=path.resolve(root,process.argv[3]||'reports/skadi210/client');
const sha=data=>crypto.createHash('sha256').update(data).digest('hex');
const mime={html:'text/html',js:'text/javascript',json:'application/json',png:'image/png',webp:'image/webp',wav:'audio/wav',svg:'image/svg+xml',jpg:'image/jpeg',ogg:'audio/ogg',css:'text/css'};
const server=http.createServer((req,res)=>{
  const file=path.resolve(game,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname));
  if(!file.startsWith(game+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile()){res.writeHead(404);res.end();return;}
  res.writeHead(200,{'Content-Type':mime[path.extname(file).slice(1)]||'application/octet-stream','Content-Length':fs.statSync(file).size});fs.createReadStream(file).pipe(res);
});
async function main(){
  fs.mkdirSync(out,{recursive:true});
  const html=fs.readFileSync(path.join(game,'moba_single.html'),'utf8');
  const runtime=html.match(/data-runtime-05=["'](assets\/[^"']+\.js)["']/i)?.[1];
  assert(runtime&&fs.readFileSync(path.join(game,runtime),'utf8').includes('SKADI210_CLIENT_BEGIN'));
  await new Promise(r=>server.listen(0,'127.0.0.1',r));
  let browser,page,errors=[],failed=[];
  try{
    browser=await chromium.launch({channel:'msedge',headless:true,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--autoplay-policy=no-user-gesture-required']});
    page=await browser.newPage(touch?{viewport:{width:915,height:430},hasTouch:true,isMobile:true}:{viewport:{width:1280,height:800}});
    page.on('pageerror',e=>{errors.push(e.stack);console.error(e.stack);});
    page.on('response',r=>{if(r.status()>=400&&r.url().includes('/assets/'))failed.push(r.url());});
    const runtimeResponse=page.waitForResponse(r=>new URL(r.url()).pathname==='/'+runtime,{timeout:150000});
    await page.goto('http://127.0.0.1:'+server.address().port+'/moba_single.html?expTest=1',{waitUntil:'domcontentloaded',timeout:150000});
    const served=sha(await(await runtimeResponse).body());
    assert.equal(served,sha(fs.readFileSync(path.join(game,runtime))));
    const card=page.locator('.heroCard').filter({has:page.locator('.hcName',{hasText:/^斯卡蒂$/})});
    await card.waitFor({state:'attached',timeout:120000});
    const scheme=page.locator('#schemePick21 button').first();
    if(await scheme.isVisible())await scheme.click();
    await card.click();await page.locator('#draftQuick149s').click();
    await page.locator('#matchDeployment .deployCard.mine[data-hero="skadi"]').waitFor({state:'visible',timeout:90000});
    await page.locator('#matchDeployment').waitFor({state:'hidden',timeout:90000});
    await page.waitForFunction(()=>window.__SKADI210_CLIENT?.status().hero==='skadi'&&!window.__LOAD_UI?.blocking&&window.__V23?.test?.match(),null,{timeout:120000});
    const ranks=()=>window.__EXPANSION.inspect().lan.snapshot.units.find(u=>u.id==='local23').skillLv;
    assert.deepEqual(await page.evaluate(ranks),[0,0,0]);await page.evaluate(()=>document.activeElement?.blur());if(touch)await page.locator('#mobileSkill0').tap();else await page.keyboard.press('q');
    await page.waitForFunction(()=>window.__V23.test.match().players.find(p=>p.id==='local23').skillLv[0]===1);
    console.log('Skadi selected, deployed, learned Q');
    await page.evaluate(async()=>{await window.__HERO_AUDIO194.preload('skadi');});
    const fixture=await page.evaluate(()=>{
      const t=window.__V23.test,m=t.match(),p=m.players.find(u=>u.id==='local23'),
        ally=m.players.find(u=>u.team===p.team&&u!==p&&u.hero!=='skadi'),enemy=m.players.find(u=>u.team!==p.team&&u.hero!=='skadi');
      if(!ally||!enemy)throw Error('Expected a 5v5 roster');
      const towers=m.units.filter(u=>['tower','base'].includes(u.kind));
      let origin;
      for(let z=-16;z<=16&&!origin;z+=2)for(let x=-16;x<=16&&!origin;x+=2){
        if(towers.every(u=>Math.hypot(u.x-x,u.z-z)>(u.range||14)+9)&&
          [[0,0],[2.3,0],[4,0],[6,0],[8,0],[4,4],[6,4]].every(([dx,dz])=>m.nav.walkClear24(x+dx,z+dz)))origin={x,z};
      }
      if(!origin)throw Error('No suitable open ground');
      m.ai=()=>{};m.wave=1e8;m.t=Math.max(31,m.t);
      for(const u of m.players)u.dest=u.path=u.goal=null;
      Object.assign(p,{...origin,level:12,skillLv:[5,5,2],skillCd:[0,0,0],stun:0,silence23:0});
      m.stats(p);p.hp=p.maxHp;p.mp=p.maxMp;
      Object.assign(ally,{x:p.x+11,z:p.z+10,hp:ally.maxHp,alive:true});
      Object.assign(enemy,{x:p.x+2.3,z:p.z,hp:9999,maxHp:9999,alive:true,stun:0});
      const trace=[];
      const read=()=>window.__SKADI210_CLIENT.status();
      function sync(){t.sync();for(const e of m.events)if(e.from===p.id&&!trace.some(old=>old.id===e.id))trace.push({...e});}
      async function step(n){const until=m.t+n;while(m.t<until-.0001){m.tick(Math.min(.05,until-m.t));sync();await new Promise(r=>requestAnimationFrame(r));}}
      function skill(i,q){const r=m.intent(p.id,{type:'skill',i,p:{x:q.x,z:q.z,...(q.id?{target:q.id}:{})}});sync();return r;}
      window.skadiFixture={t,m,p,ally,enemy,origin,read,sync,step,skill,trace};sync();return {player:p.id,ally:ally.id,enemy:enemy.id,origin};
    });
    if(touch) return await require('./test-skadi210-touch.cjs')({page,out,root,sha,runtime,served,fixture,errors,failed});
    await page.keyboard.press('q');
    await page.waitForFunction(()=>window.__SKADI210_CLIENT.status().recent.includes('qStart'),null,{timeout:15000});
    const screenshots=[];
    async function capture(name){
      const file=path.join(out,name+'.png');
      await page.screenshot({path:file,timeout:30000});
      screenshots.push({file:path.relative(root,file),sha256:sha(fs.readFileSync(file))});
    }
    await page.evaluate(async()=>{
      // Pause the existing practice clock on the exact authoritative contact,
      // including when rendering with software. Offscreen input is never replayed.
      const f=window.skadiFixture,{m,p,enemy}=f;window.__PRESENTATION.test.freeze(true);
      const prior=f.read().recent.filter(s=>s==='attack').length;
      p.cd=0;m.intent(p.id,{type:'attack',target199:enemy.id,p:{x:enemy.x,z:enemy.z}});
      for(let i=0;i<80&&f.read().recent.filter(s=>s==='attack').length===prior;i++){m.tick(.025);f.sync();await new Promise(requestAnimationFrame);}
      if(f.read().recent.filter(s=>s==='attack').length===prior||!f.read().bladeSamples)throw Error('No fresh basic sword trail');
      await new Promise(requestAnimationFrame);
    });
    await capture('skadi-basic-contact');
    await page.evaluate(()=>window.__PRESENTATION.test.freeze(false));
    const notes=await page.evaluate(async()=>{
      const f=window.skadiFixture,{m,p,enemy}=f;
      p.cd=0;m.intent(p.id,{type:'attack',target199:enemy.id,p:{x:enemy.x,z:enemy.z}});await f.step(2);
      const start={x:p.x,z:p.z};p.target=null;p.dest=null;
      for(let i=0;i<3;i++){
        Object.assign(enemy,{x:p.x+2.1,z:p.z,alive:true,hp:enemy.maxHp});f.skill(1,{x:p.x+6,z:p.z});await f.step(.4);
      }
      return {start,afterE:{x:p.x,z:p.z},render:f.read(),attacks:f.trace.filter(e=>e.type==='attack'||e.type==='hit').map(e=>e.type),
        stages:f.trace.filter(e=>e.action==='eSlash').map(e=>e.stage),contacts:f.trace.filter(e=>e.action==='eHit').map(e=>e.stage)};
    });
    console.log('Skadi E and basic',JSON.stringify(notes));
    assert.deepEqual(notes.stages,[1,2,3]);assert.deepEqual([...new Set(notes.contacts)],[1,2,3]);assert(notes.render.recent.includes('attack'));
    await page.evaluate(()=>{
      const f=window.skadiFixture;
      f.p.skillCd[1]=0;f.p.mp=60;f.p.target=f.p.dest=f.p.path=f.p.goal=null;
      Object.assign(f.enemy,{x:f.p.x-3.8,z:f.p.z,hp:f.enemy.maxHp,alive:true});
      f.sync();
    });
    async function aimedKey(key,id,action,count){
      const point=await page.evaluate(id=>window.__SKADI210_CLIENT.screenPoint(id),id);
      assert(point&&point.x>=0&&point.y>=0&&point.x<1280&&point.y<800);
      await page.mouse.move(point.x,point.y);await page.keyboard.press(key);
      const done=()=>page.evaluate(({action,count})=>window.__SKADI210_CLIENT.status().recent.filter(x=>x===action).length>=count,{action,count});
      if(!await done()){
        if(key==='e'&&count===4)await capture('skadi-e-aim');
        await page.mouse.click(point.x,point.y);
      }
      await page.waitForFunction(({action,count})=>window.__SKADI210_CLIENT.status().recent.filter(x=>x===action).length>=count,{action,count},{timeout:8000});
    }
    await aimedKey('e',fixture.enemy,'eSlash',4);
    await page.evaluate(()=>window.__PRESENTATION.test.freeze(true));await capture('skadi-e-contact');await page.evaluate(()=>window.__PRESENTATION.test.freeze(false));
    await page.evaluate(async()=>{const f=window.skadiFixture;await f.step(.34);});
    const combo=await page.evaluate(()=>({mp:window.skadiFixture.p.mp,state:window.skadiFixture.read().state}));
    assert(combo.mp<55&&combo.state.eStage===1);
    await aimedKey('e',fixture.enemy,'eSlash',5);
    await page.evaluate(async()=>{const f=window.skadiFixture;await f.step(1.6);f.p.target=f.p.dest=f.p.path=f.p.goal=null;
      f.enemy.x=f.origin.x-10;f.enemy.z=f.origin.z+8;
      f.p.mp=f.p.maxMp;Object.assign(f.ally,{x:f.p.x+3,z:f.p.z+4,hp:f.ally.maxHp,alive:true});f.sync();});
    await page.waitForTimeout(160);
    const at=await page.evaluate(()=>window.__SKADI210_CLIENT.screenPoint(window.skadiFixture.ally.id));
    assert(at&&at.x>=0&&at.y>=0&&at.x<1280&&at.y<800);
    await page.mouse.move(at.x,at.y);await page.keyboard.press('r');
    if(!await page.evaluate(()=>window.__SKADI210_CLIENT.status().recent.includes('rStart')))await page.mouse.click(at.x,at.y);
    await page.waitForFunction(()=>window.__SKADI210_CLIENT.status().recent.includes('rStart'),null,{timeout:10000});
    const channel=await page.evaluate(()=>window.__SKADI210_CLIENT.status());
    assert.equal(channel.auras.filter(s=>s.startsWith('shield/')).length,2);
    const file=path.join(out,'skadi-channel.png');await page.screenshot({path:file,timeout:30000});
    const end=await page.evaluate(async()=>{
      const f=window.skadiFixture;f.ally.x+=1;await f.step(2.2);
      const displacement=Math.hypot(f.p.x-f.ally.x,f.p.z-f.ally.z);
      f.p.skillCd[2]=0;f.p.mp=f.p.maxMp;f.skill(2,f.ally);f.ally.hp=0;f.ally.alive=false;await f.step(.2);
      f.p.hp=0;f.p.alive=false;await f.step(.5);
      return {render:f.read(),displacement,trace:[...new Set(f.trace.map(e=>e.action||e.type))]};
    });
    assert(end.displacement<=3);assert.equal(end.render.effects,0);assert.equal(end.render.auras.length,0);
    for(const k of ['qStart','qEnd','eSlash','eHit','rStart','rEnd','rCancel'])assert(end.trace.includes(k),k);
    assert(notes.render.bladeSamples>0,'Sword trail sampled from an active weapon track');
    const audio=await page.evaluate(()=>window.__HERO_AUDIO194.status('skadi'));assert.deepEqual(audio.errors,[]);assert.deepEqual([...new Set(audio.played.map(row=>row.key))].sort(),['b_char_atkboost','p_atk_sword_n','p_imp_skadi_h','p_imp_sword_n']);
    assert.deepEqual(errors,[]);assert.deepEqual(failed,[]);
    const report={passed:true,runtime,runtimeSHA256:served,served,environment:'Desktop Edge headless / SwiftShader',fixture,notes,combo,channel,end,screenshots,
      audio:{loaded:audio.loaded,played:audio.played,errors:audio.errors},screenshot:{file:path.relative(root,file),sha256:sha(fs.readFileSync(file))}};
    fs.writeFileSync(path.join(out,'client-battle.json'),JSON.stringify(report,null,2)+'\n');
    console.log('Skadi client PASS');
  }finally{await browser?.close();await new Promise(r=>server.close(r));}
}
main().catch(e=>{console.error(e);process.exitCode=1;});
