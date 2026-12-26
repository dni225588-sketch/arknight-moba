'use strict';
// Record actual fresh 2.0.5 local evidence. Does not build, deliver or deploy.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),W=require('./workflow.cjs');
const ROOT=path.resolve(__dirname,'..'),read=p=>JSON.parse(fs.readFileSync(path.join(ROOT,p),'utf8')),hash=p=>W.fileHash(path.join(ROOT,p));
const files={emote:'reports/release205/emote-b1/report.json',hud:'reports/release205/hud-b1/report.json',visual:'reports/release205/visual-b1.json',view:'reports/release205/view-b1-r2/report.json',viewVisual:'reports/release205/view-b1-r2/visual-review-r2.json',viewSource:'reports/release205/view-source-b1.json',core:'reports/release205/core-b1.json',network:'reports/release205/network-b1/report.json',native:'reports/release205/native-final-source.json',assembly:'reports/release205/assembly-b1.json'};
function approve(){
 const s=read('docs/project-state.json');assert.equal(s.task.id,'RELEASE-205');assert.equal(s.candidate.source,'docs/releases/2.0.5-b1-source.json');const runtime=s.candidate.fingerprint.runtimeSHA256,a=read(s.candidate.acceptance),r=Object.fromEntries(Object.entries(files).map(([k,p])=>[k,read(p)]));
 for(const[k,v]of Object.entries(r)){assert.equal(v.passed,true,k);assert.equal(v.runtimeSHA256,runtime,k);}
 assert.equal(r.emote.sessions.length,8);assert.equal(r.hud.sessions.length,12);assert.equal(r.view.sessions.length,6);assert.equal(r.core.checks.length,22);assert.equal(r.network.checks.length,22);assert(r.core.actualInstalledCandidateTested);assert(r.viewSource.actualCandidatePatched);
 const ev=(p,kind='report')=>({path:p,sha256:hash(p),kind,runtimeSHA256:runtime});
 for(const row of a.cases){
  if(row.category==='platform'&&row.surface==='package-integrity')continue;
  row.status='passed';row.claimsHardwarePerformance=false;
  if(row.category==='ui-layout'){
   const key=row.target==='emote-picker'?'emote':row.target==='skill-hud'?'hud':'view';
   const session=r[key].sessions.find(x=>x.device===row.device&&x.theme===row.theme&&(key==='view'||x.hero==='talulah'));assert(session?.passed,row.id);
   row.environment={device:row.device,browser:'Headless Edge '+r[key].browserVersion,viewport:session.viewport||session.initial?.view?.viewport||null,renderer:'unverified',entry:'normal menu -> operator card -> training',physicalAndroid:false};row.evidence=[ev(files[key])];
   if(row.surface==='keyboard-and-touch'){
    row.review=null;row.note=key==='view'?'实际trusted输入与相机/浏览器比例：V、双向滚轮、Ctrl快捷键/滚轮，手机双触移动+攻击/释放、pinch；正常平移保留。中间输入阶段以状态和事件证明，不虚构截图。':key==='hud'?'主动在加载/部署/预热输入技能键与旧＋位置验证隔离；进入作战后真实Q学习与施放。':'真实点击/触摸/M/Esc/外部关闭，六种发送/5秒CD/2.5秒显示，焦点及释放链回归。';
   }else{
    const visualKey=key==='view'?'viewVisual':'visual';row.evidence.push(ev(files[visualKey]));
    let images;
    if(key==='hud')images=session.screenshots.filter(x=>row.surface==='normal-entry'?['initial-document-loading','menu','deployment','playing-zero'].includes(x.label):['playing-zero','playing-learned'].includes(x.label)).map(x=>x.evidence);
    else images=session.images.filter(x=>row.surface==='normal-entry'?(key==='view'?['normal-entry','reentered'].includes(x.stage):['initial-loading','menu','deployment','playing-zero'].includes(x.stage)):(key==='view'?['resize','normal-entry'].includes(x.stage):['palette','learned','expired'].includes(x.stage)||x.stage.startsWith('emote-')||x.stage.startsWith('level6-')));
    assert(images.length,row.id);for(const image of images){assert.equal(hash(image.path),image.sha256);assert.equal(image.runtimeSHA256,runtime);row.evidence.push(ev(image.path,'image'));}
    row.review={by:r[visualKey].reviewer,method:'visual',note:key==='view'?'独立审看最终B1 r2正常入口/resize/再入图，确认相机比例与控件显示；wheel/freepan/多指中间阶段只有机械数据，不扩展为其视觉证据。':key==='hud'?'独立审看最终B1稳定加载/菜单/部署、实际零级灰态、真实等级条及学习后HUD。warmup跨阶段截图只作边界记录，不当作稳定预热隐藏证明。':'独立审看最终B1六原生表情、入口/面板/气泡、手机6级390/360高度的加点控件和自身血蓝条避让。仅表情相关画面，不借此扩充无关头像/立绘验收。'};
   }
  }else if(row.category==='rules'){
   row.environment={device:'logic',engines:'actual installed server and embedded cores',node:'22.14.0'};row.evidence=[ev(files.core)];
   if(row.surface==='rank-growth'){row.evidence.push(ev(files.emote),ev(files.hud));row.note='表情无等级；不改变技能等级/点数/资源，真实Q学习施放与手机训练6级既有成长显示正常。';}
   if(row.surface==='invalid-and-interrupted-input')row.evidence.push(ev(files.hud));
  }else if(row.category==='network'){
   row.environment={device:'loopback',mode:'actual public HTTP/SSE candidate server',WAN:false};row.evidence=[ev(files.network)];if(row.surface==='visibility')row.evidence.push(ev(files.core));row.note='本机认证双客户端及只读延时观战；非WAN/云端性能或在线多浏览器渲染验收。';
  }else if(row.category==='platform'){
   row.environment={device:'platform',platform:row.target,nativeSource:'isolated native-b2',physicalAndroid:false};row.evidence=[ev(files.native),ev(files.assembly)];row.note='实际原生源码/版本/缓存隔离/完整游戏库存和源码编译检查；安装包与实际宿主另在deliver单元验收。';
  }
 }
 a.status='approved';a.approvedAt=new Date().toISOString();a.rules=W.rulesFP(ROOT,s);a.localValidationStatus='package_scope_passed';
 a.limitations=['当前批准限package前源码/界面/逻辑验收；deliver单元在真实构建后验证，不提前填通过。','电脑Headless Edge与模拟手机三主题，不是Android真机或硬件性能验收。','本机HTTP/SSE及延时观战不等于WAN或云端已更新；本轮不部署云端。','未更改干员素材/语音/音效/地图/碰撞，不宣称重新完成其全量视觉或音频验收。','回放独立缩放浏览工具保留；正常作战/观战视野固定默认，平移和跟随保留。','手机选择面板可能暂时覆盖非交互世界标签；确认捕获画面中的自身血蓝条及技能/加点控件避让。'];
 for(const req of s.task.requirements)if(req.phase!=='deliver')req.status='verified';s.candidate.status='frozen';s.candidate.validationStatus='package_scope_passed';s.task.stage='package_ready';s.task.remaining=['构建PC ZIP与同签名Android APK','核实际PC宿主/包内内容/签名升级连续性','deliver门禁与独立新目录交付'];s.task.nextAction='通过package门禁后编译两个原生包；尚未交付或部署。';s.updatedAt=a.approvedAt;
 fs.writeFileSync(path.join(ROOT,s.candidate.acceptance),JSON.stringify(a,null,2)+'\n');fs.writeFileSync(path.join(ROOT,'docs/project-state.json'),JSON.stringify(s,null,2)+'\n');
 const gate=W.gate({root:ROOT,phase:'package'});fs.writeFileSync(path.join(ROOT,'reports/release205/package-gate-b1.json'),JSON.stringify({...gate,createdAt:new Date().toISOString()},null,2)+'\n',{flag:'wx'});return gate;
}
if(require.main===module){try{const r=approve();console.log(JSON.stringify({passed:r.passed,version:r.version,requiredCases:r.requiredCases,phase:r.phase}));}catch(e){console.error(e.stack);process.exitCode=1;}}
module.exports={approve};
