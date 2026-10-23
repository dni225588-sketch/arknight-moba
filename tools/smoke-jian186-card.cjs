'use strict';
/* 滚到选人列表末尾，确认锏卡片与头像渲染，并抓出 404 的 URL。 */
const path = require('node:path'), fs = require('node:fs');
const { chromium } = require('./browser-dependencies.cjs');
const EDGE = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const ROOT = path.resolve(__dirname, '..');

(async () => {
  const browser = await chromium.launch({ headless: true, executablePath: EDGE, args: ['--mute-audio', '--no-sandbox'] });
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  const missing = [];
  page.on('response', r => { if (r.status() === 404) missing.push(r.url()); });
  await page.goto(process.env.JIAN_URL || 'http://127.0.0.1:8787/', { waitUntil: 'load', timeout: 120000 });
  await page.waitForTimeout(9000);
  try { await page.click('text=LOL 方案', { timeout: 4000 }); } catch (e) { try { await page.click('text=PRTS 方案', { timeout: 3000 }); } catch (_) { } }
  await page.waitForTimeout(3500);
  // 选人卡片列表：找到包含「锏」的卡并滚到可见
  const found = await page.evaluate(() => {
    const all = [...document.querySelectorAll('*')].filter(e => e.children.length === 0 && (e.textContent || '').trim() === '锏');
    const el = all[0];
    if (!el) return null;
    el.scrollIntoView({ block: 'center' });
    const r = el.getBoundingClientRect();
    return { x: r.x, y: r.y, w: r.width, h: r.height, text: el.textContent };
  });
  await page.waitForTimeout(1200);
  console.log('card:', JSON.stringify(found));
  console.log('404s:', missing.length ? [...new Set(missing)].join(', ') : 'none');
  fs.mkdirSync(path.join(ROOT, '.local', 'smoke'), { recursive: true });
  const out = path.join(ROOT, '.local', 'smoke', 'jian186-card.png');
  await page.screenshot({ path: out });
  console.log('shot:', out);
  await browser.close();
  process.exitCode = found ? 0 : 1;
})().catch(e => { console.error(e); process.exit(1); });
