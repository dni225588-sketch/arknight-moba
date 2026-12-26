'use strict';
// Run from repository root with node tools/test-duke234-professions.cjs bN pc|mobile
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require('./browser-dependencies.cjs'),{spawn}=require('node:child_process');
const W=require('./workflow.cjs'),P=require('./duke234-professions.cjs');
const [tag,device,mode]=process.argv.slice(2),mobile=device==='mobile',probe=mode==='--probe';
assert(/^b[1-9]\d*$/.test(tag)&&['pc','mobile'].includes(device));
const root=path.resolve(__dirname,'..'),preview=require('../.local/duke234/'+tag+'.json'),ctx=W.context(root,preview),{meta,fp}=ctx;
const cwd=W.verifyGame(path.join(root,meta.game),ctx,{full:false}),read=rel=>fs.readFileSync(path.join(cwd,rel),'utf8');
const port=19861+Number(mobile),origin='http://127.0.0.1:'+port;
const output='reports/duke234/'+tag+'/profession'+(probe?'-probe':'')+'-'+device+'/'+Date.now(),out=path.join(root,output);
const env={...process.env,ARK_BIND_HOST:'127.0.0.1',ARK_OPEN_BROWSER:'0',ARK_PUBLIC_MODE:'0',ARK_MANAGED_HOST:'1'};
for(const [key,f] of Object.entries({ARK_LAN_LOG:'logs/server.log',ARK_BALANCE_SETTINGS_DIR:'balance',ARK_UI_SETTINGS_DIR:'ui',ARK_REPLAY_DIR:'replays',ARK_MAP_STUDIO_DIR:'maps'})){
  env[key]=path.join(out,'session',f);fs.mkdirSync(key==='ARK_LAN_LOG'?path.dirname(env[key]):env[key],{recursive:true});
}
const report={task:'BOSS-234-13',tag,device,passed:false,probe,runtimeSHA256:probe?null:fp.runtimeSHA256,fingerprint:fp,
  scriptSHA256:W.fileHash(__filename),method:'Headless Edge. Normal roster and BP. PC 1440x900 or simulated 940x440 touch. No Android, performance or server gameplay claims.',
  checks:[],shots:[],errors:[]};
