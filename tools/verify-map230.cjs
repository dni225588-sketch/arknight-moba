'use strict';
// Rebuild the single file review copy from the same local sources used by index.html.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const {execFileSync}=require('node:child_process');
const {pathToFileURL}=require('node:url');
const assert=require('node:assert/strict');
const {chromium}=require('./browser-dependencies.cjs');
const root=path.resolve(__dirname,'..'), dir='art-source/map230/',out='reports/map230/';
const file=p=>path.join(root,p),read=p=>fs.readFileSync(file(p),'utf8');
const sha=p=>crypto.createHash('sha256').update(fs.readFileSync(file(p))).digest('hex');
const digest=p=>({path:p,sha256:sha(p)});
const delivery=out+'猩红谒厅.html';
const sources=[...['index.html','arena.png','geometry.js','scene.js'].map(n=>dir+n),'tools/geometry-map230.cjs','tools/verify-map230.cjs'].map(digest);
const geometry=JSON.parse(execFileSync(process.execPath,[file('tools/geometry-map230.cjs')],{encoding:'utf8'}));
assert(geometry.passed);
const image=fs.readFileSync(file(dir+'arena.png'));
assert.deepEqual([image.readUInt32BE(16),image.readUInt32BE(20)],[1254,1254]);
let html=read(dir+'index.html').replace('src="arena.png"',()=> 'src="data:image/png;base64,'+image.toString('base64')+'"');
for(const name of ['geometry.js','scene.js']){
  const tag='<script src="'+name+'"></script>';assert(html.includes(tag));
  html=html.replace(tag,()=>'<script>\n'+read(dir+name)+'\n</script>');
}
fs.mkdirSync(file(out),{recursive:true});
fs.writeFileSync(file(delivery),html);
const issues=[],views=[],exercises=[];
async function test(browser,width,height,mobile,source=false){
  const page=await browser.newPage({viewport:{width,height},hasTouch:mobile,isMobile:mobile,deviceScaleFactor:1,offline:true});
  page.setDefaultTimeout(6500);
  const key=width+'x'+height;
  const activate=async selector=>mobile?page.tap(selector):page.click(selector);
  const next=id=>activate('[data-id="'+id+'"]');
  const status=async value=>page.waitForFunction(v=>document.querySelector('#state').textContent===v,value);
  const snap=async name=>{
    await page.waitForTimeout(130);
    const output=out+name+'.png';
    await page.screenshot({path:file(output),fullPage:true});
    views.push({viewport:key,simulatedTouch:mobile,...digest(output)});
  };
  page.on('pageerror',err=>issues.push(key+': '+err.message));
  page.on('request',req=>{if(/^https?:/.test(req.url()))issues.push(key+':network')});
  try{
    await page.goto(pathToFileURL(file(source?dir+'index.html':delivery)).href);
    await page.waitForFunction(()=>document.querySelector('#art').naturalWidth===1254);
    await status('自由走位');
    const layout=await page.evaluate(()=>{
      const el=document.querySelector('aside');
      return {bodyX:document.body.scrollWidth-innerWidth,bodyY:document.body.scrollHeight-innerHeight,asideX:el.scrollWidth-el.clientWidth,
        asideY:el.scrollHeight-el.clientHeight,above:document.querySelector('#play').getBoundingClientRect().bottom<=innerHeight};
    });
    assert(layout.bodyX<=1&&layout.asideX<=1&&layout.above,JSON.stringify({key,layout}));
    if(source){await snap('source');return}
    const box=await page.locator('canvas').boundingBox();
    const aim=async (dx,dy)=>{
      const x=box.x+box.width*(.5+dx),y=box.y+box.height*(.5+dy);
      return mobile?page.touchscreen.tap(x,y):page.mouse.click(x,y);
    };
    if(!mobile){
      await snap('overview');
      await activate('#play');await status('处于红区');
      await page.keyboard.down('KeyD');
      await status('当前安全');
      await page.keyboard.up('KeyD');await status('成功避开');
      exercises.push('PC / 俯视 / 起手后键盘侧移，扇形方向保持锁定');
      await activate('#reset');await status('预演 · 处于红区');
      await activate('#battle');await snap('fan');
      await activate('#play');await status('被击中');
      exercises.push('PC / 战斗 / 扇形原地命中');
      await page.keyboard.press('Digit2');await status('预演 · 当前安全');
      await aim(0,0);await status('预演 · 处于红区');
      await page.waitForTimeout(600);
      await snap('battle');
      await activate('#play');await aim(.18,0);await status('成功避开');
      exercises.push('PC / 战斗 / 交叉血线场心向右脱离');
      await next(3);await activate('#reset');await snap('tide');
      await activate('#play');await aim(0,0);
      await page.waitForFunction(()=>document.querySelector('#state').textContent==='首波躲开 · 处于红区');
      await snap('return');await aim(-.23,0);await status('两波均已避开');
      exercises.push('PC / 战斗 / 双环先入后出');
      await page.keyboard.press('KeyR');await activate('#play');await status('被击中 1 波');
      exercises.push('PC / 战斗 / 双环不动仅中外环');
      await activate('#clean');assert.equal(await page.innerText('#clean span'),'显示标记');
      await activate('#plan');await snap('clean');await activate('#clean');
      await activate('#play');await activate('#play');await status('预演 · 处于红区');
      await page.keyboard.press('Escape');await status('自由走位');
      exercises.push('PC / 界面 / 纯净地图、取消、复位、模式和镜头切换');
    }else{
      await activate('#battle');await next(2);await status('预演 · 当前安全');
      await snap('touch-'+key);
      await aim(0,0);await status('预演 · 处于红区');await page.waitForTimeout(670);
      await activate('#play');
      if(width>height){
        const s=await page.context().newCDPSession(page);
        const point=[{x:box.width*.5,y:box.height*.5}];
        await s.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:point});
        await s.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:box.width*.76,y:box.height*.5}]});
        await s.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
        await status('成功避开');
        exercises.push(key+' / 模拟触屏 / 拖动离开交叉点');
      }else{
        await status('被击中');exercises.push(key+' / 模拟触屏 / 点按移动至场心并命中');
      }
      await activate('#reset');await status('预演 · 当前安全');await next(3);
      await activate('#plan');await snap('plan-'+key);
      exercises.push(key+' / 模拟触屏 / 复位、另选双环、返回俯视');
    }
  }catch(err){console.log(key,await page.innerText('aside'));await snap('failure-'+key);throw err}finally{await page.close()}
}
(async()=>{
  const browser=await chromium.launch({channel:'msedge',headless:true});
  const version=browser.version();
  try{
    await test(browser,1366,768,false,true);
    await test(browser,1366,768,false);
    await test(browser,844,390,true);
    await test(browser,390,844,true);
    await test(browser,667,375,true);
    assert.deepEqual(issues,[]);
    assert.equal(views[0].sha256,views[1].sha256,'Source and bundled renders differ');
    sources.forEach(({path,sha256})=>assert.equal(sha(path),sha256));
    const receipt={id:'MAP-230-01',passed:true,checkedAt:new Date().toISOString(),
      scope:'Offline map prototype only. Headless Edge. No combat engine or Android device.',version,
      sources,delivery:digest(delivery),geometry,exercises,views,issues};
    fs.writeFileSync(file(out+'report.json'),JSON.stringify(receipt,null,2)+'\n');
    console.log(JSON.stringify({passed:true,version,exercises,views:views.length,report:digest(out+'report.json')}));
  }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
