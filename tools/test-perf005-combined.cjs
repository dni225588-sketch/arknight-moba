'use strict';
// Exercise the actual assembled server and embedded cores, not a synthetic installer.
const fs=require('node:fs'),path=require('node:path'),Module=require('node:module'),assert=require('node:assert/strict');
const W=require('./workflow.cjs'),A=require('./add-theresis.cjs'),root=path.resolve(__dirname,'..');
const options={};for(const x of process.argv.slice(2)){const m=/^--(tag|out)=(.+)$/.exec(x);assert(m&&!Object.hasOwn(options,m[1]));options[m[1]]=m[2];}
const tag=options.tag||'b1';assert(/^b[1-9][0-9]*$/.test(tag));
const source='docs/releases/PERF-005-'+tag+'-source.json',read=p=>fs.readFileSync(path.join(root,p)),json=p=>JSON.parse(read(p));
const meta=json(source),base=json(meta.inherited.source),game=path.join(root,meta.game),config=json(meta.game+'/lan-config.json');
const body=s=>{const r=A.browserCoreRange(s);return s.slice(r.bodyStart,r.bodyEnd);};
const nextRuntime=read(meta.game+'/assets/'+meta.runtime).toString(),oldRuntime=read(base.game+'/assets/'+base.runtime).toString();
assert.equal(W.sha(nextRuntime),meta.runtimeSHA256);assert.equal(W.sha(oldRuntime),base.runtimeSHA256);
const compile=(s,label)=>{const file=path.join(game,label+'.cjs'),m=new Module(file);m.filename=file;m.paths=Module._nodeModulePaths(game);m._compile(s,file);return m.exports;};
const engines=[{kind:'server',old:compile(read(base.game+'/lan-core.cjs').toString(),'combined-old-server'),next:compile(read(meta.game+'/lan-core.cjs').toString(),'combined-next-server')},
 {kind:'embedded',old:compile(body(oldRuntime),'combined-old-embedded'),next:compile(body(nextRuntime),'combined-next-embedded')}];
const roster=['wisdel','kaltsit','talulah','logos','ines','mon3tr','jian','silence2','gladiia','exusiai'];
const cards=[['UC05','UC12','A05','S05','UP01-IV','UC04'],['UP01-III','C05','UC08','UC07','NC03','S02'],['UC05','C04','UC01','UC03','UP01-II','S03'],
 ['UP02-V','UC04','NC01','C02','UP04-II','S04'],['P07','A02','UC01','UP05-IV','NC02','S01'],['EP02','UC05','A03','C02','UC04','S05'],
 ['UC01','UP01-IV','UC11','NC01','UP04-III','S03'],['P06','A02','UC03','UC05','UP05-III','S01'],['P02','C04','C01','A04','UP01-II','S02'],['UP01-III','UC08','NC03','UC01','UP04-II','S05']];
function rng(seed){let n=seed>>>0;return()=>((n=(Math.imul(n,1664525)+1013904223)>>>0)/4294967296);}
function trace(Core,hex){const saved=Math.random;Math.random=rng(500518);try{
 const m=new Core.Match(structuredClone(config),roster.map((hero,i)=>({id:'combined-'+i,name:hero,hero,team:i<5?'A':'E',bot:true})),{mode:'normal',fillAI:false});
 for(let i=0;i<400;i++)m.tick(.05);
 const lane=m.map.lanes.find(x=>x.id==='mid')||m.map.lanes[0],center=lane.points[Math.floor(lane.points.length/2)];
 for(const[i,p]of m.players.entries()){const q=m.nav.resolve(center.x+(i%5-2)*3,center.z+(i<5?-3:3));Object.assign(p,{x:q.x,z:q.z,gold:2000,lane:'mid',aiRole167:'mid',aiThink:0,target:null,dest:null,path:null,input:{x:0,z:0}});assert(m.nav.walkClear24(p.x,p.z));}
 for(const u of m.units)if(u.kind==='base')u.maxHp=u.hp=1e9;
 if(hex){delete m.hex206;m.hexInit206({mode:'hex',hexSeed206:500518});for(const[i,p]of m.players.entries()){p.hex206={selected:[],offer:null,round:6,stacks:{},timers:{},casts:{},lastXP:p.xp||0,baseAD:p.ad,baseHP:p.maxHp,baseRange:m.baseRange149k(p)};for(const id of cards[i])assert(m.hexGrant206(p,id));}}
 const rows=[];for(let i=0;i<160;i++){m.tick(.05);assert(!m.result);assert(!Core.TargetingPerformance005?.status(m).scopeActive,'Targeting scope escaped its synchronous call');assert(!Core.VisionDistancePerformance005?.status().scopeActive,'Distance ticket escaped its synchronous call');
  if(i%20===19){const views=[undefined,'A','E','N'].map(team=>m.snapshot(team));rows.push({tick:i+1,views:W.sha(JSON.stringify(views)),state:W.sha(JSON.stringify(m.units.map(u=>[u.id,u.x,u.z,u.hp,u.alive,u.target,u.laneTarget170,u.cd,u.anim,u.skillCd])))});}}
 return rows;
 }finally{Math.random=saved;}}
const report={schema:1,id:'PERF-005-combined-'+tag,passed:false,runtimeSHA256:meta.runtimeSHA256,fingerprint:W.fingerprint(meta),source:{path:source,sha256:W.fileHash(path.join(root,source))},parentRuntimeSHA256:base.runtimeSHA256,
 environment:{device:'logic',runtime:process.version,renderer:null},scenarios:[],limitations:['Controlled Node semantics, not FPS. Each engine is compared to its own parent; no global authority/client parity claim.',
  'Real map/native bots warm for20seconds, then are placed at legal mid-lane positions with2000coins and base HP1e9. Six cards are explicitly fixture-granted after warmup, not naturally acquired in20seconds.',
  'Eight measured simulation seconds per engine/mode. No full-match, all-character, mobile, native package or WAN assertion.']};
try{for(const e of engines)for(const hex of [false,true]){const old=trace(e.old,hex),next=trace(e.next,hex);assert.deepEqual(next,old,e.kind+' '+hex+' all ordered snapshot/position/target/animation/CD checkpoints');report.scenarios.push({kind:e.kind,mode:hex?'six-card':'normal',passed:true,warmupTicks:400,measuredTicks:160,checkpoints:next.length,teamsPerCheckpoint:4,trace:next});console.log(JSON.stringify({kind:e.kind,hex,passed:true}));}report.passed=true;}
catch(e){report.error=e.stack;process.exitCode=1;}
finally{const out=options.out||'reports/perf005/combined-'+tag+'.json';assert(!fs.existsSync(path.join(root,out)));fs.mkdirSync(path.dirname(path.join(root,out)),{recursive:true});fs.writeFileSync(path.join(root,out),JSON.stringify(report,null,2)+'\n',{flag:'wx'});console.log(JSON.stringify({passed:report.passed,out,error:report.error}));}
