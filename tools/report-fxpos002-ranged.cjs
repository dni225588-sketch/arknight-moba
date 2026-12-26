'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {createHash} = require('node:crypto');
const root = path.resolve(__dirname, '..');
const THREE = require(path.join(root, 'game/assets/72c8a8302444fb39cb8e04be1f556b2fdca798e606a99b4b37c8cfe3e3ee3272.js'));
const evidenceDir = path.join(root, 'reports/fx-pos-002/ranged');
const frozen = require(path.resolve(process.argv[2]));
const dirs = process.argv.slice(3);
assert(dirs.length);
const digest = file => createHash('sha256').update(fs.readFileSync(file)).digest('hex');
const relative = file => path.relative(root, file).replaceAll('\\','/');
const distance = (a,b) => Math.hypot(...a.map((v,i) => v-b[i]));

function project(camera, point) {
  const view = new THREE.Matrix4().compose(new THREE.Vector3().fromArray(camera.position),
    new THREE.Quaternion().fromArray(camera.quaternion),new THREE.Vector3(1,1,1)).invert();
  const p = new THREE.Vector3(...point).applyMatrix4(view).applyMatrix4(new THREE.Matrix4().fromArray(camera.projection));
  const r = camera.rect;
  return [r.left + (1+p.x)*r.width/2, r.top + (1-p.y)*r.height/2];
}

const rows = [], sources = [];
for (const dir of dirs) {
  const file = path.join(evidenceDir,dir,'report.json');
  const report = JSON.parse(fs.readFileSync(file));
  assert(report.captureComplete && report.runtimeClean && report.sourceUnchanged, 'Incomplete browser fixture: '+dir);
  assert.equal(report.runtimeSHA256, frozen.runtimeSHA256);
  sources.push({file:relative(file),sha256:digest(file)});
  for (const hero of report.heroes) for (const c of hero.cases) {
    const trace = c.frames.flatMap(f => f.trace);
    assert(c.commandAccepted);
    const first = trace.find(t => t.shots.some(s=>s.visible));
    const shot = first.shots.find(s=>s.visible);
    assert(Math.abs(shot.age)<1e-8,'First visible render must capture release, before interpolation');
    const flash = first.flashes.find(f => /attack/.test(f.key));
    assert(flash?.bone);
    const startError = distance(shot.point,flash.point);
    assert(startError<1e-5);
    const ownerSide = c.side==='local'?1:-1;
    assert.equal(Math.sign(first.b[1]-first.a[1]), ownerSide);
    const flight = trace.filter(t=>t.shots.some(s=>s.visible));
    for (const t of flight) {
      const p=t.shots.find(s=>s.visible), f=Math.min(1,p.age/p.life);
      assert(distance(p.origin,shot.point)<1e-5);
      const expected=p.origin.map((v,i)=>v*(1-f)+p.to[i]*f);
      expected[1] += .3*Math.sin(f*Math.PI);
      assert(distance(expected,p.point)<1e-5, 'Rendered flight diverges: '+hero.hero);
      assert(distance(t.b,[p.to[0],p.to[2]])<1e-5, 'Tracking target position: '+hero.hero);
    }
    const hits = trace.find(t => t.impact.length && t.ev.some(e=>e.type==='hit'));
    assert(hits,'Missing damage and impact');
    const event = hits.ev.find(e=>e.type==='hit');
    const hitError=distance([event.x,event.z],[hits.impact[0][0],hits.impact[0][2]]);
    assert(hitError<1e-5);
    const frame=c.frames.find(f=>f.trace.includes(first));
    const nearRender=frame.trace.at(-1);
    const screenshotShot=nearRender.shots.find(s=>s.visible);
    const at=nearRender.flashes.find(f=>f.key===flash.key);
    const moved=distance(first.b,flight.at(-1).b);
    if(c.side==='local')assert(moved>.1, 'Moving target case: '+hero.hero);
    rows.push({hero:hero.hero,name:hero.name,side:c.side,screenSide:ownerSide>0?'right':'left',device:report.device,
      dpr:first.dpr??1,renderer:hero.renderer,bone:flash.bone,flash:flash.key,
      firstClock:first.time,firstAge:shot.age,launchErrorWorld:startError,
      launchErrorCSS:distance(project(frame.state.camera,shot.point),project(frame.state.camera,flash.point)),
      movingDistanceXZ:moved,flightFrames:flight.length,hitErrorXZ:hitError,comparedShot:shot.point,comparedFlash:flash.point,
      screenshot:{file:relative(frame.screenshot),sha256:digest(frame.screenshot),captureClock:frame.state.time,
        flashCss:at&&project(frame.state.camera,at.point),shotCss:screenshotShot&&project(frame.state.camera,screenshotShot.point),
        rect:frame.state.camera.rect}});
  }
}
assert(rows.some(r=>r.device==='mobile'&&r.dpr===2),'DPR 2 mobile simulation');
for(const h of ['typhon','eyja','exusiai','logos']) for(const side of ['local','remote'])
  assert(rows.some(r=>r.hero===h&&r.side===side&&r.device==='pc'));
const summary={task:'FX-POS-002-R2',runtimeSHA256:frozen.runtimeSHA256,passed:true,scope:'真实离线对局、左右朝向、移动目标与出手首帧。远端干员为本机对局的第二席位，移动端为横屏触摸模拟。',sources,rows};
fs.writeFileSync(path.join(evidenceDir,'summary.json'),JSON.stringify(summary,null,2)+'\n');
const tiles = rows.map(r => {
  const s=r.screenshot;
  const href=path.relative(evidenceDir,path.join(root,s.file)).replaceAll('\\','/');
  const rect=s.rect;
  const point=(xy,color,shape) => xy ? shape==='ring'? '<circle cx="'+xy[0]+'" cy="'+xy[1]+'" r="11" stroke="'+color+'" fill="none" stroke-width="2" />' : '<path d="M '+(xy[0]-7)+' '+xy[1]+' h 14 M '+xy[0]+' '+(xy[1]-7)+' v 14" stroke="'+color+'" stroke-width="2.5"/>':'';
  return '<figure><figcaption>'+r.name+' · '+(r.screenSide==='right'?'向右':'向左')+' · '+(r.device==='pc'?'桌面':'触摸模拟 '+r.dpr+'×')+'</figcaption><a href="'+href+'"><img src="'+href+'"><svg viewBox="0 0 '+(rect.width+rect.left)+' '+(rect.height+rect.top)+'">'+point(s.flashCss,'#63eed1','ring')+point(s.shotCss,'#ffc66c','plus')+'</svg></a><p>'+r.bone+' · 首帧偏差 '+r.launchErrorCSS.toFixed(2)+' px · 命中偏差 '+r.hitErrorXZ.toFixed(2)+'</p></figure>';
}).join('');
fs.writeFileSync(path.join(evidenceDir,'index.html'),'<!doctype html><html lang="zh-CN"><meta charset="utf-8"><title>远程普攻出手对照</title><style>body{background:#141a20;color:#eaf2f8;font:15px system-ui;padding:2vw}main{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,420px),1fr));gap:14px}figure{margin:0;padding:12px;background:#22313b}figure a{display:block;position:relative}img{width:100%;display:block}svg{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}figcaption,p{margin:5px 0 9px}</style><h1>远程普攻出手对照</h1><p>青色圆环是武器闪光，金色十字是弹体。数值取实际出手的第一帧。点图可查看该次采样原图，截图稍晚时可见弹体已经飞出。</p><main>'+tiles+'</main></html>');
console.log(rows.map(r=>[r.hero,r.side,r.device,r.dpr,r.launchErrorCSS,r.hitErrorXZ]));

