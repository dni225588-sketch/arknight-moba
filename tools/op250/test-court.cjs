'use strict';
// OP250-10 • node tools/op250/test-court.cjs b4 pc|mobile
// Preserve the FX-237 combat assertions and WAV capture. Add release identity,
// roster, deployment, actual first upgrade and a fixed Mlynar possession target.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const W=require('../workflow.cjs'),root=path.resolve(__dirname,'../..');
const [tag,device]=process.argv.slice(2);
assert(/^b[1-9]\d*$/.test(tag)&&+tag.slice(1)>=4&&['pc','mobile'].includes(device));
process.chdir(root);
const entry=require('../../.local/op250/'+tag+'.json'),ctx=W.context(root,entry);
const {meta,fp}=ctx;
assert.equal(entry.tag,tag);
assert.equal(meta.game,entry.game);
assert.equal(meta.version,'2.5.0');
assert.equal(meta.formalRelease,true);
assert.equal(meta.preview,false);
assert.equal(meta.build,'ark-moba-release-2500');
const base='docs/releases/2.4.9-source.json';
assert.equal(W.fileHash(base),'2fcd8d59f072096a3cf3b8a5ad8637483059925df89eb1d940a9380389ed701f');
const ref=JSON.parse(fs.readFileSync(base,'utf8'));
const game=W.verifyGame(path.resolve(root,entry.game),ctx,{full:false});
const runtime=fs.readFileSync(path.join(game,'assets',meta.runtime),'utf8');
assert.equal(W.sha(runtime),fp.runtimeSHA256);
// Duke definitions and previous E/normal attack data remain intact.
function readConfig(metadata){
 const name=path.resolve(root,metadata.game,'lan-config.json');
 assert.equal(W.fileHash(name),metadata.configSHA256);
 return JSON.parse(fs.readFileSync(name,'utf8'));
}
assert.deepEqual(readConfig(meta).heroes.duke234,readConfig(ref).heroes.duke234);
for(const file of ['tools/op250/ther-core.cjs','tools/op250/court.cjs','tools/op250/court-mix.js'])assert.equal(W.fileHash(file),meta.sourceBuildInputs[file]);
const {browserCoreRange}=require('../add-theresis.cjs'),pos=browserCoreRange(runtime);
assert.equal(W.sha(runtime.slice(pos.bodyStart,pos.bodyEnd)),meta.embeddedCoreSHA256);
assert.equal(W.fileHash(path.join(game,'lan-core.cjs')),meta.coreSHA256);
const beforeAudio=fs.readFileSync(path.join(ref.game,'assets',ref.runtime),'utf8');
for(const text of ["e:[['e_atk_bldmnrchmgc',.095,0],['e_atk_bldmnrchsarls',.15,.18]]","hit:[.19,182,44,.44,.14]","attack:[['e_atk_bldmnrch',.82,0]]"])assert(beforeAudio.includes(text)&&runtime.includes(text));
assert.notEqual(meta.configSHA256,ref.configSHA256);
assert.notEqual(fp.capability,W.fingerprint(ref).capability);
const fixture='tools/test-fx237.cjs',fixtureSHA256=W.fileHash(fixture);
assert.equal(fixtureSHA256,'59889515b2c35f35a4aa2a0f252c65f7833d23769ac750262efe2b685538ce87');
const releaseInfo={version:meta.version,build:meta.build,releaseId:meta.releaseId,source:entry.source,
  sourceSHA256:entry.sourceSHA256,formalRelease:meta.formalRelease,fixture,fixtureSHA256,base,
  originalConfigSHA256:ref.configSHA256,configSHA256:meta.configSHA256,embeddedCoreSHA256:meta.embeddedCoreSHA256,
  changedConfigFields:['version','build','heroes'],dukeSkillsUnchanged:true};
let driver=fs.readFileSync(fixture,'utf8');
function replace(needle,value){
  assert.equal(driver.split(needle).length,2,'Expected one fixture anchor: '+needle);
  driver=driver.replace(needle,()=>value);
}
function before(anchor,extra){replace(anchor,extra+'\n '+anchor)}
// Adapt only the test fixture. The page receives the original runtime bytes
// from the actual game server, verified against the release fingerprint.
replace("const W=require('./workflow.cjs'),{load}=require('../art-source/duke234/trial-test.cjs');",
        "const W=require('./workflow.cjs');");
replace("const root=path.resolve(__dirname,'..'),{game,meta,fp,runtime}=load(path.join(root,'.local/duke234',tag+'.json'));",
        "const {root,game,meta,fp,runtime,releaseInfo}=candidate;");
