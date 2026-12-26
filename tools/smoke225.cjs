'use strict';

// Exercise the actual loopback preview without the measurement build's roster,
// seed, response rewriting, test mode or instrumented frame callbacks.
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const {spawn} = require('node:child_process');
const {setTimeout: wait} = require('node:timers/promises');
const {chromium} = require('./browser-dependencies.cjs');
const W = require('./workflow.cjs');
const root = path.resolve(__dirname, '..');
const [style, device, label] = process.argv.slice(2),mobile=device==='mobile';
assert(['crown216','laterano216'].includes(style) && ['pc','mobile'].includes(device) && /^[a-z0-9-]+$/.test(label));
const pointer=require('../.local/rel225/candidate.json'),meta=W.context(root,pointer).meta;
const out=path.join(root,'reports/rel225', label);
fs.mkdirSync(out);
const port=style==='crown216'?19867:19868;
const host='http://127.0.0.1:'+port;
const params=new URLSearchParams();
if (mobile)params.set('mobile','1');
const url=host+'/'+(params.size?'?'+params:'');
const report = {task:'REL-225', style, device,version:meta.version, url, runtimeSHA256:meta.runtimeSHA256,
  harnessSHA256:W.fileHash(__filename), environment:'Edge '+device+', loopback, offline quick practice, stock resources', errors:[], passed:false};
