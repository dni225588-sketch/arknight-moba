'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),Module=require('node:module');
const W=require('./workflow.cjs'),{browserCoreRange}=require('./add-theresis.cjs');
const tag=process.argv[2];assert(/^b[1-9]\d*$/.test(tag));
const c=require('../.local/duke234/'+tag+'.json'),{meta,fp}=W.context(process.cwd(),c);
const game=path.resolve(c.game),source=k=>fs.readFileSync(path.join(game,k),'utf8'),rt=source('assets/'+meta.runtime);
const {bodyStart,bodyEnd}=browserCoreRange(rt),body=rt.slice(bodyStart,bodyEnd);
assert.equal(W.sha(rt),fp.runtimeSHA256);assert.equal(W.sha(body),meta.embeddedCoreSHA256);
assert.equal(W.sha(source('lan-core.cjs')),fp.coreSHA256);assert.equal(W.sha(source('lan-config.json')),fp.configSHA256);
const mod=new Module(path.join(game,'windup-offline.cjs'));mod.filename=mod.id;mod.paths=Module._nodeModulePaths(game);mod._compile(body,mod.filename);
const report={task:'BOSS-234-27',tag,runtimeSHA256:fp.runtimeSHA256,fingerprint:fp,testSHA256:W.fileHash(__filename),passed:false,engines:{},
 scope:'Actual Match ticks on sanctuary-forest-185 with caster and enemy walking from base. Sandbox level 18 and frozen minions. Vary R timing around an attack windup. Verify movement after expiry.'};
for(const [name,Core] of Object.entries({server:require(path.join(game,'lan-core.cjs')),offline:mod.exports})){
 const rows=report.engines[name]=[];
 for(let delay=0;delay<=4;delay++){
   const config=JSON.parse(source('lan-config.json'));config.devSandbox=true;
   const m=new Core.Match(config,[{id:'a',hero:'duke234',dukeTrialUnlocked:true,team:'A',bot:false},{id:'e',hero:'typhon',team:'E',bot:false}],{fillAI:false});
   const [p,u]=m.players,tick=n=>{for(let i=0;i<n;i++)m.tick(.05);};
   const order=(q,id='a')=>assert(m.intent(id,q),JSON.stringify(q));
   order({type:'dev',level:18,clearMinions:true,freezeWave:true});
   for(let i=0;i<3;i++)order({type:'learn',i:2});
   tick(105);order({type:'moveTo',x:-1.8,z:-1.8});order({type:'moveTo',x:1.8,z:1.8},'e');tick(360);
   order({type:'attack',target:'e',p:{x:u.x,z:u.z}});
   for(let i=0;i<160;i++){tick(1);if(m.snapshot('A').units.find(r=>r.id==='a').duke234.unlocked)break;}
   tick(delay);order({type:'skill',i:2,p:{x:u.x,z:u.z}});
   tick(6);const atImpact=p.attack188?.phase||null;
   tick(4);assert(p.court234.body&&p.hero==='typhon'&&!u.alive);
   order({type:'move',x:1,z:0});tick(90);order({type:'move',x:-1,z:0});tick(20);
   assert(p.hero==='duke234'&&!p.court234.body&&p.team==='A'&&p.alive);
   const returned=p.attack188?.phase||null,x=p.x;
   order({type:'move',x:-1,z:0});tick(8);
   rows.push({delay,atImpact,returned,x,end:p.x,moved:x-p.x>1});
 }
 console.log(name,rows);
}
assert.deepEqual(report.engines.server,report.engines.offline);
report.passed=report.engines.server.some(r=>r.atImpact==='windup')&&report.engines.server.every(r=>r.returned!=='windup'&&r.moved);
fs.writeFileSync('reports/duke234/windup-'+tag+'.json',JSON.stringify(report,null,2)+'\n',{flag:'wx'});
assert(report.passed,'Expired windup blocks movement after possession');

