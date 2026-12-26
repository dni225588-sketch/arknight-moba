'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),W=require('./workflow.cjs');
const root=path.resolve(__dirname,'..'),read=p=>JSON.parse(fs.readFileSync(path.join(root,p))),hash=p=>W.fileHash(path.isAbsolute(p)?p:path.join(root,p)),proof=(p,kind='report')=>({path:p,sha256:hash(p),kind});
const SOURCE='docs/releases/HEX-007-b1-source.json',INV='docs/releases/HEX-007-b1-files.json',ACCEPT='docs/acceptance/HEX-007.json',DIAG='docs/diagnostics/HEX-007.json';
function finalize(){
 const meta=read(SOURCE),fp=W.fingerprint(meta),state=read('docs/project-state.json'),validation=read('reports/hex007/final-validation.json'),templates=read('docs/acceptance-templates.json');
 assert.equal(state.task.id,'HEX-007');assert.equal(meta.mutableDevelopment,false);assert(validation.passed&&validation.visualReviewed);assert.equal(validation.runtimeSHA256,meta.runtimeSHA256);
 const paths=validation.roles;for(const p of Object.values(paths)){const d=read(p);assert(d.passed,p);assert.equal(d.runtimeSHA256,meta.runtimeSHA256,p);}
 const reports=Object.values(paths).map(p=>({...proof(p),runtimeSHA256:meta.runtimeSHA256})),image=i=>({...i,kind:'image',runtimeSHA256:meta.runtimeSHA256});
 const normal=read(paths.normal),uiCases=normal.sessions||[];
 const cases=W.requiredCases(state.task.affected,templates).map(c=>{
  let files=[paths.logic,paths.embedded],environment={kind:'actual-candidate-node',runtimeExecution:'authoritative and embedded core'},review;
  if(c.category==='rules'&&c.target==='hex-ui-preservation')files=[paths.assembly,paths.dom,paths.network];
  if(c.category==='rules'&&c.target==='knight-discipline-207')files=[paths.currency,paths.embedded];
  if(c.category==='ui-layout'){
   const session=uiCases.find(s=>s.device===(c.device==='pc'?'pc':'mobile'));assert(session&&(session.passed===true||session.status==='passed'),'Missing passed actual UI session '+c.device);
   const suffix=c.surface==='normal-entry'?'-menu.png':'-offer-'+c.theme+'.png';const screenshot=session.images.find(i=>i.path.endsWith(suffix));assert(screenshot,'Missing actual screenshot '+suffix);
   files=[paths.normal,paths.visual,paths.room,paths.dom];environment={kind:'actual-normal-entry-browser',browser:'Edge headless',renderer:'software WebGL',device:c.device,theme:c.theme};
   if(c.review==='visual')review={reviewer:'root and hex007_ui_audit',method:'Viewed final normal-entry screenshots; native card framing, controls, dock/detail, and lobby checked',result:'pass',conclusion:'Neutral ticket kit with native I–VI cards; no clipped or covered choice controls in attached PC and simulated-touch scenes.'};
   return{...c,status:'passed',environment,evidence:[...files.map(p=>({...proof(p),runtimeSHA256:meta.runtimeSHA256})),image(screenshot)],...(review?{review}:{})};
  }
  if(c.category==='docs'){files=['reports/hex007/freeze-equivalence.json'];environment={kind:'full-byte-hash-equivalence-and-state'};}
  return{...c,status:'passed',environment,evidence:files.map(p=>({...proof(p),runtimeSHA256:meta.runtimeSHA256}))};
 });
 const limitations=['Local implementation preview, not approval of a formal ZIP/APK or cloud update.','Android UA/isMobile/hasTouch is simulated; software WebGL is not hardware performance acceptance.','Previous HEX006 audio listening, complete mobile effects/range, physical Android and WAN limitations remain open.','Existing Kaltsit plus flesh-rejection equipment refresh-order interaction is recorded separately; it was not changed by this task.'];
 const acceptance={schema:1,id:'HEX-007-local-preview',version:meta.version,status:'draft',fingerprint:fp,rules:W.rulesFP(root,state),scope:state.task.affected,requirements:state.task.requirements.map(r=>r.id),cases,limitations,exactGameEquivalence:proof('reports/hex007/freeze-equivalence.json')};
 fs.writeFileSync(path.join(root,ACCEPT),JSON.stringify(acceptance,null,2)+'\n',{flag:'wx'});
 const output='C:/Users/20769/Documents/Codex/output/海克斯实验终端_配套UI预览';fs.mkdirSync(output,{recursive:true});
 const psFile=path.join(output,'启动预览.ps1'),launcher=path.join(output,'启动海克斯预览.cmd'),guide=path.join(output,'使用说明.txt'),picture=path.join(output,'浅灰配套选牌界面.png');
 const ps=`$ErrorActionPreference='Stop'\n$hexReady=$false\n$hexBusy=$false\ntry { $hexCaps=Invoke-RestMethod 'http://127.0.0.1:19029/api/capabilities' -TimeoutSec 2; if($hexCaps.capability -eq '${meta.capability}') { $hexReady=$true } else { $hexBusy=$true } } catch {}\nif($hexBusy) { throw '19029端口正在运行其他版本，请关闭该预览后重试。' }\nif(-not $hexReady) { Start-Process -FilePath 'D:/CodexBuild/node22.14-portable/node-v22.14.0-win-x64/node.exe' -ArgumentList @('D:/CodexBuild/ark-moba-sync197/tools/start-hex006.cjs','--port=19029','--source=${SOURCE}') -WorkingDirectory 'D:/CodexBuild/ark-moba-sync197' -WindowStyle Hidden; Start-Sleep -Milliseconds 1500 }\nStart-Process 'http://127.0.0.1:19029/'\n`;
 fs.writeFileSync(psFile,'\ufeff'+ps,{flag:'wx'});fs.writeFileSync(launcher,'@echo off\r\nchcp 65001 >nul\r\npowershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0启动预览.ps1"\r\n',{flag:'wx'});
 fs.writeFileSync(guide,'灰烬交汇 · 海克斯实验终端 · 本地实现预览\r\n\r\n双击“启动海克斯预览.cmd”，从游戏编成页进入“海克斯模式”。\r\n本机网址：http://127.0.0.1:19029/\r\n浅灰/石墨配套包含：入口、大厅模式、六轮选牌、已选六格栏、详情及主动技能瞄准。\r\n保留原版可露希尔I–VI卡框；0/3/6/9/12/15分钟各三选一，最多6次。\r\n选牌按1/2/3或点击；主动技能使用T或详情中的释放按钮。\r\n骑士戒律·新编：仅自己每持有50龙门币+5点攻速；余额减少时同步降低，遵循现有总攻速上限。\r\n半洗孤钻：所有敌方干员血攻防-25%；首次获得时当前等级×0.7向下取整，最低1级，队友重复取得不会再扣级。\r\n正式安装包与云端仍为原版本；当前没有发包、部署、推送或清理。\r\n','utf8');
 const chosenImage=uiCases.find(s=>s.device==='pc').images.find(i=>i.path.endsWith('-offer-prts.png'));fs.copyFileSync(path.join(root,chosenImage.path),picture);
 const subjects=['art-source/hex007/client.cjs','art-source/hex007/client-style.css','art-source/hex007/core.cjs','art-source/hex007/live-cards.json','art-source/hex007/implementation-notes.json','art-source/hex007/half-diamond-tests.cjs','art-source/hex007/knight-discipline-tests.cjs','art-source/hex007/dom-tests.cjs','art-source/hex007/verify-real-ui.cjs','art-source/hex007/verify-room-final.cjs','tools/build-hex007.cjs','tools/freeze-hex007.cjs','tools/finalize-hex007-preview.cjs','tools/verify-hex007-integration.cjs','tools/test-hex007-network.cjs','docs/design/hex007-visual-direction.md','docs/design/hex007-implementation.md'];
 for(const p of subjects)assert(fs.existsSync(path.join(root,p)),p);
 const receipt={schema:1,id:'HEX-007',kind:'implemented-local-preview',passed:true,implementationComplete:true,formalAcceptance:false,packagesBuilt:false,cloudDeployed:false,githubPushed:false,filesCleaned:false,version:meta.version,fingerprint:fp,source:proof(SOURCE),inventory:proof(INV),acceptance:proof(ACCEPT),subjects:Object.fromEntries(subjects.map(p=>[p,hash(p)])),evidence:reports,validation:proof('reports/hex007/final-validation.json'),freeze:proof('reports/hex007/freeze-equivalence.json'),frozenServer:proof('reports/hex007/frozen-server.json'),counts:{...validation.counts,normal:uiCases.reduce((n,s)=>n+s.cases.length,0),normalAndLobby:validation.counts.normal},matrix:{passed:cases.filter(c=>c.status==='passed').length,total:cases.length},artifacts:{directory:output,launcher:proof(launcher,'launcher'),launcherScript:proof(psFile,'launcher'),guide:proof(guide,'guide'),preview:proof(picture,'image'),url:'http://127.0.0.1:19029/'},limitations};
 fs.writeFileSync(path.join(root,DIAG),JSON.stringify(receipt,null,2)+'\n',{flag:'wx'});
 state.candidate={version:meta.version,baseVersion:'2.0.5',status:'frozen',game:meta.game,source:SOURCE,sourceSHA256:hash(SOURCE),inventory:INV,inventorySHA256:hash(INV),acceptance:ACCEPT,fingerprint:fp,targets:['pc'],reviewRequired:false,userReviewed:false,artifacts:[],preview:true,formalRelease:false};
 state.task.status='complete';state.task.stage='implemented-local-preview';state.task.authoredComplete=true;for(const r of state.task.requirements)r.status='implemented-and-local-preview-verified';
 state.task.results={diagnostics:proof(DIAG),source:proof(SOURCE),inventory:proof(INV),acceptance:proof(ACCEPT),game:meta.game,fingerprint:fp,counts:receipt.counts,artifacts:receipt.artifacts,formalAcceptance:false,packagesBuilt:false,cloudDeployed:false,githubPushed:false,filesCleaned:false};
 state.task.remaining=['正式发布前完成既有声音听感/移动特效范围、真机/硬件GPU与WAN验收；当前仅本地候选。'];
 state.task.nextAction='打开19029或新启动器体验浅灰海克斯配套UI；后续修改从HEX007冻结源新建候选，正式发包/部署须另过对应阶段门禁。';state.nextAction=state.task.nextAction;
 state.maintenanceSources.push({area:'hex007-neutral-ui-and-card-revisions',paths:[...subjects,SOURCE,INV,ACCEPT,DIAG],verification:'See source-bound final validation and exact full-file freeze equivalence.',note:'Neutral kit and UC09/UC05 user revisions in local preview. Formal distribution remains2.0.5; no packages/cloud/GitHub/cleanup.'});
 state.knownLimitations.push('HEX007本地浅灰UI及UC09/UC05已接入；凯尔希带攻击装备和血肉畸变时M3原有刷新顺序交叉需后续单列，未于本轮扩改。');
 fs.writeFileSync(path.join(root,'docs/project-state.json'),JSON.stringify(state,null,2)+'\n');
 return{passed:true,diagnostics:proof(DIAG),matrix:receipt.matrix,artifacts:receipt.artifacts,metadata:W.check({root})};
}
if(require.main===module){try{console.log(JSON.stringify(finalize()));}catch(e){console.error(e.stack);process.exitCode=1;}}
module.exports={finalize};
