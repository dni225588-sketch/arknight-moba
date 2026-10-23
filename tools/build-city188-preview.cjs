'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),reports=path.join(root,'reports/sanctuary');
const crypto=require('node:crypto'),{pathToFileURL}=require('node:url');
const defaultDestination='C:/Users/20769/Desktop/项目/Arknight MOBA/白庭高地与配乐预览_2026-10-20';
const title='圣城石材、野区白墙与边界收口 · 实景对比';
const labels={
  'jungle-west':'西侧野区 · 草丛','jungle-east':'东侧野区 · 草丛','core-a':'蓝方高地','core-e':'红方高地','lane-top':'上路 · 柱廊大道',
  'lane-mid':'中路 · 礼仪轴线','lane-bot':'下路 · 庭院回廊',
  'boundary-east':'东侧厚边界墙','boundary-north':'北侧厚边界墙','boundary-corner':'边界转角',
  'boundary-front':'近墙角色与血条','core-a-gates':'蓝方高地三个入口 · 整览','core-e-gates':'红方高地三个入口 · 整览'
};
const requiredSites=['core-a','core-e','lane-top','lane-mid','lane-bot','boundary-east','boundary-north'];

function readReport(name,optional=false){
  const file=path.join(reports,name+'.json');
  if(optional&&!fs.existsSync(file))return null;
  assert(fs.existsSync(file),'Capture report is not ready: '+file);
  const report=JSON.parse(fs.readFileSync(file,'utf8'));
  assert.equal(report.passed,true,'Only passed real capture reports can be published: '+name);
  assert(report.runtime&&Array.isArray(report.views)&&report.views.length,'Incomplete capture report: '+name);
  for(const key of ['errors','consoleErrors','shaderErrors','routeErrors'])assert(!report[key]?.length,'Capture contains '+key+': '+name);
  return report;
}
function view(report,name){return report.views.find(v=>v.name===name);}
function matchViews(newView,oldView,label){
  assert(newView&&oldView,'Missing matching capture: '+label);
  assert.equal(newView.map,oldView.map,'Comparison maps differ: '+label);
  assert.equal(newView.map,'sanctuary-forest-185','Preview must compare the same expanded map: '+label);
  for(const key of ['zoom'])if(newView.camera?.[key]!=null&&oldView.camera?.[key]!=null)assert(Math.abs(newView.camera[key]-oldView.camera[key])<1e-8,'Comparison camera differs: '+label+'/'+key);
  for(const key of ['x','z'])if(newView.camera?.center?.[key]!=null&&oldView.camera?.center?.[key]!=null)assert(Math.abs(newView.camera.center[key]-oldView.camera.center[key])<1e-8,'Comparison center differs: '+label+'/'+key);
  for(const key of ['x','z'])if(newView.site?.[key]!=null&&oldView.site?.[key]!=null)assert(Math.abs(newView.site[key]-oldView.site[key])<1e-8,'Comparison site differs: '+label+'/'+key);
}
function validateScreenshot(v){
  assert(v?.screenshot,'Screenshot path missing');
  const file=path.isAbsolute(v.screenshot)?v.screenshot:path.resolve(root,v.screenshot);
  assert(fs.existsSync(file),'Screenshot not ready: '+file);
  const bytes=fs.readFileSync(file);
  assert(bytes.length>1024&&bytes.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])),'Expected a real PNG capture: '+file);
  assert(bytes.readUInt32BE(16)>0&&bytes.readUInt32BE(20)>0,'Invalid PNG capture dimensions: '+file);
  return file;
}
function build(destination=defaultDestination){
  // Finish all report/source validation before creating any delivery artifact.
  const final=readReport('city188-final'),before=readReport('city188-before'),mobile=readReport('city188-mobile');
  const mobileBefore=readReport('city188-mobile-before',true);
  assert.equal(final.runtime,before.runtime,'New/old captures must use the same runtime and city188 all/off');
  assert.equal(final.runtime,mobile.runtime,'Mobile capture runtime is stale');
  if(mobileBefore)assert.equal(final.runtime,mobileBefore.runtime,'Mobile comparison runtime is stale');
  const releaseFile=path.join(reports,'city188-release.json');
  const release=fs.existsSync(releaseFile)?JSON.parse(fs.readFileSync(releaseFile,'utf8')):null;
  if(release){
    assert.equal(release.passed,true,'Release integrity checks are incomplete');
    assert.equal(release.canonicalRuntimeSHA256,final.runtimeSHA256,'Release and preview source differ');
    assert.equal(release.artifacts.length,2,'Expected both PC ZIP and Android APK');
    for(const artifact of release.artifacts){
      const bytes=fs.readFileSync(artifact.path);
      assert.equal(bytes.length,artifact.bytes,'Release file size changed');
      assert.equal(crypto.createHash('sha256').update(bytes).digest('hex'),artifact.sha256,'Release file hash changed');
    }
  }
  const packageLinks=release?release.artifacts.map(a=>'<a href="'+pathToFileURL(a.path).href+'">'+(a.kind==='apk'?'Android APK':'PC ZIP')+'</a>').join(' · '):'';
  const sites=Object.keys(labels).filter(id=>view(final,id+'-normal'));
  for(const id of requiredSites)assert(sites.includes(id),'Required capture missing: '+id);
  const desktop=sites.map(id=>{
    const row={id,name:labels[id],normal:{new:view(final,id+'-normal'),old:view(before,id+'-normal')},
      close:{new:view(final,id+'-close'),old:view(before,id+'-close')}};
    for(const zoom of ['normal','close'])matchViews(row[zoom].new,row[zoom].old,id+'/'+zoom);
    return row;
  });
  const farNew=final.views.find(v=>v.far),farOld=before.views.find(v=>v.far);
  matchViews(farNew,farOld,'overview');
  const mobileRows=mobile.views.filter(v=>!v.far&&v.screenshot).map(v=>({
    id:v.name,name:(labels[v.name.replace(/-(normal|close)$/,'')]||v.name)+(v.name.endsWith('-close')?' · 近景':' · 正常视角'),
    new:v,old:mobileBefore?view(mobileBefore,v.name):null
  }));
  assert(mobileRows.length,'Mobile report has no real view');
  if(mobileBefore)for(const row of mobileRows)matchViews(row.new,row.old,'mobile/'+row.id);
  const allShots=[];
  for(const row of desktop)for(const zoom of ['normal','close'])allShots.push(row[zoom].new,row[zoom].old);
  allShots.push(farNew,farOld);
  for(const row of mobileRows){allShots.push(row.new);if(row.old)allShots.push(row.old);}
  for(const shot of allShots)validateScreenshot(shot);
  const dest=path.resolve(destination),images=path.join(dest,'city188'),page=path.join(dest,'圣城边界与三路精修_实景对比188.html');
  fs.mkdirSync(images,{recursive:true});
  const copied=new Map();
  function copy(shot,kind){
    if(!shot)return null;
    const file=validateScreenshot(shot),key=kind+'|'+file;
    if(copied.has(key))return copied.get(key);
    const name=kind+'-'+path.basename(file),relative='city188/'+name;
    fs.copyFileSync(file,path.join(images,name));copied.set(key,relative);return relative;
  }
  const data={title,runtime:final.runtime,runtimeSHA256:final.runtimeSHA256||null,
    views:desktop.map(row=>({id:row.id,name:row.name,normal:{new:copy(row.normal.new,'new'),old:copy(row.normal.old,'before')},
      close:{new:copy(row.close.new,'new'),old:copy(row.close.old,'before')}})),
    overview:{new:copy(farNew,'new'),old:copy(farOld,'before')},
    mobile:mobileRows.map(row=>({id:row.id,name:row.name,new:copy(row.new,'mobile'),old:copy(row.old,'mobile-before')})),
    mobileComparison:!!mobileBefore,reportLabels:{new:final.label,old:before.label,mobile:mobile.label},
    hardwareFPSBenchmark:false,packaged:!!release};
  const json=JSON.stringify(data).replace(/</g,'\\u003c');
  const html=`<!doctype html>
<html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title}</title>
<style>
:root{color-scheme:dark;--ink:#e9e8e2;--muted:#aab5b8;--gold:#c9b687;--line:#39464a;--panel:#182328}*{box-sizing:border-box}body{margin:0;background:#10191d;color:var(--ink);font:15px/1.7 system-ui,"Microsoft YaHei",sans-serif}main{max-width:1600px;margin:auto;padding:34px 26px 54px}header{border-left:4px solid var(--gold);padding:0 20px}header small{font-size:11px;letter-spacing:2.5px;color:var(--gold)}h1{font-size:clamp(24px,3.5vw,34px);letter-spacing:.04em;line-height:1.4;margin:6px 0 10px}p{margin:7px 0 15px;color:var(--muted)}.badge{display:inline-block;font-size:12px;color:#d6c698;border:1px solid #776a49;padding:2px 10px;margin-top:5px}h2{font-size:20px;margin:0 0 6px}.tabs{display:flex;flex-wrap:wrap;gap:8px;margin:27px 0 15px}button,select{font:inherit;color:#d8e0e1;background:#1b2a30;border:1px solid #3e535c;border-radius:3px;padding:8px 14px}button{cursor:pointer}button:hover{border-color:var(--gold)}button:focus-visible,select:focus-visible,input:focus-visible{outline:2px solid #dfcc98;outline-offset:3px}.tabs button.active{background:var(--gold);border-color:#e0cda2;color:#182024}.tools{display:flex;flex-wrap:wrap;gap:16px;align-items:center;margin-bottom:13px}.tools label{display:flex;align-items:center;gap:8px;color:#bdc7c8}.tools small{color:#83969b}.pair{display:grid;grid-template-columns:1fr 1fr;gap:12px}.pair.single{grid-template-columns:1fr}figure{margin:0;min-width:0;background:var(--panel);border:1px solid var(--line)}figure img{display:block;width:100%;height:auto;cursor:zoom-in}figcaption{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:8px 12px;font-size:13px;color:#c0ccce}figcaption button{padding:3px 9px;font-size:12px;white-space:nowrap}.tag{color:var(--gold)}section{margin-top:35px}.notes{display:grid;grid-template-columns:repeat(3,1fr);gap:14px}.notes article{border-top:1px solid #746c55;padding:12px 2px}.notes strong{font-weight:600;font-size:14px}.notes p{font-size:13px;margin:5px 0}.source{border:1px solid var(--line);padding:17px 20px;background:#142025}.source ul{margin:10px 0 0;padding-left:22px;color:#adbbbf;font-size:14px}.mobile-head{display:flex;align-items:center;justify-content:space-between;gap:16px;flex-wrap:wrap}.mobile-head select{max-width:100%}.single-mobile{max-width:1000px}.muted{color:var(--muted)}footer{border-top:1px solid var(--line);margin-top:30px;padding-top:14px;font-size:13px;color:#8d9da2}footer code{overflow-wrap:anywhere;font-size:11px}a{color:#d6c698}dialog{border:1px solid #6b786e;padding:0;background:#10191d;color:var(--ink);width:min(1480px,96vw);max-width:96vw;max-height:94vh}dialog::backdrop{background:#000c}.lightbox-tools{display:flex;align-items:center;gap:8px;flex-wrap:wrap;background:#162328;padding:10px 14px}.lightbox-tools strong{margin-right:auto;font-size:14px}.lightbox-tools button{font-size:13px;padding:5px 10px}.image-scroll{overflow:auto;max-height:calc(94vh - 80px);padding:12px}.image-scroll img{display:block;margin:auto;width:auto;height:auto;max-width:100%}.image-scroll.actual img{max-width:none;margin:0}body:has(dialog[open]){overflow:hidden}[hidden]{display:none!important}@media(max-width:850px){main{padding:23px 14px 36px}header{padding-left:14px}.pair{grid-template-columns:1fr}.notes{grid-template-columns:1fr;gap:5px}.tabs{gap:6px}.tabs button{padding:7px 10px;font-size:13px}.tools{gap:10px}figcaption{padding:7px 9px}.source{padding:14px}dialog{width:96vw}.lightbox-tools{gap:6px}.mobile-head{align-items:flex-start}}
</style></head><body><main>
<header><small>PRTS / HOLY CITY RECONSTRUCTION</small><h1>${title}</h1><p>修复整图低分辨率铺装造成的白模感，恢复原版石材 UV 与材质细节；地面收至围墙底座，草丛加密。以下均为实际游戏画面。</p><span class="badge">${release?'v1.8.8 · 已完成打包':'审核预览 · 尚未打包'}</span>${release?'<p id="packages">'+packageLinks+'</p>':''}</header>
<nav id="tabs" class="tabs" aria-label="实景区域" role="tablist"></nav>
<div class="tools"><label for="zoom">视角 <select id="zoom"><option value="normal">正常游玩</option><option value="close">近景细节</option></select></label><label for="compare"><input id="compare" type="checkbox" checked> 显示修改前</label><small>同一扩展地图、同一机位；修改前关闭本轮铺装、野区白墙、草丛和边界收口；双方均保留已回退的圆柱。点击图片查看原图。</small></div>
<div id="pair" class="pair" role="tabpanel" aria-live="polite"><figure id="oldFigure"><img id="old" alt="修改前实景"><figcaption><span id="oldCaption">修改前</span><button type="button" data-full="old">查看原图</button></figcaption></figure><figure><img id="new" alt="修改后实景"><figcaption><span id="caption">修改后</span><button type="button" data-full="new">查看原图</button></figcaption></figure></div>
<section class="notes"><article><strong>连续厚墙与转角收口</strong><p>保留围墙位置和厚度，去除墙外多余矩形地板及外框，地面沿闭合底座收口。</p></article><article><strong>石材细节与圆柱回退</strong><p>原版石砖保留接缝与纹理；野区白灰压顶搭配低台、中柱和高柱，双方高地恢复白石圆柱。</p></article><article><strong>草丛加密，地图保留</strong><p>草丛 PC 密度增加约46%，手机增加约27%；碰撞、道路、视野区域和旧地图保留。</p></article></section>
<section><div class="mobile-head"><h2>手机视口检查</h2><label for="mobileSite">区域 <select id="mobileSite"></select></label></div><p id="mobileNote">手机视口模拟用于检查布局、角色识别和材质显示。</p><div id="mobilePair" class="pair"><figure id="mobileOldFigure"><img id="mobileOld" alt="手机视口修改前"><figcaption><span>修改前 · 手机视口模拟</span><button type="button" data-full="mobileOld">查看原图</button></figcaption></figure><figure><img id="mobile" alt="手机视口修改后"><figcaption><span id="mobileCaption">修改后 · 手机视口模拟</span><button type="button" data-full="mobile">查看原图</button></figcaption></figure></div></section>
<section><h2>全图总览</h2><p>两张总览采用相同机位。全图及高地三入口整览使用拉远镜头并隐藏视野遮罩，以检查完整布局；其余正常战斗截图保留视野机制。</p><div class="pair"><figure><img id="overviewOld" alt="修改前全图总览"><figcaption><span>修改前 · 全图</span><button type="button" data-full="overviewOld">查看原图</button></figcaption></figure><figure><img id="overview" alt="修改后全图总览"><figcaption><span>修改后 · 全图</span><button type="button" data-full="overview">查看原图</button></figcaption></figure></div></section>
<section class="source"><h2>素材与检查说明</h2><ul><li>空想花庭：原版教堂墙板、石雕线脚与建筑细部。</li><li>吾导先路：原版灰石铺装、旧金边框与低栏构件。</li><li>众生行记：原版 MT-10 圣城石材、柱基、台座与铺装。</li><li>保留原始模型 UV 与原版贴图，按地图现有区域组合；此页展示实景，不使用概念图替代游戏结果。</li><li>截图来自后台实际游戏渲染及手机视口模拟，不能据此宣称真机帧率或 Android 性能提升。</li></ul></section>
<footer>${release?'v1.8.8 的 PC ZIP 与 Android APK 已生成并通过文件完整性检查。':'本轮尚未打包。此页用于视觉审核。'}<br>实景版本：<code id="runtime"></code></footer></main>
<dialog id="lightbox" aria-labelledby="lightboxTitle"><div class="lightbox-tools"><strong id="lightboxTitle">查看原图</strong><button id="actualSize" type="button" aria-pressed="false">100% 原图</button><button id="closeLightbox" type="button" aria-label="关闭原图">关闭 ×</button></div><div id="imageScroll" class="image-scroll"><img id="lightboxImage" alt="放大的原始实景截图"></div></dialog>
<script>
const data=${json};let selected=0;const el=id=>document.getElementById(id);
function draw(){const v=data.views[selected],zoom=el('zoom').value,pair=v[zoom],show=el('compare').checked;el('new').src=pair.new;el('old').src=pair.old;el('new').alt=v.name+' 修改后 '+(zoom==='close'?'近景':'正常视角');el('old').alt=v.name+' 修改前 '+(zoom==='close'?'近景':'正常视角');el('oldFigure').hidden=!show;el('pair').className='pair'+(show?'':' single');el('caption').textContent=v.name+' · 修改后';el('oldCaption').textContent=v.name+' · 修改前';[...el('tabs').children].forEach((b,i)=>{b.className=i===selected?'active':'';b.setAttribute('aria-selected',String(i===selected));b.tabIndex=i===selected?0:-1});}
data.views.forEach((v,i)=>{const b=document.createElement('button');b.type='button';b.role='tab';b.textContent=v.name;b.dataset.site=v.id;b.onclick=()=>{selected=i;draw()};b.onkeydown=e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();selected=(i+(e.key==='ArrowRight'?1:-1)+data.views.length)%data.views.length;draw();el('tabs').children[selected].focus()}};el('tabs').append(b)});
el('zoom').onchange=draw;el('compare').onchange=draw;
data.mobile.forEach((v,i)=>{const o=document.createElement('option');o.value=String(i);o.textContent=v.name;el('mobileSite').append(o)});
function drawMobile(){const v=data.mobile[Number(el('mobileSite').value)||0];el('mobile').src=v.new;el('mobileCaption').textContent=v.name+' · 修改后';el('mobileOldFigure').hidden=!v.old;el('mobilePair').className='pair'+(v.old?'':' single single-mobile');if(v.old)el('mobileOld').src=v.old;el('mobileNote').textContent=v.old?'同一手机视口和机位的新旧对照；用于检查布局与材质，不代表 Android 真机性能。':'手机视口模拟用于检查布局、角色识别和材质显示；本轮没有对应的手机修改前截图，不补造对照。';}
el('mobileSite').onchange=drawMobile;el('overview').src=data.overview.new;el('overviewOld').src=data.overview.old;el('runtime').textContent=data.runtime;
function openImage(id){const source=el(id);if(!source?.src)return;el('lightboxImage').src=source.src;el('lightboxTitle').textContent=source.alt;el('imageScroll').className='image-scroll';el('actualSize').textContent='100% 原图';el('actualSize').setAttribute('aria-pressed','false');el('lightbox').showModal();el('closeLightbox').focus();}
for(const img of document.querySelectorAll('figure img')){img.tabIndex=0;img.setAttribute('role','button');img.onclick=()=>openImage(img.id);img.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();openImage(img.id)}};}
for(const b of document.querySelectorAll('[data-full]'))b.onclick=()=>openImage(b.dataset.full);
el('closeLightbox').onclick=()=>el('lightbox').close();el('lightbox').onclick=e=>{if(e.target===el('lightbox'))el('lightbox').close()};el('actualSize').onclick=()=>{const on=el('imageScroll').classList.toggle('actual');el('actualSize').setAttribute('aria-pressed',String(on));el('actualSize').textContent=on?'适应窗口':'100% 原图';};draw();drawMobile();
</script></body></html>`;
  fs.writeFileSync(page,html);
  return {page,images,views:data.views.length,copiedImages:copied.size,mobileViews:data.mobile.length,mobileComparison:data.mobileComparison,runtime:final.runtime};
}
if(require.main===module){try{console.log(JSON.stringify(build(process.argv[2]),null,2));}catch(e){console.error(e.message);process.exitCode=1;}}
module.exports={build,defaultDestination,title,requiredSites};
