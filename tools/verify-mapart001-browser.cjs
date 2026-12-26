'use strict';
const fs = require('node:fs'), path = require('node:path'), crypto = require('node:crypto');
const net = require('node:net'), cp = require('node:child_process'), assert = require('node:assert/strict');
const { chromium } = require('./browser-dependencies.cjs');
const root = path.resolve(__dirname, '..'), options = {};
for (const arg of process.argv.slice(2)) {
  const match = /^--(source|out|before|port|pits)=(.+)$/.exec(arg);
  assert(match && !Object.hasOwn(options, match[1]), 'Invalid option: ' + arg);
  options[match[1]] = match[2];
}
assert(options.source && options.out);
const receipt = path.resolve(root, options.source), meta = JSON.parse(fs.readFileSync(receipt)), game = path.resolve(root, meta.game);
const out = path.resolve(root, options.out), before = options.before && path.resolve(root, options.before);
assert(!fs.existsSync(out) && out.startsWith(path.resolve(root, 'reports/mapart001') + path.sep));
const port = Number(options.port || 19776), url = 'http://127.0.0.1:' + port, sha = bytes => crypto.createHash('sha256').update(bytes).digest('hex');
const runtimeFile = path.join(game, 'assets', meta.runtime), source = fs.readFileSync(runtimeFile, 'utf8'), anchor = 'window.__EXPANSION.ready=true;';
assert.equal(sha(source), meta.runtimeSHA256); assert.equal(source.split(anchor).length, 2);
const injected = source.replace(anchor, 'window.__MAP_ART_QA=source=>eval(source);\n' + anchor);
const config = JSON.parse(fs.readFileSync(path.join(game, 'lan-config.json')));
assert.equal(sha(JSON.stringify(config.map)), meta.mapSHA256); assert.equal(sha(JSON.stringify(config.solids)), meta.solidsSHA256);
const positions = [
  ['blue-base', '蓝方基地', [-112, -112]], ['red-base', '红方基地', [112,112]],
  ['mid', '中路石道', [-38,-38]], ['crossing', '中央河口', [0,0]],
  ['jungle', '野区营地', [config.map.camps[0].x,config.map.camps[0].z]], ['river-bank', '上河岸墙', [-66,66]]
];
if(options.pits!==undefined){
  assert.equal(options.pits,'1');
  for(const [id,label] of [['baron','大型首领坑'],['dragon','元素龙坑']]){
    const objective=config.map.objectives.find(entry=>entry.epic163===id);
    assert(objective&&Number.isFinite(objective.x)&&Number.isFinite(objective.z));
    positions.push([id,label,[objective.x,objective.z]]);
  }
}
const wait = ms => new Promise(resolve => setTimeout(resolve, ms));
const report = { schema:1, taskId:'MAP-ART-001', passed:false, createdAt:new Date().toISOString(), source:options.source,
  sourceSHA256:sha(fs.readFileSync(receipt)), harnessSHA256:sha(fs.readFileSync(__filename)), runtimeSHA256:meta.runtimeSHA256,
  mapSHA256:meta.mapSHA256,solidsSHA256:meta.solidsSHA256, injectedQAOnlySHA256:sha(injected), errors:[], shaderErrors:[], views:[],
  limitations:['Normal menu and HUD screenshot; atlas images use the main Three renderer, without DOM/Spine overlays, at gameplay zoom and the same camera angle. Dynamic world objects may differ between runs.',
    'Frame intervals cover a short stationary opening sample on headless hardware Edge. No claim of full-match FPS, moving or native/phone performance. Static draw counts exclude other renderers.'] };
