'use strict';
const fs=require('fs'),path=require('path'),cp=require('child_process'),assert=require('assert/strict'),Module=require('module');
const W=require('./workflow.cjs'),{browserCoreRange}=require('./add-theresis.cjs');
const root=path.resolve(__dirname,'..'),os=process.argv[2];assert(['pc','android'].includes(os));process.chdir(root);
const out='reports/hex009/b2/',read=p=>JSON.parse(fs.readFileSync(p,'utf8').replace(/^\uFEFF/,'')),meta=read('docs/releases/HEX-009-b2-source.json');let game,apk;
if(os==='pc'){const host=read(out+'pc-host-b2/native-host.json');assert(host.passed);game=host.extractedDirectory;}
else{
 const build=read('.local/package207/android-build-b2/verification/build.json');apk=build.apk;assert.equal(W.fileHash(apk),build.sha256);
 game=path.resolve(out,'android-product-rules');fs.mkdirSync(game,{recursive:true});
 const py=path.join(process.env.USERPROFILE,'AppData/Local/Programs/Python/Python312/python.exe');
 cp.execFileSync(py,['-c',`import sys,zipfile,pathlib
with zipfile.ZipFile(sys.argv[1]) as z:
 for n in ['moba_single.html','assets/'+sys.argv[3]]:
  p=pathlib.Path(sys.argv[2])/n;p.parent.mkdir(exist_ok=True,parents=True);p.write_bytes(z.read('assets/game/'+n))`,apk,game,meta.runtime],{windowsHide:true});
}
const file=fs.readFileSync(path.join(game,'moba_single.html'),'utf8').match(/data-runtime-05="([^"]+)"/)[1];
const bytes=fs.readFileSync(path.join(game,file));assert.equal(W.sha(bytes),meta.runtimeSHA256);
const src=bytes.toString(),r=browserCoreRange(src),m=new Module(path.join(root,'_product.cjs'));m.filename=m.id;m.paths=module.paths;m._compile(src.slice(r.bodyStart,r.bodyEnd),m.id);
const configFile=path.join(os==='pc'?game:meta.game,'lan-config.json');assert.equal(W.fileHash(configFile),meta.configSHA256);const config=read(configFile),engines={embedded:m.exports.Match};
if(os==='pc'){const core=path.join(game,'lan-core.cjs');assert.equal(W.fileHash(core),meta.coreSHA256);engines.server=require(core).Match;}
const report={platform:os,runtimeSHA256:W.sha(bytes),artifact:os==='pc'?read(out+'pc-host-b2/native-host.json').zip.sha256:W.fileHash(apk),fixtureConfigSHA256:W.fileHash(configFile),tests:{},passed:false};
for(const [name,M] of Object.entries(engines)){
 const match=new M(config,[{id:'a',team:'A',hero:'exusiai'},{id:'h',team:'A',hero:'chen'},{id:'v',team:'E',hero:'chen'}],{fillAI:false,mode:'hex'}),[a,h,v]=match.players;
 match.t=30;for(const [i,p]of match.players.entries())Object.assign(p,{x:i,z:0,bot:false,connected:true});
 const unit=(id,team)=>match.add({id,team,kind:'minion',x:1,z:0,maxHp:1000,hp:1000,ad:30,range:13,armor:0,mr:0,items:[],buffs:{},atkCd:1,cd:100,speed:0});
 const ally=unit('ally',a.team),mob=unit('enemy',v.team);assert(match.hexGrant206(a,'UC04'));const ad=a.ad;
 assert(match.hexGrant206(h,'UC03'));assert(Math.abs(a.ad-ad*1.35)<1e-6);assert.equal(ally.ad,30);
 assert(match.hexGrant206(h,'NC05'));assert.equal(match.itemIncoming160(a,mob,100,false),200);assert.equal(match.itemIncoming160(ally,mob,100,false),100);
 match.damage(a,mob,1e7,false,true);assert(!mob.alive);assert.equal(a.hex206.stacks.UC04,0);
 match.damage(a,v,1e7,false,true);assert(!v.alive);assert.equal(a.hex206.stacks.UC04,1);
 assert(match.hexGrant206(h,'NC04'));v.x=12;assert.equal(match.itemIncoming160(a,v,100,false),200);
 report.tests[name]={minionKillStacks:0,operatorKillStacks:1,alliedMinionAttack:ally.ad,closeHeroToMinion:200,closeMinionToMinion:100,rangeEndpoint:200};
}
report.passed=true;fs.writeFileSync(out+os+'-product-rules.json',JSON.stringify(report,null,2)+'\n');console.log(report);
