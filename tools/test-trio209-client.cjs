'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const crypto = require('node:crypto');
const {chromium} = require('./browser-dependencies.cjs');
const repo = path.resolve(__dirname, '..');
const game = path.resolve(repo, process.argv[2] || '.local/trio209/game');
const reportDir = path.resolve(repo, process.argv[3] || 'reports/trio209/client');
const digest = data => crypto.createHash('sha256').update(data).digest('hex');
const mime={js:'text/javascript',html:'text/html',json:'application/json',png:'image/png',jpg:'image/jpeg',svg:'image/svg+xml',webp:'image/webp',wav:'audio/wav',ogg:'audio/ogg',mp3:'audio/mpeg'};
const names = {ray:'莱伊',magallan:'麦哲伦',lee:'老鲤'};
const required={ray:['rayDeploy','rayBite','rayAim','rayFire','rayHit','rayRecall','rayRoll'],magallan:['magDeploy','magRecall','magFrost','magLaser','magBomb','magUltimate'],lee:['leeCharm','leeBlink','leeBurst','leeChannel','leeField']};

function staticServer() {
  return http.createServer((req,res)=>{
    const pathname=decodeURIComponent(new URL(req.url,'http://localhost').pathname);
    const file=path.resolve(game,'.'+pathname);
    if(!file.startsWith(game+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile()){res.writeHead(404);res.end();return;}
    res.writeHead(200,{'Content-Type':mime[path.extname(file).slice(1)]||'application/octet-stream','Content-Length':fs.statSync(file).size});
    fs.createReadStream(file).pipe(res);
  });
}
async function runCase(browser, port, id, runtime) {
  const page=await browser.newPage({viewport:{width:1280,height:800}});
  const errors=[], requests=[];
  page.on('pageerror',err=>{errors.push(err.message);console.error(id+' browser: '+err.stack);});
  page.on('response',r=>{if(r.status()>=400&&/\/assets\//.test(r.url()))requests.push([r.status(),r.url()]);});
  try{
    const response=page.waitForResponse(r=>new URL(r.url()).pathname==='/assets/'+runtime && r.ok(),{timeout:120000});
    await page.goto('http://127.0.0.1:'+port+'/moba_single.html?expTest=1',{waitUntil:'domcontentloaded',timeout:120000});
    const runtimeSHA256=digest(await(await response).body());
    const card=page.locator('.heroCard').filter({has:page.locator('.hcName',{hasText:names[id]})}),scheme=page.locator('#schemePick21 button').first();
    await card.waitFor({state:'attached',timeout:120000});
    if(await scheme.isVisible())await scheme.click();
    await card.click();
    console.log(id+' selected');
    await page.locator('#draftQuick149s').click();
    await page.locator('#matchDeployment .deployCard.mine[data-hero="'+id+'"]').waitFor({state:'visible',timeout:90000});
    await page.locator('#matchDeployment').waitFor({state:'hidden',timeout:90000});
    await page.waitForFunction(id=>window.__TRIO209_CLIENT?.status()?.hero===id && !window.__LOAD_UI?.blocking && window.__V23?.test?.match(),id,{timeout:120000});
    console.log(id+' deployed');
    const initial=await page.evaluate(()=>({ranks:window.__EXPANSION.inspect().lan.snapshot.units.find(u=>u.id==='local23').skillLv,icons:document.querySelectorAll('#combatDock img').length}));
    assert.deepEqual(initial.ranks,[0,0,0]);
    await page.evaluate(()=>document.activeElement?.blur?.());
    await page.keyboard.press('q');
    await page.waitForFunction(()=>window.__EXPANSION.inspect().lan.snapshot.units.find(u=>u.id==='local23').skillLv[0]===1);
    await page.evaluate(async()=>{await window.__HERO_AUDIO194.preload(window.__TRIO209_CLIENT.status().hero);});
    const fixture=await page.evaluate((id)=>{
      const test=window.__V23.test,m=test.match(),p=m.players.find(v=>v.id==='local23'),enemy=m.players.find(v=>v.team!==p.team),ally=m.players.find(v=>v.team===p.team&&v!==p);
      if(!enemy||!ally)throw Error('Expected a 5v5 quick practice roster');
      const towers=m.units.filter(u=>['tower','base'].includes(u.kind));
      const fits=(x,z)=>towers.every(u=>Math.hypot(u.x-x,u.z-z)>(u.range||14)+6)&&
        [[0,0],[4,0],[6,0],[2,3],[4,3]].every(([dx,dz])=>m.nav.walkClear24(x+dx,z+dz));
      let origin;
      const offsets=[0,2,-2,4,-4,6,-6,8,-8,12,-12,16,-16,20,-20,28,-28,36,-36];
      for(const z of offsets)for(const x of offsets)if(!origin&&fits(x,z))origin={x,z};
      if(!origin)throw Error('No clear placement area');
      m.ai=()=>{};m.wave=1e8;
      // Advance past the actual fountain movement lock before repositioning
      // fixture units; that lock also guards direct coordinate assignments.
      m.t=Math.max(30,m.t);
      for(const u of m.players){u.dest=u.path=u.goal=null;}
      Object.assign(p,{...origin,level:12,skillLv:[5,5,2],skillCd:[0,0,0],stun:0,silence23:0});
      m.stats(p);p.hp=p.maxHp;p.mp=p.maxMp;
      Object.assign(enemy,{x:p.x+2.3,z:p.z,alive:true,maxHp:7000,hp:7000,stun:0});
      Object.assign(ally,{x:p.x+2,z:p.z+3,alive:true,hp:ally.maxHp*.42});
      if(Math.hypot(enemy.x-p.x,enemy.z-p.z)>5)throw Error('Fixture placement was blocked');
      function sync(){test.sync();}
      const trace=new Set();
      async function advance(n){
        const end=m.t+n;
        while(m.t<end-.001) {
          p.hp=p.maxHp;enemy.hp=enemy.maxHp;ally.hp=ally.maxHp*.42;
          m.tick(.05);sync();for(const e of m.events||[])if(e.from===p.id)trace.add(e.action||e.type);
          await new Promise(resolve=>requestAnimationFrame(resolve));
        }
      }
      function cast(i,q) {
        const result=m.intent(p.id,{type:'skill',i,p:{x:q.x,z:q.z,...(q.id?{target:q.id}:{})}});
        sync();return result;
      }
      function attack(){p.cd=0;return m.intent(p.id,{type:'attack',target199:enemy.id,p:{x:enemy.x,z:enemy.z}});}
      function events(){return [...trace];}
      window.trioFixture209={m,p,enemy,ally,advance,cast,attack,events,origin,sync};
      sync();
      return {player:p.id,enemy:enemy.id,ally:ally.id,origin};
    },id);
    await page.waitForTimeout(750);
    const notes=await page.evaluate(async id=>{
      const f=window.trioFixture209,{p,enemy,ally,origin}=f,results=[];
      const take=(i,at)=>{p.mp=p.maxMp;const ok=f.cast(i,at);results.push([i,ok!==false]);};
      // The fixture positions/skill levels are controlled. Casts go through
      // production Match.intent, network snapshot projection, and renderer.
      const attackIntent=f.attack();await f.advance(1.15);
      if(id==='ray') {
        take(0,enemy);await f.advance(.14);take(1,enemy);f.attack();await f.advance(.85);
        take(2,enemy);take(2,enemy);await f.advance(1.65);
        take(0,{x:p.x+4,z:p.z});await f.advance(.6);
      } else if(id==='magallan') {
        take(1,enemy);await f.advance(.15);take(2,p);await f.advance(5.05);take(0,p);await f.advance(.8);
        p.skillCd[1]=0;take(1,enemy);await f.advance(.1);take(2,enemy);f.attack();await f.advance(.8);
        p.skillCd[0]=0;take(0,p);await f.advance(.85);
        p.skillCd[1]=0;take(1,enemy);take(2,p);await f.advance(1.45);
      } else {
        take(0,enemy);f.attack();await f.advance(.8);
        take(1,enemy);await f.advance(.45);take(2,ally);await f.advance(3.25);
      }
      return {results,attackIntent,position:[p.x,p.z,enemy.x,enemy.z],events:f.events(),status:window.__TRIO209_CLIENT.status()};
    },id);
    console.log(id+' fixture',JSON.stringify(notes));
    await page.waitForTimeout(300);
    const audio=await page.evaluate(id=>window.__HERO_AUDIO194.status(id),id);
    const file=path.join(reportDir,id+'-battle.png');
    await page.screenshot({path:file,timeout:25000});
    assert.deepEqual(errors,[],id+' browser runtime errors');
    assert.deepEqual(requests,[],id+' failed asset requests');
    const received=new Set([...notes.events,...notes.status.recent]);
    for(const action of required[id])assert(received.has(action),id+' missing '+action+' '+JSON.stringify(notes));
    assert(notes.status.recent.includes(id+':attack'),id+' actual rendered basic attack '+JSON.stringify(notes));
    assert.deepEqual(audio.errors,[]);
    assert(audio.played.length,id+' playback '+JSON.stringify(audio));
    const cleanup=await page.evaluate(async()=>{const f=window.trioFixture209;f.p.hp=0;f.p.alive=false;await f.advance(.15);return window.__TRIO209_CLIENT.status();});
    assert.equal(cleanup.fields,0);assert.equal(cleanup.summons.filter(s=>s.id.startsWith('local23:')).length,0);
    return {passed:true,id,runtimeSHA256,initial,fixture,notes,audio:{loaded:audio.loaded,played:audio.played,errors:audio.errors},cleanup,errors,requests,
      screenshot:{file:path.relative(repo,file).replaceAll('\\','/'),sha256:digest(fs.readFileSync(file))}};
  } finally {await page.close();}
}
async function main(){
  fs.mkdirSync(reportDir,{recursive:true});
  const html=fs.readFileSync(path.join(game,'moba_single.html'),'utf8');
  const runtime=html.match(/data-runtime-05=["']assets\/(trio209-[a-f0-9]{16}\.js)["']/i)?.[1];
  assert(runtime,'Expected TRIO-209 runtime');
  const server=staticServer();await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const port=server.address().port;
  let browser;
  try {
    browser=await chromium.launch({channel:'msedge',headless:true,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--autoplay-policy=no-user-gesture-required']});
    const cases=[];
    for(const id of process.argv[4]?[process.argv[4]]:Object.keys(names)){
      const result=await runCase(browser,port,id,runtime);cases.push(result);
      fs.writeFileSync(path.join(reportDir,id+'-client.json'),JSON.stringify(result,null,2)+'\n');console.log(id+' PASS');
    }
    const report={runtime,passed:true,renderer:'Edge headless / SwiftShader',environment:'PC simulation',coverage:'Normal menu selection, quick practice and skill learn; controlled nearby actors through the existing expTest fixture. Original audio decoded/started; no hardware listening claim.',cases};
    fs.writeFileSync(path.join(reportDir,'client-battle.json'),JSON.stringify(report,null,2)+'\n');
  } finally {await browser?.close();await new Promise(resolve=>server.close(resolve));}
}
main().catch(err=>{console.error(err);process.exitCode=1;});
