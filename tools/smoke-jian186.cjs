'use strict';
/* 客户端冒烟：经 HTTP 加载（file:// 会因 canvas 跨域失败），确认锏出现在选人界面。 */
const path = require('node:path'), fs = require('node:fs');
const { chromium } = require('./browser-dependencies.cjs');
const EDGE = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const ROOT = path.resolve(__dirname, '..');
const PAGE = process.env.JIAN_URL || 'http://127.0.0.1:8787/';

(async () => {
  const browser = await chromium.launch({ headless: true, executablePath: EDGE, args: ['--mute-audio', '--no-sandbox'] });
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  const errors = [];
  page.on('pageerror', e => errors.push('pageerror: ' + e.message));
  page.on('console', m => { if (m.type() === 'error') errors.push('console: ' + m.text().slice(0, 150)); });
  await page.goto(PAGE, { waitUntil: 'load', timeout: 120000 });
  await page.waitForTimeout(9000);
  try { await page.click('text=LOL 方案', { timeout: 4000 }); } catch (e) { try { await page.click('text=PRTS 方案', { timeout: 3000 }); } catch (_) {} }
  await page.waitForTimeout(4000);
  const probe = await page.evaluate(() => {
    const txt = document.body.innerText || '';
    return {
      text_len: txt.length,
      text_has_jian: txt.includes('锏'),
      hero_cards: document.querySelectorAll('[data-hero]').length,
      canvas: document.querySelectorAll('canvas').length,
      title: document.title
    };
  });
  console.log(JSON.stringify(probe, null, 1));
  console.log('errors:', errors.length);
  for (const e of errors.slice(0, 5)) console.log('  ' + e);
  fs.mkdirSync(path.join(ROOT, '.local', 'smoke'), { recursive: true });
  await page.screenshot({ path: path.join(ROOT, '.local', 'smoke', 'jian186-select.png'), fullPage: false });
  await browser.close();
  process.exitCode = probe.text_has_jian ? 0 : 1;
})().catch(e => { console.error(e); process.exit(1); });
