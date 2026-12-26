'use strict';
// MAP-231-01. Real offline entry and separate pre-match photographs, never the same page.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require('./browser-dependencies.cjs'),W=require('./workflow.cjs');
const [tag,mode='all']=process.argv.slice(2);
assert(/^s[1-9]\d*$/.test(tag)&&['pc','mobile','still','others','all'].includes(mode),
  'node tools/check-duel231.cjs s1 [still|pc|mobile|others|all]');
const root=path.resolve(__dirname,'..'),read=f=>JSON.parse(fs.readFileSync(f));
const info=read(path.join(root,'.local/duel231',tag+'.json'));
assert(info.preview&&!info.formalRelease&&info.tag===tag&&info.game==='.local/duel231/'+tag+'/game');
const {meta,fp}=W.context(root,info),game=path.join(root,info.game);
const out=path.join(root,'reports/duel231',tag),base=read(path.join(root,'docs/releases/AIM-229-b4-source.json'));
fs.mkdirSync(out,{recursive:true});
for(const [file,hash] of Object.entries(info.critical))assert.equal(W.fileHash(path.join(game,file)),hash,file);
for(const field of ['coreSHA256','configSHA256','mapSHA256','solidsSHA256'])assert.equal(meta[field],base[field],field);
const art='sanguine231',duel='prts-duel149h',origin='https://duel231.invalid/';
const manifest=read(path.join(game,'assets-manifest.json')),map=read(path.join(game,'lan-config.json')).maps17[duel].map;
assert.equal(W.fileHash(path.join(game,'lan-config.json')),base.configSHA256);
assert.equal(manifest[meta.runtime].sha256,meta.runtimeSHA256);
const report={id:'MAP-231-01',mode,tag,at:new Date().toISOString(),scriptSHA256:W.fileHash(__filename),fingerprint:fp,
  environment:'Edge headless. Local assets. Mobile is simulated. Only still uses a temporary camera and instrumented runtime.',
  mapSHA256:W.sha(JSON.stringify(map)),solidsSHA256:W.sha(JSON.stringify(map.solids23)),cases:[],passed:false};

