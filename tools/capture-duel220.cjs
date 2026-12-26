'use strict';
// Stills from one disposable, pre-match WebGL scene. The real runtime,
// camera controls and original game files on disk are never modified.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require('./browser-dependencies.cjs');
const {sha,fileHash}=require('./workflow.cjs');
const root=path.resolve(__dirname,'..');
const spec=(file,width,height,span,elevation=90,yaw=135,target=[0,0,0])=>({file,width,height,target,span,elevation,yaw});
const defaultCameras=[
  spec("overhead.png",5120,1920,307),
  spec("vista.png",4480,1728,315,47,135,[0,-4,0]),
  spec("center.png",2400,1480,102,52,127),
  spec("chapel.png",2400,1520,104,41,98,[-74.6,3,-74.6])
];
// This function is injected exclusively into the intercepted response held in
// memory by the capture page. Retain the scene's original sky, light and fog.
function detailSetup220() {
  const stadium=mapDecor.getObjectByName('拉特兰 / 天律长廊');
  if(!stadium?.userData.duel220||MAP_ART184.active!=='laterano216')throw Error('Laterano layer not initialized');
  if(local23||LAN.active)throw Error('Capture requires the pre-match scene');
  const keep=new Set([mapDecor,sun,ambient]);
  for(const child of scene.children) {
    if(child.isLight||child.userData.fountain18||child.userData.structure18)keep.add(child);
  }
  const facilities=[];
  for(const obj of MAP_OBJS)if((obj.isTower||obj.isBase)&&obj.mesh) {
    facilities.push(obj.mesh); keep.add(obj.mesh);
  }
  // The menu has no combat units. Instantiate the real structures exactly once
  // at their authored positions if the menu hasn't produced them itself.
  if(!facilities.length)for(const team of ['A','E']) {
    const base=team==='A'?MAP.allyBase:MAP.enemyBase;
    const core=makeBaseMesh(team).g;
    core.position.set(base.x,0,base.z);keep.add(core);facilities.push(core);
    for(const p of MAP['towers'+team]) {
      const tower=makeTowerMesh(team,p.inner).g;
      tower.position.set(p.x,0,p.z);keep.add(tower);facilities.push(tower);
    }
  }
  if(facilities.length!==4)throw Error('Incomplete structures: '+facilities.length);
  const cameraDistance=385;
  const diagnostic={map:MAP.id,art:MAP_ART184.active,structures:facilities.length,
    towers:facilities.map(mesh=>mesh.userData.crownTower216).filter(Boolean),
    duel:stadium.userData.duel220,sky:scene.background?.name||scene.background?.type||scene.background?.getHexString?.(),
    fog:scene.fog?.type||null,sun:sun.position.toArray(),sunIntensity:sun.intensity};
  // The production camera usually clips world chunks. A still must use its own
  // frustum, including geometry whose normal gameplay camera cannot reach.
  window.__MAP_PERFORMANCE206?.setEnabled?.(false);
  window.__duelStill220=async function(spec) {
    if(local23||LAN.active)throw Error('Unexpected active match during still capture');
    for(const child of scene.children)if(!keep.has(child)) child.visible=false;
    for(const obj of facilities)obj.visible=true;
    mapDecor.visible=true;
    const {width,height,elevation,yaw,span,target}=spec;
    const a=yaw*Math.PI/180,el=elevation*Math.PI/180,h=span*height/width;
    const camera=new THREE.OrthographicCamera(-span/2,span/2,h/2,-h/2,.1,850);
    camera.position.set(target[0]+cameraDistance*Math.cos(el)*Math.cos(a),
      target[1]+cameraDistance*Math.sin(el),target[2]+cameraDistance*Math.cos(el)*Math.sin(a));
    if(elevation===90)camera.up.set(Math.SQRT1_2,0,-Math.SQRT1_2);else camera.up.set(0,1,0);camera.lookAt(...target);
    camera.updateProjectionMatrix();camera.updateMatrixWorld(true);
    scene.updateMatrixWorld(true);performanceFullMap167();
    renderer.setRenderTarget(null);renderer.setPixelRatio(1);renderer.setSize(width,height,false);
    renderer.shadowMap.enabled=true;renderer.shadowMap.needsUpdate=true;
    renderer.info.reset();renderer.clear();renderer.render(scene,camera);
    if(renderer.domElement.width!==width||renderer.domElement.height!==height)throw Error('Canvas allocation mismatch');
    const stats={triangles:renderer.info.render.triangles,calls:renderer.info.render.calls,
      from:camera.position.toArray(),width:renderer.domElement.width,height:renderer.domElement.height};
    const blob=await new Promise(resolve=>renderer.domElement.toBlob(resolve,'image/png'));
    if(!blob)throw Error('PNG capture failed');
    const aTag=document.createElement('a');aTag.download=spec.file;
    aTag.href=URL.createObjectURL(blob);aTag.click();
    setTimeout(()=>URL.revokeObjectURL(aTag.href),15000);
    return stats;
  };
  return diagnostic;
}
async function captureDetails(options={}) {
  const info=options.info||JSON.parse(fs.readFileSync(path.join(root,'.local/duel220/'+(process.argv[2]||'current')+'.json'),'utf8'));
  assert.match(info.tag,/^d[1-9]\d*$/);assert.equal(info.game,'.local/duel220/'+info.tag+'/game');
  const game=path.join(root,info.game),dir=options.directory||path.join(root,'reports/duel220',info.tag);
  const cameras=options.cameras||defaultCameras;
  const get=file=>fs.readFileSync(path.join(game,file));
  const manifest=JSON.parse(get('assets-manifest.json')),map=JSON.parse(get('lan-config.json')).maps17['prts-duel149h'].map;
  assert.equal(sha(JSON.stringify(map)),JSON.parse(fs.readFileSync(path.join(root,info.source))).mapArt.duelSHA256);assert.equal(map.id,'prts-duel149h');
  const report={schema:1,id:'MAP-220',tag:info.tag,runtimeSHA256:info.fingerprint.runtimeSHA256,
    duelSHA256:sha(JSON.stringify(map)),fingerprint:info.fingerprint,scriptSHA256:fileHash(__filename),
    environment:'Edge, local WebGL, muted. Real pre-match map with a temporary camera. No LAN host or network.',
    shots:[],errors:[],passed:false};
  fs.mkdirSync(dir,{recursive:true});
  const browser=await chromium.launch({
    channel:'msedge',headless:true,args:['--mute-audio','--no-first-run','--disable-sync','--disable-component-update']
  });
  try {
    const page=await browser.newPage({viewport:{width:1440,height:900},deviceScaleFactor:1,
      serviceWorkers:'block',acceptDownloads:true});
    page.setDefaultTimeout(150000);
    page.on('console', m=>{if(m.type()==='error')console.error(m.text().slice(0,450))});
    page.on('pageerror',e=>{report.errors.push(e.stack||e.message);console.error('Page:',e.message);});
    await page.route('**/*',async route=>{
      try {
        const url=new URL(route.request().url());
        if(url.hostname!=='duel220.invalid')return await route.abort();
        const file=decodeURIComponent(url.pathname.slice(1))||'moba_single.html';
        if(file==='moba_single.html'||file==='editor-map.js'||file==='assets-manifest.json'){
          const mime=file.endsWith('.html')?'text/html;charset=utf-8':file.endsWith('.js')?'text/javascript;charset=utf-8':'application/json';
          return await route.fulfill({contentType:mime,body:get(file)});
        }
        if(file.startsWith('assets/')&&Object.hasOwn(manifest,file.slice(7))){
          const entry=manifest[file.slice(7)];
          let body=await fs.promises.readFile(path.join(game,file));
          if(file.endsWith(info.fingerprint.runtimeSHA256.slice(0,16)+'.js')){
            assert.equal(sha(body),report.runtimeSHA256);
            const anchor='window.__EXPANSION.ready=true;',s=body.toString('utf8');
            assert.equal(s.split(anchor).length,2);
            body=Buffer.from(s.replace(anchor,()=>('window.__duelSetup220='+detailSetup220.toString()+';\n'+anchor)));
            report.instrumentedSHA256=sha(body);
          }
          return await route.fulfill({contentType:entry.mime,body});
        }
        return await route.fulfill({status:200,json:{}});
      } catch(error) {
        if(!page.isClosed()){report.errors.push(String(error));await route.abort().catch(()=>{});}
      }
    });
    await page.addInitScript(()=>{
      localStorage.setItem('ark-scheme-chosen','1');
      localStorage.setItem('ark_music_v2',JSON.stringify({enabled:false}));
    });
    await page.goto('https://duel220.invalid/?map='+map.id+'&mapArt184=laterano216&mobile=0&expTest=1',{waitUntil:'domcontentloaded'});
    await page.waitForFunction(()=>window.__V23?.ready&&!window.__LOAD_UI?.blocking&&window.__duelSetup220&&window.__DUEL220?.city);
    report.scene=await page.evaluate(()=>window.__duelSetup220());
    assert.equal(report.scene.structures,4);assert.equal(report.scene.map,map.id);
    assert.equal(report.scene.towers.length,2);assert.equal(report.scene.duel.gameplay.solids,map.solids23.length);
    assert.equal(report.scene.duel.gardens.walls,4);assert.equal(report.scene.duel.chapels.chapels,2);
    if(options.validateScene)options.validateScene(report.scene);
    console.log('Scene ready:',info.tag,report.scene.art,report.scene.sun);
    for(const spec of cameras){
      const [dl,stats]=await Promise.all([page.waitForEvent('download'),page.evaluate(options=>window.__duelStill220(options),spec)]);
      const file=path.join(dir,spec.file);await dl.saveAs(file);await dl.delete();
      const bytes=fs.readFileSync(file);
      assert.equal(bytes.readUInt32BE(16),spec.width);assert.equal(bytes.readUInt32BE(20),spec.height);
      assert(stats.triangles>0&&stats.calls>0);
      report.shots.push({...spec,...stats,bytes:bytes.length,sha256:sha(bytes)});
      console.log(spec.file,spec.width+'x'+spec.height,stats.triangles,'triangles');
    }
    assert.equal(report.errors.length,0);assert.equal(report.shots.length,cameras.length);
    report.passed=true;
    return report;
  } catch(error) {
    report.failure=error.stack;
    throw error;
  } finally {
    await browser.close();
    fs.writeFileSync(path.join(dir,'details.json'),JSON.stringify(report,null,2)+'\n');
  }
}
module.exports={captureDetails};
if(require.main===module)captureDetails().catch(error=>{console.error(error.stack);process.exitCode=1;});
