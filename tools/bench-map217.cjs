'use strict';

const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const assert = require('node:assert/strict');
const { chromium } = require('./browser-dependencies.cjs');
const { setupSkirmish, finishSkirmish } = require('./warm214-skirmish.cjs');

const root = path.resolve(__dirname, '..');
const [receiptPath, style, label] = process.argv.slice(2);
assert(receiptPath && ['crown216', 'laterano216'].includes(style) && /^[a-z0-9-]+$/.test(label),
  'Usage: node tools/bench-map217.cjs <source receipt> <map art> <new run label>');
const sha = bytes => crypto.createHash('sha256').update(bytes).digest('hex');
const metadata = fs.readFileSync(path.resolve(root, receiptPath));
const source = JSON.parse(metadata);
const game = path.resolve(root, source.game);
const runtimeKey = 'assets/' + source.runtime;
const runtime = fs.readFileSync(path.join(game, runtimeKey));
assert.equal(sha(runtime), source.runtimeSHA256);
const manifest = JSON.parse(fs.readFileSync(path.join(game, 'assets-manifest.json')));
const out = path.join(root, 'reports', 'perf217', 'bench', label);
fs.mkdirSync(path.dirname(out), {recursive:true});
fs.mkdirSync(out);
const errors = [];
const report = {
  task: 'PERF-217', requirement: ['PERF-217-01','PERF-217-03'], runtimeSHA256: source.runtimeSHA256,
  harnessSHA256: sha(fs.readFileSync(__filename)), skirmishFixtureSHA256: sha(fs.readFileSync(require.resolve('./warm214-skirmish.cjs'))),
  receipt: receiptPath, receiptSHA256: sha(metadata), environment: 'Edge headless; actual WebGL device recorded at entry; local offline rapid practice with in-process asset routing',
  style, label, createdAt: new Date().toISOString(), stages: {}, errors,
  protocol: '1920x1080 DPR 1; fixed legal roster; real WASD; ten level-12 operators repositioned at mid for eight seconds of actual skills and hits. Shader and host cache states uncontrolled. Main renderer counters exclude auxiliary WebGL canvases.',
  passed: false
};
const save = () => fs.writeFileSync(path.join(out, 'report.json'), JSON.stringify(report, null, 2));
function metrics(numbers) {
  const values = numbers.filter(Number.isFinite).sort((a,b) => a-b);
  assert(values.length, 'No frames in sample');
  const p = q => values[Math.max(0, Math.ceil(values.length*q)-1)];
  return {n:values.length, p50:p(.5), p95:p(.95), p99:p(.99), max:values.at(-1),
    over50:values.filter(v=>v>50).length, over100:values.filter(v=>v>100).length};
}
// Only the disposable response gets this observer. The product file is hash checked on both sides.
function installBench() {
  const roster = ['wisdel','kaltsit','talulah','logos','ines','mon3tr','jian','silence2','gladiia','exusiai'];
  const originalStart = startLocal23;
  startLocal23 = function(options={}) {
    return originalStart.call(this, {...options, draftRoster149s:roster.map((hero,i)=>({
      id:i?'qa217-'+i:'local23', name:'QA '+i, hero, team:i<5?'A':'E', bot:!!i, summons:['flash','ignite']
    }))});
  };
  let seed = 0x2468ace1;
  const random = () => ((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  function seeded(fn) {
    return function(...args) {
      const original = Math.random;
      Math.random = random;
      try { return fn.apply(this,args); } finally { Math.random = original; }
    };
  }
  const proto = CORE23.Match.prototype;
  proto.tick = seeded(proto.tick);
  proto.intent = seeded(proto.intent);
  CORE23.Match = new Proxy(CORE23.Match, {construct(target, args, newTarget) {
    return seeded(()=>Reflect.construct(target,args,newTarget))();
  }});
  let sample = null;
  const originalFrame = frame;
  frame = function(now) {
    if (!sample) return originalFrame.apply(this,arguments);
    const reset = renderer.info.autoReset;
    renderer.info.autoReset = false;
    renderer.info.reset();
    const t = performance.now();
    try {return originalFrame.apply(this,arguments);} finally {
      const info = renderer.info.render;
      sample.push([now,performance.now()-t,info.calls,info.triangles,charX,charZ]);
      renderer.info.autoReset = reset;
    }
  };
  window.__bench217 = {
    begin(){sample=[];},
    end(){const data=sample;sample=null;return data;},
    state() {
      const gl = renderer.getContext(), ext = gl.getExtension('WEBGL_debug_renderer_info');
      const m = window.__V23.test.match(), counts = {};
      scene.traverse(o=>{if(o.isMesh) counts[o.isInstancedMesh?'instancedMesh':'mesh']=(counts[o.isInstancedMesh?'instancedMesh':'mesh']||0)+1;});
      return {
        gl:ext && gl.getParameter(ext.UNMASKED_RENDERER_WEBGL), glVendor:ext && gl.getParameter(ext.UNMASKED_VENDOR_WEBGL),
        scheme:SET21.scheme, map:m.map.id, style:window.MAP_ART184.active, roster:m.players.map(p=>p.hero), 
        local:!!local23, online:!!LAN.token, shaderChecks:renderer.debug?.checkShaderErrors,
        resolution:[renderer.domElement.width,renderer.domElement.height], pixelRatio:renderer.getPixelRatio(),
        scene:counts, programs:renderer.info.programs.length, geometries:renderer.info.memory.geometries, textures:renderer.info.memory.textures, time:m.t
      };
    }
  };
}
const anchor = 'window.__EXPANSION.ready=true;';
const code = runtime.toString();
assert.equal(code.split(anchor).length, 2);
const payload = Buffer.from(code.replace(anchor, ()=> '(' + installBench.toString() + ')();\n' + anchor));
report.payloadSHA256 = sha(payload);
async function bench() {
  const browser = await chromium.launch({channel:'msedge', headless:true, args:['--mute-audio','--no-first-run','--disable-sync','--disable-component-update']});
  try {
    const page = await browser.newPage({viewport:{width:1920,height:1080},deviceScaleFactor:1,serviceWorkers:'block'});
    report.browser = browser.version();
    page.on('pageerror',e=>errors.push(e.stack||e.message));
    page.on('console',m=>{if(m.type()==='error' && /THREE\.WebGLProgram|VALIDATE_STATUS|shader\s+error|GL_INVALID|ERROR:\s*\d+:\d+/i.test(m.text())) errors.push(m.text());});
    page.setDefaultTimeout(90000);
    await page.route('**/*', async route=>{
      const url = new URL(route.request().url());
      if(url.hostname!=='bench217.invalid')return route.abort();
      const name=decodeURIComponent(url.pathname.slice(1))||'moba_single.html';
      if(name.startsWith('api/'))return route.fulfill({json:{}});
      const file=path.resolve(game,name);
      if(!file.startsWith(game+path.sep))return route.abort();
      let mime;
      if(name==='moba_single.html')mime='text/html;charset=utf-8';
      else if(name==='editor-map.js')mime='text/javascript;charset=utf-8';
      else if(name==='assets-manifest.json')mime='application/json';
      else if(name.startsWith('assets/'))mime=manifest[name.slice(7)]?.mime;
      if(!mime)return route.fulfill({status:404,body:''});
      return route.fulfill({contentType:mime,body:name===runtimeKey?payload:await fs.promises.readFile(file)});
    });
    await page.addInitScript(()=>{
      localStorage.setItem('ark-scheme-chosen','1');
      localStorage.setItem('ark_music_v2',JSON.stringify({enabled:false}));
    });
    const start=Date.now();
    await page.goto('https://bench217.invalid/?map=sanctuary-forest-185&mapArt184='+style+'&mobile=0&expTest=1',{waitUntil:'domcontentloaded'});
    await page.waitForFunction(()=>window.__V23?.ready&&!window.__LOAD_UI?.blocking&&window.__bench217);
    await page.evaluate(()=>window.__SCHEME21.set('ark'));
    await page.locator('.heroCard').filter({hasText:'维什戴尔'}).first().click();
    report.menuMs=Date.now()-start;
    const entry=Date.now();
    await page.locator('#draftQuick149s').click();
    await page.waitForFunction(()=>{const d=document.getElementById('matchDeployment');return window.__V23?.test?.match?.()&&(!d||d.hidden)&&getComputedStyle(document.getElementById('select')).display==='none'&&!window.__LOAD_UI?.blocking&&!window.__PERFORMANCE204_WARMUP?.status?.().active;});
    report.entryMs=Date.now()-entry;
    const initial=report.entry=await page.evaluate(()=>window.__bench217.state());
    assert(initial.gl&&!/software|swiftshader|llvmpipe|basic render/i.test(initial.gl),'Hardware renderer required: '+initial.gl);
    assert.equal(initial.style,style);
    assert.equal(initial.scheme,'ark');
    assert(initial.local&&!initial.online&&initial.shaderChecks!==false);
    assert.deepEqual(initial.roster,['wisdel','kaltsit','talulah','logos','ines','mon3tr','jian','silence2','gladiia','exusiai']);
    console.log(label,initial.gl,initial.resolution,'entry',report.entryMs);
    async function sample(name, action) {
      await page.evaluate(()=>window.__bench217.begin());
      await action();
      const rows=await page.evaluate(()=>window.__bench217.end());
      assert(rows.length>=20,'Too few frames: '+name);
      const intervals=rows.slice(1).map((row,i)=>row[0]-rows[i][0]);
      const bytes=Buffer.from(JSON.stringify(rows));
      fs.writeFileSync(path.join(out,name+'.json'),bytes);
      const stage={frames:metrics(intervals),cpu:metrics(rows.map(r=>r[1])),drawCalls:metrics(rows.map(r=>r[2])),triangles:metrics(rows.map(r=>r[3])),
        pathDistance:rows.slice(1).reduce((s,r,i)=>s+Math.hypot(r[4]-rows[i][4],r[5]-rows[i][5]),0),durationMs:rows.at(-1)[0]-rows[0][0],rawSHA256:sha(bytes)};
      report.stages[name]=stage;
      save();
      console.log(label,name,stage.frames,'calls',stage.drawCalls.p50,'tri',stage.triangles.p50);
      return stage;
    }
    await sample('opening',()=>page.waitForTimeout(6000));
    const walk=await sample('walking',async()=>{
      await page.evaluate(()=>document.activeElement?.blur());
      for(const key of ['KeyW','KeyD','KeyS','KeyA']) {
        await page.keyboard.down(key);
        try{await page.waitForTimeout(1750);}finally{await page.keyboard.up(key);}
      }
    });
    assert(walk.pathDistance>3,'Route did not move: '+walk.pathDistance);
    await sample('skirmish',async()=>{
      await page.evaluate(setupSkirmish);
      await page.waitForTimeout(8000);
    });
    report.combat=await page.evaluate(finishSkirmish);
    assert(report.combat.hits>0 && report.combat.attackers>=3 && report.combat.teams===2, 'No real hits');
    report.end=await page.evaluate(()=>window.__bench217.state());
    report.screenshotSHA256=sha(await page.screenshot({path:path.join(out,'match.png')}));
    assert.deepEqual(errors,[]);
    assert.equal(sha(fs.readFileSync(path.join(game,runtimeKey))),source.runtimeSHA256);
    report.passed=true;
  } finally {await browser.close();}
}
bench().catch(e=>{report.error=e.stack;console.error(e);process.exitCode=1;}).finally(save);

