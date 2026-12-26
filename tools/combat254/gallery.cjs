'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),W=require('../workflow.cjs');
process.chdir(path.resolve(__dirname,'../..'));
const dir='reports/combat254/b4/',read=p=>JSON.parse(fs.readFileSync(p,'utf8'));
const review=read(dir+'review.json'),prev=read('docs/releases/PERF253-b4-source.json'),rc=read('docs/acceptance/COMBAT254-b4.json');
assert.equal(review.runtimeSHA256,rc.fingerprint.runtimeSHA256);
const relative=p=>path.relative(dir,p).replaceAll('\\','/');
const old=p=>'reports/combat254/'+p;
const audio=old('duke/'+prev.runtimeSHA256.slice(0,12)+'/desktop/1797860436251/');
assert.equal(read(audio+'report.json').audio.sha256,W.fileHash(audio+'first-q.wav'));
const refs=review.refs.pc;
const fig=(src,title,action=src)=>'<figure><a href="'+relative(action)+'" target="_blank"><img src="'+relative(src)+'" alt="'+title+'"></a><figcaption>'+title+'</figcaption></figure>';
const rows=[
 ['theresis','特雷西斯','E 护盾','原尺寸的 80%，绯红轮廓在浅色地砖上更清楚。护盾量和持续时间不变。'],
 ['hellagur','赫拉格','普攻','金色弯刀沿挥砍方向划过，去掉通用扇形。'],
 ['crownslayer','弑君者','普攻','直刺沿匕首方向收尖，交锋位置保留红金色短闪。'],
 ['qiubai','仇白','普攻','远距剑气改用攻击网格，带淡粉色刀锋。此处展示远距攻击。'],
 ['chongyue','重岳','普攻','将原素材的墨线、拳风和命中碎片分层绘制。']];
const grid=rows.map(([key,name,skill,desc])=>{
 const folder=old('compare/base/combat-pc-'+key+'/'),former=read(folder+'report.json');
 assert(former.passed&&former.runtimeSHA256===prev.runtimeSHA256);
 const s=key==='theresis'?'shield':'attack';
 const before=folder+s+'-detail.png',after=review.screens[key+'/pc'],mobile=review.screens[key+'/mobile-simulated'];
 const card=(src,label)=>fig(src,label,src.replace('-detail',''));
 return '<section><h2>'+name+'<small>'+skill+'</small></h2><p>'+desc+'</p><div class="pair">'+card(before,'调整前 · 电脑')+card(after,'本次预览 · 电脑')+'</div><details><summary>查看模拟手机画面</summary>'+card(mobile,'本次预览 · 模拟手机')+'</details></section>';
}).join('');
const sound=(p,title)=>'<div class="sound">'+title+'　'+read(p+'report.json').audio.rmsDB.toFixed(1)+' dBFS<audio preload="metadata" controls src="'+relative(p+'first-q.wav')+'"></audio></div>';
const html=`<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>灰烬交汇 · 战斗调整对照</title>
<style>
*{box-sizing:border-box}body{background:#0b1015;color:#f0f5f7;font:15px/1.6 "Microsoft YaHei",sans-serif;margin:0}
main{max-width:898px;margin:auto;padding:40px 22px 88px}header{border-top:3px solid #76dbd3;padding-top:16px}
h1,h2{line-height:1.3;margin:12px 0 6px} h1{font-size:clamp(26px,4vw,38px)}h2{font-size:22px}
small,b,summary,a{color:#84dbd6;font-size:13px;text-decoration:none}small{padding-left:12px}b{letter-spacing:2px;font:600 12px monospace}
p{margin:6px 0 14px;color:#b8c6d0}section{padding:14px 0 19px;border-top:1px solid #293943}.pair{display:grid;grid-template-columns:1fr 1fr;gap:14px}
figure,.sound{background:#151e25;margin:0;overflow:hidden}figure img{display:block;width:100%;height:auto}figcaption,.sound{padding:8px 12px;font-size:13px}
summary{cursor:pointer;padding:9px 0 0}details figure{width:min(410px,100%)}audio{display:block;width:100%;margin-top:8px}
a:hover{color:white}a:hover img{outline:2px solid #84dbd6;outline-offset:-2px}nav{display:flex;flex-wrap:wrap;gap:20px;padding-bottom:16px}
@media(max-width:620px){.pair{grid-template-columns:1fr;gap:10px}main{padding:22px 15px}}
</style><main><header><b>FIELD TEST　/　COMBAT254 · B4</b><h1>战斗调整对照</h1>
<p>本地试玩预览 · 点击画面查看完整截图。左右使用同一套测试站位，陪练干员随机，画面时点略有差异。</p>
<nav><a href="#duke">大君首 Q 试听 ↓</a><a href="#tower">维什戴尔锁塔 ↓</a><a href="#hook">歌蕾蒂娅判定 ↓</a><a href="review.json">复测记录 ↗</a></nav></header>
${grid}
<section id="duke"><h2>血魔大君<small>首 Q 试听</small></h2><p>试炼首 Q 的两层原声，按浏览器播放时序和增益重混。两份音频请使用相同的音量试听。</p>
<div class="pair">${sound(audio,'调整前')}${sound(refs.t,'本次预览')}</div>
<p>E 施放时对半径 12 内的敌人造成一次法术伤害，不伤建筑。血裔空闲时回到身边，发现目标后追击。</p>
<div class="pair">${fig(refs.u+'owner-e.png','施放 E · 范围冲击')}${fig(refs.u+'owner-follow.png','移动后 · 血裔回到身边')}</div></section>
<section id="tower"><h2>维什戴尔<small>锁塔</small></h2><p>本体普攻忽略目标塔自己的基座，仍受真实墙体和建筑保护限制。两端连续命中，塔生命 3750 → 3721 → 3692。</p>
<div class="pair">${fig(dir+'wisadel/pc.png','电脑 · 右键')}${fig(dir+'wisadel/mobile-simulated.png','模拟手机 · 点塔')}</div></section>
<section id="hook"><h2>歌蕾蒂娅<small>钩索与漩涡</small></h2><p>Q 宽度从 3 增至 4.4。双方 18 级无装备、满级技能对陈，Q 伤害 145 → 170，E 伤害 114 → 143，R 三段总伤害 411 → 498。</p>
<div class="pair">${fig(refs.g+'q.png','Q · 预判覆盖')}${fig(refs.g+'r-empty.png','R · 目标限制')}${fig(refs.g+'r-lock.png','R · 锁定范围')}${fig(refs.g+'r-cancel.png','R · 沉默打断')}</div></section>
<footer><b>TEST SCOPE　/　${review.runtimeSHA256.slice(0,12)}</b><p>本地浏览器测试使用受控对局和软件渲染。模拟手机未覆盖安卓真机。四人普攻按原素材网格与时序适配，缺失材质由本地绘制补足。</p></footer></main></html>`;
for(const [,link] of html.matchAll(/(?:href|src)="([^"#]+)"/g))assert(fs.statSync(path.resolve(dir,link)).isFile(),link);
for(const e of review.evidence)assert.equal(W.fileHash(e.path),e.sha256);
fs.writeFileSync(dir+'index.html',html);
console.log(dir+'index.html',review.evidence.length,'rechecked');