async function run() {
  const home=path.join(out,'session');
  const env={...process.env,ARK_BIND_HOST:'127.0.0.1',ARK_PUBLIC_MODE:'0',ARK_MANAGED_HOST:'1',ARK_OPEN_BROWSER:'0'};
  for (const [key,folder] of Object.entries({ARK_LAN_LOG:'logs/server.log',ARK_BALANCE_SETTINGS_DIR:'balance',ARK_UI_SETTINGS_DIR:'ui',ARK_REPLAY_DIR:'replays',ARK_MAP_STUDIO_DIR:'maps'})){
    env[key]=path.join(home,folder);fs.mkdirSync(key==='ARK_LAN_LOG'?path.dirname(env[key]):env[key],{recursive:true});
  }
  const cwd=path.join(root,pointer.game);
  const child=spawn(process.execPath,[path.join(cwd,'lan-server.cjs'),'--port',String(port),'--managed-host'],{env,cwd,windowsHide:true,stdio:['ignore','pipe','pipe']});
  let log = '', browser;
  child.stdout.on('data', b => log += b);
  child.stderr.on('data', b => log += b);
  try {
    for (let i=0; i<100; i++) {
      assert.equal(child.exitCode, null, log);
      const html = await fetch(host + '/moba_single.html').then(r=>r.text()).catch(()=>null);
      if (html) {assert(html.includes(meta.runtime), 'Unexpected service on preview port'); break;}
      assert(i<99, 'Local preview did not start');
      await wait(150);
    }
    browser = await chromium.launch({channel:'msedge', headless:true, args:['--mute-audio','--disable-sync','--no-first-run']});
    const page = await browser.newPage({hasTouch:mobile,isMobile:mobile,viewport:mobile?{width:940,height:440}:{width:1920,height:1080},deviceScaleFactor:1});
    page.on('pageerror', e=>report.errors.push(e.message));
    page.on('console', m=>{ if(m.type()==='error' && /THREE\.WebGLProgram|VALIDATE_STATUS|shader\s+error|GL_INVALID/i.test(m.text())) report.errors.push(m.text()); });
    page.setDefaultTimeout(90000);
    await page.addInitScript(style=>{localStorage.setItem('ark-scheme-chosen','1');if(style==='crown216')localStorage.setItem('ark-map-art184',style);},style);
    const click=async l=>mobile?l.tap({timeout:12500}):l.click({timeout:12500});
    const bytes = page.waitForResponse(r=>r.url().split('?')[0].endsWith('/'+meta.runtime)).then(r=>r.body()).then(W.sha);
    await page.goto(url,{waitUntil:'domcontentloaded'});
    await page.waitForFunction(()=>window.__V23?.ready && !window.__LOAD_UI?.blocking);
    report.servedSHA256 = await bytes;
    assert.equal(report.servedSHA256, meta.runtimeSHA256);
    await click(page.locator('.heroCard').filter({hasText:'维什戴尔'}).first());
    await page.waitForTimeout(350);
    await page.screenshot({path:path.join(out,'roster.png')});
    await click(page.locator('#draftQuick149s'));
    await page.waitForFunction(()=>getComputedStyle(document.getElementById('select')).display==='none' && (!document.getElementById('matchDeployment') || document.getElementById('matchDeployment').hidden) && document.querySelector('#exitMatchButton149x:not([hidden]):is(html:not(.mobile149o) *),#mobileAttack149o:is(html.mobile149o *)')?.getClientRects().length &&
      !window.__LOAD_UI?.blocking && !window.__PERFORMANCE204_WARMUP.status().active);
    await page.waitForTimeout(1300);
    report.match = await page.evaluate(()=>{
      const gl=Array.from(document.querySelectorAll('canvas')).map(el=>el.getContext('webgl2')||el.getContext('webgl')).find(Boolean);
      const ext=gl?.getExtension('WEBGL_debug_renderer_info'),gpu=ext&&gl.getParameter(ext.UNMASKED_RENDERER_WEBGL);
      const playing=!!document.querySelector('#exitMatchButton149x:not([hidden]):is(html:not(.mobile149o) *),#mobileAttack149o:is(html.mobile149o *)')?.getClientRects().length;
      const status=()=>window.__PERFORMANCE204_WARMUP.status();
      sessionStorage.removeItem('perf217-hidden');
      window.addEventListener('pagehide',()=>sessionStorage.setItem('perf217-hidden',JSON.stringify(status())),{once:true});
      return {origin:performance.timeOrigin, quickPractice:playing,gpu, style:window.MAP_ART184.active,
        testMode:!!window.__V23.test, warmup:status()};
    });
    assert.equal(report.match.style,style);
    assert(report.match.gpu&&!/swiftshader|llvmpipe|software|basic render/i.test(report.match.gpu));
    assert(!report.match.warmup.errors.length);
    console.log('entry',report.match.gpu,report.match.warmup.timedOut);
    assert(report.match.quickPractice && !report.match.testMode);
    report.screenshotSHA256 = W.sha(await page.screenshot({path:path.join(out,'match.png')}));
    if(mobile)await click(page.locator('#mobileMenu149o'));
    await click(page.locator(mobile?'#exitMatchMobile149x':'#exitMatchButton149x'));
    await click(page.locator('[data-exit-confirm149x]'));
    await page.waitForFunction(old=>performance.timeOrigin!==old && window.__V23?.ready && !window.__LOAD_UI?.blocking &&
      getComputedStyle(document.getElementById('select')).display!=='none',report.match.origin);
    report.returned = await page.evaluate(()=>({origin:performance.timeOrigin,
      hidden:JSON.parse(sessionStorage.getItem('perf217-hidden')), menu:window.__PERFORMANCE204_WARMUP.status()}));
    for (const state of [report.returned.hidden,report.returned.menu]) {
      assert(state && !state.active && !state.cleanupPending && state.leases===0 && state.ownedGpuTextures===0);
    }
    assert.deepEqual(report.errors,[]);
    report.passed = true;
  } catch(err){try{await browser.contexts()[0].pages()[0].screenshot({path:path.join(out,'failure.png')});}catch{}throw err;} finally {
    try { await browser?.close(); } finally { if(child.exitCode===null) child.kill(); }
  }
}
run().catch(e=>{report.error=e.stack;process.exitCode=1;console.error(e);}).finally(()=>{
  fs.writeFileSync(path.join(out,'report.json'), JSON.stringify(report,null,2)+'\n');
  console.log(label,report.passed);
});
