'use strict';
const fs=require('fs'),W=require('./workflow.cjs'),assert=require('assert/strict'), path=require('path');
process.chdir(path.resolve(__dirname,'..'));
const read=p=>JSON.parse(fs.readFileSync(p,'utf8').replace(/^\uFEFF/,'')),format=v=>JSON.stringify(v,null,2)+'\n';
const statefile='docs/project-state.json',s=read(statefile),c=s.candidate,fp=c.fingerprint,runtimeSHA256=fp.runtimeSHA256,r=read(c.acceptance),reports={},evidence={},base='reports/duke234/',root=base+'b19/',td=base+'trial-'+runtimeSHA256.slice(0,12)+'/';
assert.equal(c.tag,'b19');assert.equal(c.version,'2.1.1');assert.equal(s.task.status,'in_progress');assert(!c.artifacts?.length);
assert.deepEqual(read('.local/duke234/b19.json').fingerprint,fp);assert.deepEqual(r.fingerprint,fp);assert.equal(c.sourceSHA256,W.fileHash(c.source));assert.equal(c.inventorySHA256,W.fileHash(c.inventory));
for(const [f,h] of Object.entries(read(c.source).sourceBuildInputs))assert.equal(W.fileHash(f),h,f);
function item(p,kind,sha256=W.fileHash(p)){assert.equal(W.fileHash(p),sha256,p);return {path:p,sha256,kind,runtimeSHA256}}
function bind(k,p){let b=read(p);assert.equal(b.passed,true,p);assert.equal(b.runtimeSHA256,runtimeSHA256,p);if(b.fingerprint)assert.equal(b.fingerprint.runtimeSHA256,runtimeSHA256);const rep=reports[k]=item(p,'report');evidence[k]=[rep];for(const i of b.shots||[])evidence[k].push(item(i.path,'image',i.sha256));return b}
function latest(k,dir=root+k){const p=fs.readdirSync(dir).sort().reverse().map(n=>dir+'/'+n+'/report.json').find(f=>fs.existsSync(f)&&read(f).passed===true);assert(p,'Missing passing report '+dir);return bind(k,p)}
function ev(k,...pics){assert(evidence[k],k);return [reports[k],...pics.map(n=>{let file=evidence[k].find(e=>e.path.endsWith('/'+n+'.png'));assert(file,k+' / '+n);return file})]}
function refs(...a){return a.map(k=>{assert(reports[k],k);return reports[k]})}
for(const k of ['core','pool','chests','shot','amber','column','theresis','assets','roster','network','input'])bind(k,base+k+'-b19.json');
bind('routes',base+'formal/routes-b19.json');bind('engines',td+'engines.json');bind('native',base+'formal/native/b19/preflight.json');
latest('unlock',base+'unlock-b19');
const snd=latest('sound-check'),audio=item(path.posix.dirname(reports['sound-check'].path)+'/mix.wav','audio',snd.mixSHA256);
for(const d of ['pc','mobile']){
 bind('trial-'+d,td+d+'.json');
 for(const a of ['siege','visual','amber','entries','transition-quick','transition-bp','profession'])latest(a+'-'+d);
}
bind('control',base+'control-expiry-b19.json');bind('windup',base+'windup-b19.json');
const reviewed=read(root+'display-reviewed.json'),display=new Map(reviewed.cases.map(t=>[t.id,t]));
assert.equal(display.size,198);
const required=W.requiredCases(r.scope,read(s.rules.templates));
r.cases=required.map(({review,...t})=>{
 const row={...t,environment:{device:t.device},status:'not_run',evidence:[]};
 if(t.phase==='deliver')return row;
 const d=t.device==='mobile-simulated'?'mobile':'pc',surface=t.surface,v='visual-'+d,m='trial-'+d,b='siege-'+d,a='amber-'+d;
 if(display.has(t.id)){
  let x=display.get(t.id);assert(['avatar','operator','ui-layout'].includes(t.category));
  assert.equal(x.status,'passed',t.id);assert(x.evidence.every(e=>e.runtimeSHA256===runtimeSHA256));
  if(t.category==='ui-layout'&&t.target==='deployment')x.evidence.push(...refs('transition-quick-'+d,'transition-bp-'+d));
  if(t.category==='ui-layout'&&t.target==='roster')x.evidence.push(...refs('profession-'+d));
  if(t.category==='operator'&&surface==='original-chibi')x.evidence.push(reports.assets);
  x.evidence=[...new Map(x.evidence.map(e=>[e.path,e])).values()];return x;
 }
 function pass(files,note){row.status='passed';row.evidence=files;if(review){assert(note);row.review={by:'Codex',method:review,note}}return row}
 if(t.category==='platform'){assert.equal(surface,'native-source');return pass(refs('native'))}
 if(t.category==='input-regression')return pass(refs('input'));
 if(t.category==='network')return pass(surface==='control-expiry'?refs('network','control','core','roster','windup'):refs('network','input'));
 if(t.category==='rules')return pass(refs('core','amber','chests','pool','roster','theresis','shot','column','input','unlock','engines','windup'));
 row.environment.mode=d==='pc'?'Edge / PC':'Edge / simulated touch';
 if(t.category==='map'){
  if(surface==='occlusion')return pass([...ev(m,d+'-engaged'),...ev(b,'duel-brush-north','duel-brush-south','wave'),...refs('routes','chests')],'两侧草丛宝箱位置与血条可辨，核对交战中角色、兵线和 HUD。视野判定见双核路径回归。');
  if(surface==='walls-and-seams')return pass([...ev(m,d+'-base',d+'-lane'),...ev(b,'flight','impact')],'查看出生点、通道与塔座边界，铺装和边缘装饰连续，试炼敌方为血池塔。');
  return pass(refs('engines','routes',m,b,'pool','chests'));
 }
 assert.equal(t.category,'vfx-audio');
 if(surface==='audio')return pass([...refs('sound-check',v,'assets'),audio],'试听普攻、技能和 R 混音，短促攻击与低频冲击可区分。核对游戏内事件、音量与结束清理，未做手机扬声器实测。');
 if(surface==='cast')return pass([...ev(v,'fog','spawn','r'),...refs('assets')],'血雾呈暗红范围，血裔在施法者周围生成，R 保留独立的红金血柱。');
 if(surface==='travel')return pass([...ev(v,'flight','r'),...ev(b,'flight','wave'),...refs('shot')],'普攻从手侧射向目标，未再叠加通用白球。塔弹与血柱分辨清楚，另验替换弹道。');
 if(surface==='impact')return pass([...ev(v,'attack','control','returned'),...ev(b,'impact'),...ev(a,'hit','break'),...refs('pool','amber','column')],'命中反馈位于目标附近，血池塔伤害和坏血、血珀击破与 R 接管和返回分别有画面及逻辑记录。');
 if(surface==='range-alignment')return pass([...ev(v,'fog','spawn','r','amber'),...refs('column','core','amber')],'血雾与目标脚下投影对齐，血珀落地可辨。核对血柱首个命中点及同帧与跨帧判定。');
 assert.equal(surface,'cleanup');return pass([...ev(v,'returned'),...ev(a,'after'),...refs('core','column','sound-check','amber')]);
});
r.status='approved';r.checks=reports;
r.limitations=['大君没有精二立绘。按来源例外使用独立头像和剧情立绘，选人按用户确认播放原版短音效，无入队台词。','窄屏等待室状态行可能截短，保留干员姓名和头像。','PC 和模拟手机的 Edge 界面回归，不包含安卓真机、硬件帧率和公网验证。','试炼从菜单进入，胜负测试加速对建筑造成伤害。部分特效用受控场景核查，不能代表所有团战遮挡情况。','专属单路沿用单挑图地形，三入口独立验证现有 5V5，未修改旧地图。'];
r.reviewedAt=s.updatedAt=new Date().toISOString();
for(const q of s.task.requirements){if(q.phase!=='deliver')q.status='verified';if(q.id==='BOSS-234-27')q.validation='附身及返回时切换成当前阵营的完整视野快照，双核清除旧前摇，复验 5 组施法时机及 HTTP/SSE 实际移动。';}
s.task.results={...s.task.results,releaseAcceptance:c.acceptance,checks:Object.keys(reports),source:c.source,packageCases:r.cases.filter(t=>t.status==='passed').length};
s.task.remaining=['核验真实 PC ZIP 解包、安卓安装包与签名及版本升级，完成本地交付'];
s.nextAction=s.task.nextAction='通过 package 门禁后构建 2.1.1 正式双端包，再核对 deliver 门禁。';
assert.equal(r.cases.filter(t=>t.status==='passed').length,237);
fs.writeFileSync(c.acceptance,format(r));fs.writeFileSync(statefile,format(s));console.log('Recorded package review',s.task.results.packageCases,r.cases.length);
