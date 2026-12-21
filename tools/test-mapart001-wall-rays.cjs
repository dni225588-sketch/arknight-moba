'use strict';
const fs = require('node:fs'), path = require('node:path'), assert = require('node:assert/strict'), crypto = require('node:crypto');
const {chromium} = require('./browser-dependencies.cjs');
const root = path.resolve(__dirname, '..'), [tag, port] = process.argv.slice(2);
assert(/^b[1-9]\d*$/.test(tag) && /^\d{2,5}$/.test(port));
const source = JSON.parse(fs.readFileSync(path.join(root, 'docs/releases/MAP-ART-001-' + tag + '-source.json')));
const url = 'http://127.0.0.1:' + port, probe = 'window.__EXPANSION.ready=true;', sha = data => crypto.createHash('sha256').update(data).digest('hex');
async function run() {
  const browser = await chromium.launch({channel:'msedge',headless:true,args:['--mute-audio','--disable-sync']});
  try {
    const ctx = await browser.newContext({viewport:{width:1440,height:810},deviceScaleFactor:1,serviceWorkers:'block'});
    await ctx.route('**/*', async route => {
      const req = new URL(route.request().url());
      if(req.origin !== url && !['data:','blob:'].includes(req.protocol)) return route.abort();
      if(req.pathname !== '/assets/'+source.runtime) return route.continue();
      const response = await route.fetch(), bytes = await response.body();
      assert.equal(sha(bytes), source.runtimeSHA256); const text = bytes.toString();
      assert.equal(text.split(probe).length,2); return route.fulfill({response,body:text.replace(probe,'window.wallQA001=source=>eval(source);'+probe)});
    });
    const page = await ctx.newPage();
    await ctx.addInitScript(()=>{localStorage.setItem('ark-scheme-chosen','1');localStorage.setItem('ark_music_v2',JSON.stringify({enabled:false}));});
    await page.goto(url+'/?expTest=1',{waitUntil:'domcontentloaded',timeout:120000});
    await page.waitForFunction(()=>window.__V23?.ready&&!window.__LOAD_UI?.blocking&&window.wallQA001&&window.__SCHEME21,null,{timeout:150000});
    await page.evaluate(()=>__SCHEME21.set('ark'));await page.locator('.heroCard').filter({hasText:'维什戴尔'}).first().click();await page.locator('#draftQuick149s').click();
    await page.waitForFunction(()=>{const d=document.getElementById('matchDeployment'); return window.__V23?.test?.match?.()&&(!d||d.hidden)&&getComputedStyle(document.getElementById('select')).display==='none'&&!window.__LOAD_UI?.blocking},null,{timeout:150000});
    const detail=await page.evaluate(()=>window.wallQA001(`(()=>{const aim=MAP.camps[0],cam=camera.clone(),dir=cam.getWorldDirection(new THREE.Vector3()),proj=cam.position.clone().addScaledVector(dir,-cam.position.y/dir.y);cam.position.x+=aim.x-proj.x;cam.position.z+=aim.z-proj.z;cam.updateMatrixWorld(true);renderer.render(scene,cam);
      const meshes=[]; mapDecor.traverseVisible(o=>{if(o.isMesh)meshes.push(o)});const masks=CHURCH186.lastReport.walls;
      const points=[[620,505],[620,493],[620,475],[620,521],[500,490],[840,505],[225,200],[255,196],[740,340]];
      return {map:MAP.id,wallCount:masks.length,fit:masks.map(w=>({id:w.id,foot:w.wallFoot001||null})),rows:points.map(([x,z])=>{const ray=new THREE.Raycaster();ray.setFromCamera(new THREE.Vector2(x/720-1,1-z/405),cam);const hits=ray.intersectObjects(meshes,false).slice(0,4);return {pixel:[x,z],hits:hits.map(h=>({name:h.object.name,y:h.point.y,x:h.point.x,z:h.point.z,role:h.object.userData.church186?.role||null,wall:MAP.walls23.find(w=>w.points&&Arena160.inside(h.point,w.points))?.id}))}})}})()`));
    const output=path.join(root,'reports/mapart001/wall-rays-'+tag+'.json');fs.writeFileSync(output,JSON.stringify({runtimeSHA256:source.runtimeSHA256,probeSHA256:sha(fs.readFileSync(__filename)),...detail},null,2),{flag:'wx'});
    console.log(output);
  } finally {await browser.close();}
}
run().catch(error=>{console.error(error);process.exitCode=1});