const child=spawn(process.execPath,['lan-server.cjs','--port',String(port),'--managed-host'],{env,cwd,windowsHide:true,stdio:'ignore'});
let browser,page;
const wait=ms=>new Promise(ok=>setTimeout(ok,ms));
async function shot(name){
 const file=output+'/'+name+'.png';await page.screenshot({path:path.join(root,file)});
 report.shots.push({path:file,sha256:W.fileHash(path.join(root,file))});
}
const tap=selector=>mobile?page.locator(selector).tap():page.locator(selector).click();
const byKey=Object.fromEntries(Object.entries(JSON.parse(read('lan-config.json')).heroes).map(([k,h])=>[k,h.name]));
function same(set,expected){assert.deepEqual([...set].sort(),[...expected].sort())}
const expected=Object.keys(byKey);
assert.equal(expected.length,41);same(Object.keys(P.byHero),expected.concat('weedy'));
async function inspect(place,theme){
  const bp=place==='bp',row=bp?'.draftFilters149s':'#uRoles221';
  const data=await page.locator(row).evaluate(el=>{const rect=el.getBoundingClientRect();return {
    titles:[...el.children].map(b=>b.textContent),
    widths:[...el.children].map(b=>b.offsetWidth),width:el.clientWidth,scroll:el.scrollWidth,
    overflow:[...el.children].filter(b=>b.scrollWidth>b.clientWidth+2||b.getBoundingClientRect().right>rect.right+2).map(b=>b.textContent)
  }});
  report.checks.push({place,theme,...data});console.log(place,theme,data.width,data.scroll,data.overflow.join(' '));
  same(data.titles,P.tabs.map(t=>t[1]));
  await shot(place+'-'+theme);
  assert.deepEqual(data.overflow,[],place+' '+theme+' clipped');
  const listed=()=>page.evaluate(bp=>bp?[...document.querySelectorAll('[data-draft-hero149s]')].map(n=>n.dataset.draftHero149s):[...document.querySelectorAll('#selectCards .heroCard:not([data-ui-filtered])')].map(n=>n.querySelector('.hcName').textContent),bp);
  const all=bp?expected.concat('weedy'):expected;
  const names=keys=>bp?keys:keys.map(k=>byKey[k]);
  for(let i=1;i<=P.tabs.length;i++){
    const index=i%P.tabs.length,key=P.tabs[index][0];
    const selector=bp?'[data-draft-filter149s="'+key+'"]':'#uRole221-'+index;
    await tap(selector);assert.equal(await page.locator(selector).getAttribute('aria-pressed'),'true');
    same(await listed(),names(all.filter(k=>!index||P.byHero[k]===key)));
  }
  const input=page.locator(bp?'#draftSearch149s':'#uInput221');
  for(const [word,key] of [['医疗','medic'],['术士','caster'],['先锋','vanguard'],['阿斯卡纶','ascln'],['小刻','ceobe'],['塞雷娅','saria'],['Sanguinarch','duke234']]){
   await input.fill(word);same(await listed(),names(all.filter(k=>P.byHero[k]===key||k===key)));
  }
  await input.fill('');same(await listed(),names(all));
  if(!bp){
    if(!probe){
      for(const [key,name] of [['theresis','特雷西斯'],['duke','血魔大君']]){
        const badge=page.locator('#selectCards [data-'+key+'-lock]');
        await badge.evaluate(n=>n.closest('.heroCard').scrollIntoView({block:'center',behavior:'instant'}));await wait(75);
        const box=await badge.evaluate(n=>{
          const card=n.closest('.heroCard'),r=n.getBoundingClientRect(),c=card.getBoundingClientRect(),m=card.querySelector('.hcName').getBoundingClientRect(),d=document.getElementById('selectCards').getBoundingClientRect();
          return {badge:n.textContent,name:card.querySelector('.hcName').textContent,disabled:card.getAttribute('aria-disabled'),
            overlap:Math.max(0,Math.min(m.bottom,r.bottom)-Math.max(m.top,r.top)),visible:Math.max(0,Math.min(c.bottom,d.bottom,r.bottom)-Math.max(c.top,d.top,r.top)),
            nameVisible:Math.max(0,Math.min(c.bottom,d.bottom,m.bottom)-Math.max(c.top,d.top,m.top)),nameHeight:m.height,
            height:r.height,cardHeight:c.height,badgeY:r.top-c.top,nameY:m.top-c.top};
        });
        assert.equal(box.name,name);assert.equal(box.disabled,'true');assert.equal(box.badge,'通关试炼解锁');
        report.checks.push({theme,key,box});
        await shot('lock-'+key+'-'+theme);
        assert(box.overlap===0&&box.visible>=box.height-1&&box.nameVisible>=box.nameHeight-1,JSON.stringify({theme,key,box}));
      }
    }
    await tap('#uRole221-6');
    const mon=page.locator('#selectCards .heroCard').filter({has:page.locator('.hcName',{hasText:/^Mon3tr$/})});await(mobile?mon.tap():mon.click());
    await page.waitForFunction(()=>document.querySelector('.ddName')?.textContent==='Mon3tr');
    assert.equal(await page.locator('.ddRole').textContent(),'医疗');
    same(await listed(),names(['kaltsit','mon3tr']));
    await tap('#uRole221-0');
  }
}
async function run(){
  for(let i=0;i<80;i++){
    assert.equal(child.exitCode,null);
    if(await fetch(origin+'/moba_single.html').then(r=>r.ok).catch(()=>false))break;
    assert(i<79);await wait(180);
  }
  browser=await chromium.launch({channel:'msedge',headless:true,args:['--mute-audio','--no-first-run','--disable-sync']});
  page=await browser.newPage({viewport:mobile?{width:940,height:440}:{width:1440,height:900},deviceScaleFactor:1,isMobile:mobile,hasTouch:mobile});
  page.on('pageerror',e=>{report.errors.push(String(e.stack||e).slice(0,380));console.error(report.errors.at(-1))});
  if(probe){
    const html=P.patchProfessionHTML(read('moba_single.html')),runtime=P.patchProfessions(read('assets/'+meta.runtime));
    report.runtimeSHA256=W.sha(runtime);
    await page.route('**/moba_single.html*',route=>route.fulfill({contentType:'text/html; charset=utf-8',body:html}));
    await page.route('**/'+meta.runtime,route=>route.fulfill({contentType:'text/javascript; charset=utf-8',body:runtime}));
  }
  await page.addInitScript(()=>localStorage.setItem('ark-scheme-chosen','1'));
  const served=page.waitForResponse(r=>r.url().endsWith('/'+meta.runtime)&&r.ok(),{timeout:90000}).then(r=>r.body()).then(W.sha);
  await page.goto(origin+'/moba_single.html'+(mobile?'?mobile=1':''),{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.__V23?.ready&&!window.__LOAD_UI?.blocking&&document.getElementById('uRoles221'),null,{timeout:100000});
  report.servedSHA256=await served;assert.equal(report.servedSHA256,report.runtimeSHA256);
  const cards=await page.locator('#selectCards .heroCard').evaluateAll(cards=>cards.map(c=>[c.querySelector('.hcName').textContent,c.querySelector('.hcRole').textContent]));
  same(cards.map(a=>a[0]),Object.values(byKey));const nameById=Object.fromEntries(P.tabs);
  for(const [key,name] of Object.entries(byKey))assert.equal(new Map(cards).get(name),nameById[P.byHero[key]],name);
  report.cards=cards;
  const themes=['prts','champion','industrial','sanctum'];
  for(const place of ['roster','bp']){
    if(place==='bp'){
      await tap('#startBtn');
      await page.waitForFunction(()=>window.__DRAFT149S?.visible());
      await page.evaluate(()=>window.__DRAFT149S.openLocal({turnMs:300000}));
      await page.waitForFunction(()=>window.__DRAFT149S.state().turn?.seatId==='local23');
    }
    for(const theme of themes){
      await page.evaluate(theme=>window.__UI20.set(theme),theme);
      await wait(220);await inspect(place,theme);
    }
  }
  assert.deepEqual(report.errors,[]);
  report.passed=true;
}
console.log(output);
run().catch(async e=>{console.error(e.message);report.error=String(e.stack||e).slice(0,2300);process.exitCode=1;if(page)await shot('failure').catch(()=>{});}).finally(async()=>{
  await browser?.close().catch(()=>{});child.kill();fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(report,null,2)+'\n');console.log(output,report.passed);
});