replace("const release=require('../docs/releases/2.1.2-source.json');","const release=require('../'+releaseInfo.source);");
replace("const dest='reports/fx237/'+tag+'/visual-'+device+'/'+Date.now()","const dest='reports/op250/'+tag+'/combat-'+device+'-duke234'");
replace('window.fxAudio237.push({length:', 'window.fxAudio237.push({stack250:new Error().stack,length:');
before('const native=tail.fx.nativeAudio;', "assert.equal(tail.fx.soft250.column250,1,'one impact for three minions and one operator');assert.equal(tail.fx.soft250.r,1);assert(tail.fx.soft250.stun>=1);assert(tail.fx.soft250.take&&tail.fx.soft250.return);");
replace("task:'FX-237',tag,device","task:'OP250-10',tag,device,releaseInfo,skills:[]");

replace('PC keyboard / emulated touch aiming, scripted casts.',
        'Reserve Mlynar in the quick battle before Match initialization. Real first Q upgrade, Q/R aiming and E via keyboard or emulated touch. Then use controlled levels and Match for basic attack and Q/R release.');
replace("matchId:'fx237-test'","matchId:'rel238-visual'");
function reserve(){
 const creation='local23=new CORE23.Match(c,seats149s,';
 assert.equal(runtime.split(creation).length,2);
 const loc=runtime.slice(0,runtime.indexOf(creation)).split('\n');
 return cdp.send('Debugger.setBreakpointByUrl',{url:runtimeURL,lineNumber:loc.length-1,columnNumber:loc.at(-1).length});
}
async function onRoster(){
 const expression='seats149s.length===1 && seats149s.push({id:"botE0",team:"E",bot:true,hero:"mlynar"})===2';
 const r=await cdp.send('Debugger.evaluateOnCallFrame',{callFrameId:callFrames[0].callFrameId,expression});
 if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text);
 assert.equal(r.result.value,true,'Unexpected quick battle roster');
 report.reservedVictim='mlynar';
 await cdp.send('Debugger.removeBreakpoint',{breakpointId:rosterBreak});
}
before("cdp.on('Debugger.paused'",reserve.toString()+"\n const {breakpointId:rosterBreak}=await reserve();");
before("if(hitBreakpoints.includes(breakpointId)){",onRoster.toString()+"\n   if(hitBreakpoints.includes(rosterBreak))await onRoster();");
replace("),[q,v]=foes;","),v=foes.find(u=>u.hero==='mlynar'&&u.id==='botE0'),q=foes.find(u=>u!==v);");
before("await tap(page.locator('#draftQuick149s'));","await page.waitForTimeout(330);await shot('roster');");
before("await page.locator('#matchDeployment').waitFor({state:'hidden'});","await page.waitForTimeout(500);await shot('deployment');");
async function levels(label,expected){
 const row=await page.evaluate(label=>{
  const {m}=courtTest,p=m.players.find(u=>u.id==='local23'),ui=__TACTICALUI.state();
  return {label,time:m.t,hero:p.hero,level:p.level,match:[...p.skillLv],uiHero:ui.hero,
          display:ui.skills.map(s=>s.level),skills:ui.skills};
 },label);
 report.skills.push(row);
 assert.equal(row.hero,row.uiHero,label+' hero');
 assert.deepEqual(row.match,expected,label+' Match levels');
 assert.deepEqual(row.display,expected,label+' HUD levels');
}
before('async function enter(){',levels.toString());
async function opening(){
 assert.equal(report.reservedVictim,'mlynar');
 await levels('opening',[0,0,0]);
 await shot('opening');
 if(mobile)await page.locator('#mobileSkill0').tap();
 else await page.keyboard.press('Control+q');
 await page.waitForFunction(()=>__TACTICALUI.state().skills[0].level===1,null,{timeout:6000});
 await levels('first-q',[1,0,0]);
 await shot('learned-q');
}
before('report.setup=await page.evaluate(()=>{',opening.toString()+'\n await opening();');
before("await shot('idle');","assert.equal(report.setup.foes[1],'mlynar');await levels('controlled',[5,5,3]);");
before("const qAim=await aim(0);","await levels('before-q',[5,5,3]);");
before("await arm(['e-cast'","await levels('before-e',[5,5,3]);");
before("r.aim=await aim(2);","await levels('before-r',[5,5,3]);");
before("r.after=await page.evaluate(()=>{","await levels('possess',[5,5,0]);");
before("await shot('cleanup');","await levels('cleanup',[5,5,3]);");
before("assert.deepEqual(a.body,a.foe);","assert.equal(a.body,'mlynar');");
new Function('require','__dirname','__filename','candidate',driver)(
  require('node:module').createRequire(path.resolve(fixture)),path.resolve('tools'),__filename,{root,game,meta,fp,runtime,releaseInfo});
