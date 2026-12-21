'use strict';
const fs=require('node:fs'), path=require('node:path'), assert=require('node:assert/strict'), {chromium}=require('./browser-dependencies.cjs');
const W=require('./workflow.cjs'), root=path.resolve(__dirname,'..'),tag=process.argv[2]||'b2',port=Number(process.argv[3]||19771);
assert(/^b[1-9]\d*$/.test(tag)&&Number.isInteger(port)&&port>=1024&&port<=65535);
const baseURL='http://127.0.0.1:'+port,meta=require('../docs/releases/MAP-ART-001-'+tag+'-source.json');
const trial=process.argv[4]||'v1';assert(/^v[1-9]\d*$/.test(trial));
const dir=path.join(root,'reports/mapart001/wall-player-'+tag+'-'+trial);
assert(!fs.existsSync(dir));fs.mkdirSync(dir);
function place(target){
  const pointDistance=(p,q)=>Math.hypot(p.x-q.x,p.z-q.z);
  const walls=MAP.walls23.filter(w=>w.collision!==false&&w.blocking28!==false);
  let closest=null;
  for(const wall of walls)for(let index=0;index<wall.points.length;index++){
    const a=wall.points[index],b=wall.points[(index+1)%wall.points.length],dx=b.x-a.x,dz=b.z-a.z,len=Math.hypot(dx,dz);
    if(len<.4)continue;
    const edge={x:(a.x+b.x)/2,z:(a.z+b.z)/2},score=pointDistance(edge,target);
    if(closest&&score>=closest.score)continue;
    for(const sign of [1,-1]){const next={x:edge.x-sign*dz/len*1.35,z:edge.z+sign*dx/len*1.35};
      if(!local23.nav.walkClear24(next.x,next.z)||local23.nav.walkClear24(edge.x,edge.z))continue;
      const inBrush=MAP.brushes.some(brush=>CORE23.BRUSH9.contains(brush,next));
      if(inBrush)continue;
      closest={wall:wall.id,edge,next,score,clear:true,distance:pointDistance(edge,next)};break;
    }
  }
  if(!closest||closest.score>24)throw Error('No legal point near wall fixture');
  const player=local23.players.find(p=>p.id===LAN.id);
  Object.assign(player,closest.next,{dest:null,path:null,input:{x:0,z:0},target:null});
  if(pointDistance(player,closest.next)>.01)throw Error('Authoritative placement did not settle');
  syncLocal23();
  return {...closest,id:player.id,hero:player.hero};
}
async function run() {
  const browser=await chromium.launch({channel:'msedge',headless:true,args:['--mute-audio','--disable-sync']});
  const results=[],errors=[];
  try {
    const page=await browser.newPage({viewport:{width:1400,height:800},deviceScaleFactor:1});
    const original=await (await fetch(baseURL+'/assets/'+meta.runtime)).text();assert.equal(W.sha(original),meta.runtimeSHA256);
    const anchor='window.__EXPANSION.ready=true;';assert.equal(original.split(anchor).length,2);
    const payload=original.replace(anchor,'window.__wallFixture=('+place.toString()+');window.__wallState=()=>({x:charX,z:charZ,map:MAP.id,time:local23?.t});'+anchor);
    await page.route('**/*',route=>{const url=new URL(route.request().url());if(url.origin===baseURL&&url.pathname==='/assets/'+meta.runtime)return route.fulfill({body:payload,contentType:'text/javascript'});return url.origin===baseURL||['blob:','data:'].includes(url.protocol)?route.continue():route.abort();});
    page.on('pageerror',error=>errors.push(String(error)));
    await page.addInitScript(()=>{localStorage.setItem('ark-scheme-chosen','1');localStorage.setItem('ark_music_v2',JSON.stringify({enabled:false}));});
    await page.goto(baseURL+'/?expTest=1',{waitUntil:'domcontentloaded',timeout:120000});
    await page.waitForFunction(()=>window.__wallFixture&&window.__V23?.ready&&!window.__LOAD_UI?.blocking,null,{timeout:120000});
    await page.evaluate(()=>__SCHEME21.set('ark'));
    await page.locator('.heroCard').filter({hasText:'维什戴尔'}).first().click();await page.locator('#draftQuick149s').click();
    await page.waitForFunction(()=>window.__V23?.test?.match?.()&&!window.__LOAD_UI?.blocking&&(!document.querySelector('#matchDeployment')||document.querySelector('#matchDeployment').hidden)&&getComputedStyle(document.querySelector('#select')).display==='none'&&!window.__PERFORMANCE204_WARMUP?.status?.().active,null,{timeout:150000});
    await page.waitForFunction(()=>__wallState().time>6,null,{timeout:30000});
    for(const [name,target] of [['mid',{x:-38,z:-35}],['river',{x:-60,z:50}]]){
      const row=await page.evaluate(p=>__wallFixture(p),target);
      await page.waitForFunction(p=>Math.hypot(__wallState().x-p.x,__wallState().z-p.z)<1.4,row.next,{timeout:12000});
      await page.waitForTimeout(600);
      const file=name+'.png',png=await page.screenshot({path:path.join(dir,file)});
      results.push({name,fixture:row,state:await page.evaluate(()=>__wallState()),file,sha256:W.sha(png)});
    }
    assert.equal(errors.length,0,errors.join('; '));
    const report={passed:true,runtimeSHA256:meta.runtimeSHA256,payloadSHA256:W.sha(payload),results,errors,scope:'Normal PC menu with private local character placement in two legal positions; ordinary gameplay camera, HUD, fog and walls. Not continuous navigation or all orientations.'};
    fs.writeFileSync(path.join(dir,'report.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(results));
  } finally {await browser.close();}
}
run().catch(err=>{console.error(err);process.exitCode=1;});
