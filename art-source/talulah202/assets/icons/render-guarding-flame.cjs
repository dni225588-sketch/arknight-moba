'use strict';
// Isolated icon export and size legibility review. No game files are changed.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const {chromium}=require('../../../../tools/browser-dependencies.cjs');
const dir=__dirname,root=path.resolve(dir,'../../../..'),svg=fs.readFileSync(path.join(dir,'guarding-flame-e.svg'));
const source='data:image/svg+xml;base64,'+svg.toString('base64');
const refs=[1,2,3].map(i=>'data:image/png;base64,'+fs.readFileSync(path.join(dir,`native-reference/skill_icon_skchr_oxi_${i}.png`)).toString('base64'));
const out=path.join(root,'reports/talulah202/icon-review');fs.mkdirSync(out,{recursive:true});
(async()=>{const browser=await chromium.launch({channel:'msedge',headless:true,args:['--disable-gpu','--no-first-run']});try{
 const page=await browser.newPage({viewport:{width:1000,height:510},deviceScaleFactor:1});
 await page.setContent(`<!doctype html><meta charset="utf-8"><style>body{margin:0;background:#15252a;color:#ecf3f1;font:15px sans-serif;padding:30px}h1{font-size:22px}p{color:#b9cac8}section{display:flex;align-items:end;gap:26px;margin:24px 0}.sample{display:flex;flex-direction:column;gap:8px}.row{display:flex;gap:8px}img{display:block;image-rendering:auto}.rail{background:#d6ded8;padding:12px;display:inline-flex;gap:6px}</style><h1>塔露拉 · 原创守护冲锋图标</h1><p>样稿：白色盾与火焰、左侧冲刺线。尺寸为实际像素，不包含按键与冷却 UI。</p><section>${[128,64,48,32].map(s=>`<div class="sample"><span>${s} × ${s}</span><img width="${s}" height="${s}" src="${source}"></div>`).join('')}</section><p>对照：本机游戏里的塔露拉三个原版技能图标；第四枚为原创。</p><div class="rail">${refs.map(s=>`<img width="64" height="64" src="${s}">`).join('')}<img width="64" height="64" src="${source}"></div>`);
 await page.locator('img').first().waitFor({state:'visible'});await page.screenshot({path:path.join(out,'guarding-flame-review.png')});
 await page.setContent(`<style>html,body{padding:0;margin:0;background:transparent}</style><img width="128" height="128" src="${source}">`);await page.locator('img').waitFor();
 await page.locator('img').screenshot({path:path.join(dir,'guarding-flame-e.png'),omitBackground:true});
 const png=fs.readFileSync(path.join(dir,'guarding-flame-e.png')),sha=x=>crypto.createHash('sha256').update(x).digest('hex');
 fs.writeFileSync(path.join(dir,'guarding-flame-e-manifest.json'),JSON.stringify({status:'original draft; compared against three local native Talulah skill icons; not integrated',svg:{file:'guarding-flame-e.svg',sha256:sha(svg)},png:{file:'guarding-flame-e.png',sha256:sha(png),width:128,height:128},reference:'native-reference/manifest.json',screenshots:'reports/talulah202/icon-review/guarding-flame-review.png'},null,2)+'\n');
 console.log(JSON.stringify({svgSHA256:sha(svg),pngSHA256:sha(png),preview:path.join(out,'guarding-flame-review.png')}));
}finally{await browser.close()}})().catch(e=>{console.error(e.stack);process.exitCode=1});
