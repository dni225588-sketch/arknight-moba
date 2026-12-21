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
const [style, tag, label] = process.argv.slice(2);
assert(['crown216','laterano216'].includes(style) && /^(?:current|[cl]\d+)$/.test(tag) && /^[a-z0-9-]+$/.test(label));
const pointer = require('../.local/' + style + '/' + tag + '.json');
const meta = W.context(root, pointer).meta;
const out = path.join(root, 'reports/perf217', label);
fs.mkdirSync(out);
const port = style === 'crown216' ? 19826 : 19836;
const host = 'http://127.0.0.1:' + port;
const url = host + '/?map=sanctuary-forest-185&mapArt184=' + style;
const report = {task:'PERF-217', style, tag:pointer.tag, url, runtimeSHA256:meta.runtimeSHA256,
  harnessSHA256:W.fileHash(__filename), environment:'Edge desktop, loopback, offline quick practice, stock resources', errors:[], passed:false};
async function run() {
  const child = spawn(process.execPath, ['tools/start-' + style + '.cjs', String(port), tag],
    {cwd:root, windowsHide:true, stdio:['ignore','pipe','pipe']});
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
    const page = await browser.newPage({viewport:{width:1920,height:1080},deviceScaleFactor:1});
    page.on('pageerror', e=>report.errors.push(e.message));
    page.on('console', m=>{ if(m.type()==='error' && /THREE\.WebGLProgram|VALIDATE_STATUS|shader\s+error|GL_INVALID/i.test(m.text())) report.errors.push(m.text()); });
    page.setDefaultTimeout(90000);
    await page.addInitScript(()=>localStorage.setItem('ark-scheme-chosen','1'));
    const bytes = page.waitForResponse(r=>r.url().split('?')[0].endsWith('/'+meta.runtime)).then(r=>r.body()).then(W.sha);
    await page.goto(url,{waitUntil:'domcontentloaded'});
    await page.waitForFunction(()=>window.__V23?.ready && !window.__LOAD_UI?.blocking);
    report.servedSHA256 = await bytes;
    assert.equal(report.servedSHA256, meta.runtimeSHA256);
    await page.locator('.heroCard').filter({hasText:'维什戴尔'}).first().click();
    await page.locator('#draftQuick149s').click();
    await page.waitForFunction(()=>getComputedStyle(document.getElementById('select')).display==='none' && (!document.getElementById('matchDeployment') || document.getElementById('matchDeployment').hidden) && document.getElementById('exitMatchButton149x')?.getClientRects().length &&
      !window.__LOAD_UI?.blocking && !window.__PERFORMANCE204_WARMUP.status().active);
    await page.waitForTimeout(1300);
    report.match = await page.evaluate(()=>{
      const playing=!!document.getElementById('exitMatchButton149x')?.getClientRects().length;
      const status=()=>window.__PERFORMANCE204_WARMUP.status();
      sessionStorage.removeItem('perf217-hidden');
      window.addEventListener('pagehide',()=>sessionStorage.setItem('perf217-hidden',JSON.stringify(status())),{once:true});
      return {origin:performance.timeOrigin, quickPractice:playing, style:window.MAP_ART184.active,
        testMode:!!window.__V23.test, warmup:status()};
    });
    assert.equal(report.match.style,style);
    assert(report.match.quickPractice && !report.match.testMode);
    report.screenshotSHA256 = W.sha(await page.screenshot({path:path.join(out,'match.png')}));
    await page.locator('#exitMatchButton149x').click();
    await page.locator('[data-exit-confirm149x]').click();
    await page.waitForFunction(old=>performance.timeOrigin!==old && window.__V23?.ready && !window.__LOAD_UI?.blocking &&
      getComputedStyle(document.getElementById('select')).display!=='none',report.match.origin);
    report.returned = await page.evaluate(()=>({origin:performance.timeOrigin,
      hidden:JSON.parse(sessionStorage.getItem('perf217-hidden')), menu:window.__PERFORMANCE204_WARMUP.status()}));
    for (const state of [report.returned.hidden,report.returned.menu]) {
      assert(state && !state.active && !state.cleanupPending && state.leases===0 && state.ownedGpuTextures===0);
    }
    assert.deepEqual(report.errors,[]);
    report.passed = true;
  } finally {
    try { await browser?.close(); } finally { if(child.exitCode===null) child.kill(); }
  }
}
run().catch(e=>{report.error=e.stack;process.exitCode=1;console.error(e);}).finally(()=>{
  fs.writeFileSync(path.join(out,'report.json'), JSON.stringify(report,null,2)+'\n');
  console.log(label,report.passed);
});