// Adapted from capture-duel220. Only the intercepted still-page response includes this function.
function setupStills(){
  if(local23||LAN.active||!window.__DUEL231)throw Error('Expected pre-match preview');
  window.__MAP_PERFORMANCE206?.setEnabled?.(false);
  const keep=new Set([mapDecor,sun,ambient]);
  for(const child of scene.children)if(child.isLight||child.userData.fountain18||child.userData.structure18)keep.add(child);
  const structures=MAP_OBJS.filter(o=>(o.isTower||o.isBase)&&o.mesh).map(o=>o.mesh);
  if(!structures.length)for(const team of ['A','E']){
    const place=(mesh,p)=>{mesh.position.set(p.x,0,p.z);structures.push(mesh)};
    place(makeBaseMesh(team).g,team==='A'?MAP.allyBase:MAP.enemyBase);
    for(const tower of MAP['towers'+team])place(makeTowerMesh(team,tower.inner).g,tower);
  }
  if(structures.length!==4)throw Error('Missing towers or bases');
  structures.forEach(o=>keep.add(o));
  window.still231=async function([file,w,h,span,elevation,yaw,offset,up]){
    for(const child of scene.children)if(!keep.has(child))child.visible=false;
    for(const o of structures)o.visible=true;
    mapDecor.visible=true;
    const center=offset*Math.SQRT1_2,a=yaw*Math.PI/180,e=elevation*Math.PI/180,v=span*h/w;
    const cam=new THREE.OrthographicCamera(-span/2,span/2,v/2,-v/2,.1,850);
    cam.position.set(center+385*Math.cos(e)*Math.cos(a),up+385*Math.sin(e),center+385*Math.cos(e)*Math.sin(a));
    if(elevation===90)cam.up.set(Math.SQRT1_2,0,-Math.SQRT1_2);
    cam.lookAt(center,up,center);cam.updateProjectionMatrix();cam.updateMatrixWorld(true);
    scene.updateMatrixWorld(true);performanceFullMap167();
    renderer.setRenderTarget(null);renderer.setPixelRatio(1);renderer.setSize(w,h,false);
    renderer.shadowMap.needsUpdate=true;renderer.info.reset();renderer.clear();renderer.render(scene,cam);
    const stats={calls:renderer.info.render.calls,triangles:renderer.info.render.triangles};
    const blob=await new Promise(resolve=>renderer.domElement.toBlob(resolve,'image/png'));
    const el=document.createElement('a');el.download=file+'.png';el.href=URL.createObjectURL(blob);el.click();
    setTimeout(()=>URL.revokeObjectURL(el.href),15000);
    return stats;
  };
  return {theme:window.__DUEL231,structures:structures.length,solids:SOLIDS.length,brushes:MAP.brushes.length,walls:MAP.walls23.length};
}
const cameras=[
  ['overhead',3456,1320,304,90,135,0,0],['vista',3456,1360,306,46,135,0,-2],
  ['center',1920,1080,100,52,128,0,0],['ally',1920,1080,109,43,111,-85,2],
  ['enemy',1920,1080,109,43,159,85,2],
  ['gate',1600,920,80,36,185,108,4],['player',1600,920,78,44.69,180,0,0]
];
async function run(browser,key,mapId=duel,style=art){
  const still=key==='still',mobile=key==='mobile',play=key==='pc'||mobile;
  const viewport=mobile?{width:940,height:440}:{width:1600,height:900};
  const page=await browser.newPage({viewport,deviceScaleFactor:1,hasTouch:mobile,isMobile:mobile,serviceWorkers:'block',acceptDownloads:true});
  const row={key,viewport,style,mapId,errors:[],shots:[],passed:false};
  report.cases.push(row);console.log(tag,key,'loading');page.setDefaultTimeout(95000);
  page.on('pageerror',e=>{row.errors.push(e.message);console.error(key,e.message)});
  page.on('console',m=>{if(m.type()==='error'&&/THREE\.WebGLProgram|GL_INVALID|shader\s+error/i.test(m.text()))row.errors.push(m.text())});
  const shoot=async label=>{
    const file=key+'-'+label+'.png',png=await page.screenshot({path:path.join(out,file),timeout:15000});
    row.shots.push({file,sha256:W.sha(png)});
  };
  try{
    await page.route('**/*',async route=>{
      try{
        const url=new URL(route.request().url());
        if(url.origin+'/'!==origin)return await route.abort();
        const file=decodeURIComponent(url.pathname.slice(1))||'moba_single.html';
        const top={'moba_single.html':'text/html;charset=utf-8','editor-map.js':'text/javascript','assets-manifest.json':'application/json'};
        const type=Object.hasOwn(top,file)?top[file]:file.startsWith('assets/')&&Object.hasOwn(manifest,file.slice(7))&&manifest[file.slice(7)].mime;
        if(!type){
          if(file.startsWith('assets/'))row.errors.push('Missing '+file);
          return await route.fulfill({json:{}});
        }
        let body=await fs.promises.readFile(path.join(game,file));
        if(file==='assets/'+meta.runtime){
          row.runtimeSHA256=W.sha(body);assert.equal(row.runtimeSHA256,meta.runtimeSHA256);
          if(still){
            const anchor='window.__EXPANSION.ready=true;',code=body.toString();
            assert.equal(code.split(anchor).length,2);
            body=Buffer.from(code.replace(anchor,()=>('window.setup231='+setupStills.toString()+';\n'+anchor)));
            row.instrumentedSHA256=W.sha(body);
          }
        }
        return await route.fulfill({contentType:type,body});
      }catch(e){
        if(!page.isClosed())row.errors.push(e.message);
        await route.abort().catch(()=>{});
      }
    });
    const params=new URLSearchParams({map:mapId,mobile:mobile?'1':'0'});
    if(style!==art)params.set('mapArt184',style);
    if(still)params.set('expTest','1');
    const press=async locator=>mobile?locator.tap({timeout:15000}):locator.click({timeout:15000});
    await page.goto(origin+'?'+params,{waitUntil:'domcontentloaded'});
    await page.waitForFunction(()=>window.__LOAD_UI?.failed||document.querySelector('[data-scheme-pick21="ark"]')||window.__V23?.ready&&!window.__LOAD_UI?.blocking);
    const scheme=page.locator('[data-scheme-pick21="ark"]');
    if(await scheme.isVisible())await press(scheme);
    await page.waitForFunction(()=>window.__LOAD_UI?.failed||window.__V23?.ready&&!window.__LOAD_UI?.blocking);
    assert(!await page.evaluate(()=>!!window.__LOAD_UI?.failed));
    assert.equal(row.runtimeSHA256,meta.runtimeSHA256);
    const card=page.locator('[data-map17="'+mapId+'"]');
    await card.waitFor({state:'attached'});
    row.clickedMap=await card.isVisible();if(row.clickedMap)await press(card);
    assert.equal(await card.getAttribute('aria-pressed'),'true');
    row.title=await card.locator('b').textContent();
    row.menu=await page.evaluate(()=>({studio:window.__STUDIO157.state(),test:!!window.__V23.test,art:window.MAP_ART184.active,
      themed:!!window.__DUEL231,mobile:document.documentElement.classList.contains('mobile149o')}));
    assert.equal(row.menu.studio.map,mapId);assert.equal(row.menu.studio.teamSize,mapId===duel?1:5);
    assert.equal(row.menu.art,style);assert.equal(row.menu.themed,style===art);assert.equal(row.menu.mobile,mobile);
    if(mapId===duel)assert.equal(row.menu.studio.solids,map.solids23.length);
    assert.match(row.title,style===art?/猩红长廊/:style==='legacy183'?/机关直道/:mapId===duel?/天律长廊/:/./);
    if(!still){assert(!row.menu.test);await shoot('menu')}
    if(still){
      row.scene=await page.evaluate(()=>window.setup231());
      assert.equal(row.scene.solids,map.solids23.length);
      const pt=({x,z})=>[(x+z)*Math.SQRT1_2,(z-x)*Math.SQRT1_2];
      assert.deepEqual(row.scene.theme.bases,[map.allyBase,map.enemyBase].map(pt));
      assert.deepEqual(row.scene.theme.towers,[...map.towersA,...map.towersE].map(pt));
      assert.deepEqual(row.scene.theme.brushes,map.brushes.map(pt));
      assert.equal(row.scene.theme.reliquaries.gates,2);assert.equal(row.scene.theme.reliquaries.chalices,6);assert.equal(row.scene.brushes,2);assert.equal(row.scene.walls,map.walls23.length);
      for(const spec of cameras){
        const [dl,stats]=await Promise.all([page.waitForEvent('download'),page.evaluate(spec=>window.still231(spec),spec)]);
        const file=spec[0]+'.png',dest=path.join(out,file);await dl.saveAs(dest);await dl.delete();
        const b=fs.readFileSync(dest);assert.equal(b.readUInt32BE(16),spec[1]);assert.equal(b.readUInt32BE(20),spec[2]);
        assert(stats.calls>0&&stats.triangles>0);row.shots.push({file,spec,...stats,sha256:W.sha(b)});console.log(file,stats);
      }
    }else if(play){
      await press(page.locator('#draftQuick149s'));
      await page.waitForFunction(()=>{
        const lan=window.__EXPANSION?.ready&&window.__EXPANSION.inspect().lan;
        return lan?.active&&lan.snapshot?.time>.1&&!window.__LOAD_UI?.blocking&&!document.querySelector('#select')?.getClientRects().length&&
          !document.querySelector('#matchDeployment:not([hidden])');
      },null,{timeout:150000});
      await page.waitForFunction(()=>window.__EXPANSION.inspect().lan.snapshot.units.some(u=>u.kind==='minion'&&u.alive&&u.team==='A'));
      row.match=await page.evaluate(()=>{
        const {map,lan}=window.__EXPANSION.inspect(),s=lan.snapshot;
        return {map,offline:!lan.room,time:s.time,art:window.MAP_ART184.active,roster:s.roster.map(({id,team,bot,hero})=>({id,team,bot,hero})),
          allies:s.units.filter(u=>u.alive&&u.kind==='minion'&&u.team==='A').length};
      });
      const m=row.match;
      assert(m.offline&&m.map===duel&&m.art===art&&m.roster.length===2&&m.allies>0);
      assert(m.roster.some(u=>u.team==='A'&&!u.bot&&u.id==='local23')&&m.roster.some(u=>u.team==='E'&&u.bot));
      await shoot('match');
    }
    assert.deepEqual(row.errors,[]);row.passed=true;console.log(key,'passed');
  }catch(e){row.failure=e.stack;await shoot('error').catch(()=>{});throw e}
  finally{await page.close()}
}
(async()=>{
  const browser=await chromium.launch({channel:'msedge',headless:true,args:['--mute-audio','--no-first-run','--disable-sync']});
  report.browser=browser.version();
  try{
    for(const key of ['still','pc','mobile'])if(mode==='all'||mode===key)await run(browser,key);
    if(mode==='all'||mode==='others'){
      await run(browser,'laterano',duel,'laterano216');
      await run(browser,'legacy',duel,'legacy183');
      await run(browser,'sanctuary','sanctuary-forest-185','laterano216');
    }
    report.passed=report.cases.every(c=>c.passed);
  }finally{await browser.close()}
})().catch(e=>{console.error(e.stack);process.exitCode=1})
  .finally(()=>fs.writeFileSync(path.join(out,mode+'.json'),JSON.stringify(report,null,2)+'\n'));

