'use strict';
// REL-238-01 • node tools/test-rel238-visual.cjs b25 pc|mobile
// Preserve the FX-237 combat assertions and WAV capture. Add release identity,
// roster, deployment, actual first upgrade and a fixed Mlynar possession target.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const W=require('./workflow.cjs'),root=path.resolve(__dirname,'..');
const [tag,device]=process.argv.slice(2);
assert(/^b[1-9]\d*$/.test(tag)&&+tag.slice(1)>=25&&['pc','mobile'].includes(device));
process.chdir(root);
const entry=require('../.local/duke234/'+tag+'.json'),ctx=W.context(root,entry);
const {meta,fp}=ctx;
assert.equal(entry.tag,tag);
assert.equal(meta.game,entry.game);
assert.equal(meta.version,'2.4.9');
assert.equal(meta.formalRelease,true);
assert.equal(meta.preview,false);
assert.equal(meta.build,'ark-moba-release-2490');
const base='docs/releases/FX-237-b24-source.json';
assert.equal(W.fileHash(base),'687355f284fe83a65175fccc3cdf7b68484382648ebd782efb0e215bd40520d0');
const ref=JSON.parse(fs.readFileSync(base,'utf8'));
assert.notEqual(meta.runtimeSHA256,ref.runtimeSHA256);
for(const key of ['coreSHA256','embeddedCoreSHA256'])assert.equal(meta[key],ref[key],key);
const game=W.verifyGame(path.resolve(root,entry.game),ctx,{full:false});
const runtime=fs.readFileSync(path.join(game,'assets',meta.runtime),'utf8');
assert.equal(W.sha(runtime),fp.runtimeSHA256);
// This release changes only the two version fields in the game config.
function readConfig(metadata){
 const name=path.resolve(root,metadata.game,'lan-config.json');
 assert.equal(W.fileHash(name),metadata.configSHA256);
 return JSON.parse(fs.readFileSync(name,'utf8'));
}
assert.deepEqual(readConfig(meta),{...readConfig(ref),version:'2.4.9',build:'ark-moba-release-2490'});
assert.notEqual(meta.configSHA256,ref.configSHA256);
assert.notEqual(fp.capability,W.fingerprint(ref).capability);
const fixture='tools/test-fx237.cjs',fixtureSHA256=W.fileHash(fixture);
assert.equal(fixtureSHA256,'59889515b2c35f35a4aa2a0f252c65f7833d23769ac750262efe2b685538ce87');
const releaseInfo={version:meta.version,build:meta.build,releaseId:meta.releaseId,source:entry.source,
  sourceSHA256:entry.sourceSHA256,formalRelease:meta.formalRelease,fixture,fixtureSHA256,base,
  originalConfigSHA256:ref.configSHA256,configSHA256:meta.configSHA256,embeddedCoreSHA256:meta.embeddedCoreSHA256,
  changedConfigFields:['version','build']};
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
// The 2.1.2 reference and b24 agree on both combat cores and the old config.
// The new config was checked in full above with the version delta applied.
replace("assert.equal(meta[key],release[key],key);",
        "assert.equal(key==='configSHA256'?releaseInfo.originalConfigSHA256:meta[key],release[key],key);");
replace("task:'FX-237',tag,device","task:'REL-238-01',tag,device,releaseInfo,skills:[]");
replace("reports/fx237/","reports/rel238/");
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
  require,__dirname,__filename,{root,game,meta,fp,runtime,releaseInfo});