let browser, child;
const readStore = (file, bytes) => { fs.writeFileSync(path.join(out,file),bytes,{flag:'wx'}); return { file,sha256:sha(bytes),bytes:bytes.length }; };
const env = { ...process.env, ARK_BIND_HOST:'127.0.0.1', ARK_OPEN_BROWSER:'0', ARK_LAN_LOG:path.join(out,'server.log'), ARK_BALANCE_SETTINGS_DIR:path.join(out,'balance'),ARK_UI_SETTINGS_DIR:path.join(out,'ui'),ARK_MAP_STUDIO_DIR:path.join(out,'maps'),ARK_REPLAY_DIR:path.join(out,'replays') };
fs.mkdirSync(out, {recursive:true});
async function drawComparison() {
  const previous = JSON.parse(fs.readFileSync(path.join(before,'report.json')));
  assert(previous.passed && previous.mapSHA256===report.mapSHA256 && previous.solidsSHA256===report.solidsSHA256);
  const sheet = await browser.newPage({viewport:{width:1320,height:920},deviceScaleFactor:1});
  const png = (directory,item) => {const bytes=fs.readFileSync(path.join(directory,item.file));assert.equal(sha(bytes),item.sha256);return 'data:image/png;base64,'+bytes.toString('base64');};
  const rows=report.views.map((entry,index)=>{
    const original=previous.views[index];assert.equal(original.id,entry.id);
    assert.deepEqual(original.camera.map(n=>+n.toFixed(5)),entry.camera.map(n=>+n.toFixed(5)),entry.id+' camera mismatch');
    return '<section><h3>'+String(index+1).padStart(2,'0')+'　'+entry.label+'</h3><div><img src="'+png(before,original.image)+'"><img src="'+png(out,entry.image)+'"></div></section>';
  });
  await sheet.setContent('<meta charset="utf-8"><style>*{box-sizing:border-box}body{margin:0;background:#f4f1e9;color:#283c40;font:16px "Microsoft YaHei",sans-serif;padding:34px}header{border-top:5px solid #37746c;padding-top:18px}small,b{font:600 12px Consolas,monospace;letter-spacing:2px;color:#396762}h1{margin:8px 0 18px;font-size:30px}p,section div{display:grid;grid-template-columns:1fr 1fr;gap:12px}p span{padding:10px 0;border-top:1px solid #b9b7a8}section{margin:0 0 16px}h3{font-size:16px;font-weight:600;margin:4px 0 7px}img{width:100%;display:block}footer{border-top:1px solid #b9b7a8;padding-top:12px} </style><header><small>FIELD ATLAS　/　01</small><h1>圣堂遗迹 · 地图美术对照</h1></header><p><span>原版　/　PERF-005</span><span>新版　/　MAP-ART-001</span></p>'+rows.join('')+'<footer>同地图、同镜头、实机浏览器渲染　｜　开发预览</footer>');
  await sheet.locator('img').evaluateAll(async images=>Promise.all(images.map(img=>img.decode())));
  const metrics=await sheet.locator('section').evaluateAll(sections=>sections.map(section=>{
    const imgs=section.querySelectorAll('img'),canvas=document.createElement('canvas');canvas.width=imgs[0].naturalWidth;canvas.height=imgs[0].naturalHeight;
    const ctx=canvas.getContext('2d',{willReadFrequently:true}),data=Array.from(imgs,img=>{ctx.drawImage(img,0,0);return ctx.getImageData(0,0,canvas.width,canvas.height).data});
    let substantial=0,sum=0;for(let index=0;index<data[0].length;index+=4){const delta=[0,1,2].map(channel=>Math.abs(data[0][index+channel]-data[1][index+channel]));if(Math.max(...delta)>10)substantial++;sum+=delta[0]+delta[1]+delta[2];}
    return{pixels:canvas.width*canvas.height,fractionOver10:substantial/(canvas.width*canvas.height),meanAbsoluteRGB:sum/(canvas.width*canvas.height*3)};
  }));
  report.comparison={baselineSHA256:previous.runtimeSHA256, atlas:readStore('map-comparison.jpg',await sheet.screenshot({fullPage:true,type:'jpeg',quality:90})), views:report.views.map((row,index)=>({id:row.id,...metrics[index],calls:[previous.views[index].calls,row.calls],triangles:[previous.views[index].triangles,row.triangles]}))};
  await sheet.close();
}
async function run() {
  assert(Number.isInteger(port)&&port>=1024&&port<=65535);
  await new Promise((resolve,reject)=>{const socket=net.createServer();socket.once('error',reject);socket.listen(port,'127.0.0.1',()=>socket.close(resolve));});
  child=cp.spawn(process.execPath,[path.join(game,'lan-server.cjs'),'--managed-host','--port',String(port)],{cwd:game,env,windowsHide:true,stdio:'ignore'});
  for(let retry=0;;retry++){try{if((await fetch(url+'/api/status')).ok)break;}catch{}assert(retry<100&&child.exitCode===null,'Local server did not start');await wait(100);}
  browser=await chromium.launch({channel:'msedge',headless:true,args:['--mute-audio','--no-first-run','--disable-sync','--disable-component-update']});report.browser=browser.version();
  const ctx=await browser.newContext({viewport:{width:1440,height:810},deviceScaleFactor:1,serviceWorkers:'block'});
  await ctx.route('**/*',route=>{const req=new URL(route.request().url());if(req.origin===url&&decodeURIComponent(req.pathname)==='/assets/'+meta.runtime)return route.fulfill({body:injected,contentType:'application/javascript; charset=utf-8'});return (req.origin===url||['blob:','data:'].includes(req.protocol))?route.continue():route.abort();});
  await ctx.addInitScript(()=>{localStorage.setItem('ark-scheme-chosen','1');localStorage.setItem('ark_music_v2',JSON.stringify({enabled:false}));});
  const page=await ctx.newPage(),inside=snippet=>page.evaluate(code=>window.__MAP_ART_QA(code),snippet);
  page.on('pageerror',error=>report.errors.push(String(error)));
  page.on('console',msg=>{if(msg.type()==='error'&&/THREE\.WebGLProgram|GL_INVALID|VALIDATE_STATUS|shader\s+error/i.test(msg.text()))report.shaderErrors.push(msg.text());});
  await page.goto(url+'/?expTest=1',{waitUntil:'domcontentloaded',timeout:120000});
  await page.waitForFunction(()=>window.__V23?.ready&&!window.__LOAD_UI?.blocking&&window.__MAP_ART_QA&&window.__SCHEME21,null,{timeout:150000});
  await inside(`(()=>{const start=startLocal23;startLocal23=function(options={}){const heroes=['wisdel','kaltsit','talulah','logos','ines','mon3tr','jian','silence2','gladiia','exusiai'];return start.call(this,{...options,draftRoster149s:heroes.map((hero,index)=>({id:index===0?'local23':'mapart-'+index,name:'QA '+index,hero,team:index<5?'A':'E',bot:index!==0,summons:['flash','ignite']}))})};return true})()`);
  await page.evaluate(()=>__SCHEME21.set('ark'));
  await page.locator('.heroCard').filter({hasText:'维什戴尔'}).first().click();await page.locator('#draftQuick149s').click();
  await page.waitForFunction(()=>{const deploy=document.getElementById('matchDeployment');return window.__V23?.test?.match?.()&&(!deploy||deploy.hidden)&&getComputedStyle(document.getElementById('select')).display==='none'&&!window.__LOAD_UI?.blocking&&!window.__PERFORMANCE204_WARMUP?.status?.().active;},null,{timeout:150000});
  report.device=await inside(`(()=>{const gl=renderer.getContext(),extension=gl.getExtension('WEBGL_debug_renderer_info');return{renderer:extension?gl.getParameter(extension.UNMASKED_RENDERER_WEBGL):null,shaderValidation:renderer.debug.checkShaderErrors,map:MAP.id,local:!!local23&&!LAN.token,canvas:[renderer.domElement.width,renderer.domElement.height]}})()`);
  assert(report.device.renderer&&!/SwiftShader|llvmpipe|software/i.test(report.device.renderer));assert(report.device.local&&report.device.map===config.map.id&&report.device.shaderValidation!==false);
  report.frameIntervals=await page.evaluate(()=>new Promise(resolve=>{const intervals=[];let prior,start;function sample(now){start??=now;if(prior)intervals.push(now-prior);prior=now;if(now-start<3500)return requestAnimationFrame(sample);const sorted=intervals.slice().sort((a,b)=>a-b);resolve({seconds:(now-start)/1000,samples:sorted.length,p50:sorted[Math.floor(sorted.length*.5)],p95:sorted[Math.floor(sorted.length*.95)],over50:intervals.filter(ms=>ms>50).length,max:sorted.at(-1)});}requestAnimationFrame(sample);}));
  report.normalEntry=readStore('normal-game.png',await page.screenshot({timeout:30000}));
  for(const [id,label,position] of positions){
    const capture=await inside(`(()=>{const target=${JSON.stringify(position)},cam=camera.clone(),dir=cam.getWorldDirection(new THREE.Vector3());const projected=cam.position.clone().addScaledVector(dir,-cam.position.y/dir.y);cam.position.x+=target[0]-projected.x;cam.position.z+=target[1]-projected.z;cam.updateMatrixWorld(true);
      const prior=renderer.getRenderTarget(),reset=renderer.info.autoReset;try{renderer.setRenderTarget(null);renderer.info.autoReset=false;renderer.info.reset();renderer.clear();renderer.render(scene,cam);return{camera:[...cam.position.toArray(),...cam.quaternion.toArray(),cam.zoom,cam.left,cam.right,cam.top,cam.bottom],calls:renderer.info.render.calls,triangles:renderer.info.render.triangles,textures:renderer.info.memory.textures,data:renderer.domElement.toDataURL('image/png').split(',')[1]}}finally{renderer.setRenderTarget(prior);renderer.info.autoReset=reset}})()`);
    const {data,...rest}=capture;report.views.push({id,label,position,...rest,image:readStore(id+'.png',Buffer.from(data,'base64'))});
  }
  if(before)await drawComparison();
  assert.equal(report.errors.length,0,report.errors.join('; '));assert.equal(report.shaderErrors.length,0,report.shaderErrors.join('; '));
  assert.equal(sha(fs.readFileSync(runtimeFile)),meta.runtimeSHA256);report.passed=true;
}
run().catch(error=>{report.error=error.stack;process.exitCode=1;console.error(error);}).finally(async()=>{await browser?.close().catch(()=>{});if(child?.exitCode===null)child.kill();fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify({passed:report.passed,out,device:report.device,frameIntervals:report.frameIntervals,views:report.views.map(row=>[row.id,row.calls,row.triangles])}));});
