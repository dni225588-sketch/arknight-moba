'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{spawnSync}=require('node:child_process');
// The historical filename is retained; current release identity selects its own proof.
const root=path.resolve(__dirname,'..'),release=JSON.parse(fs.readFileSync(path.join(root,'game/lan-config.json'),'utf8')).version;
assert(['2.0.0','2.0.1','2.0.2','2.0.3'].includes(release),'Current release runner requires 2.0.0, 2.0.1, 2.0.2 or 2.0.3');
const tag={'2.0.0':'200','2.0.1':'201','2.0.2':'202','2.0.3':'203'}[release],sourceTool='tools/release'+tag+'-source.cjs';
const tasks=[
 {name:'source',args:[sourceTool]},
 {name:'commands-and-minions',args:['--test','tools/tests/player-commands.test.cjs','tools/tests/minion-bodies.test.cjs','tools/tests/combat-polish200.test.cjs']},
 ...(['2.0.1','2.0.2','2.0.3'].includes(release)?[{name:'kaltsit-installed',args:['tools/test-kaltsit201-core.cjs','--game='+path.join(root,'game')]}]:[]),
 {name:'talulah-installed',args:['tools/test-talulah202-core.cjs','--game='+path.join(root,'game')]},
 {name:'r-spacing',args:['art-source/talulah202/fx/test-r-spaced-columns.cjs']},
 {name:'r-impact',args:['art-source/talulah202/fx/test-r-impact-radius.cjs']},
 {name:'r-area',args:['art-source/talulah202/runtime-preview/test-r-area.cjs']},
 {name:'fx-wave-budget',args:['art-source/talulah202/fx/test-wave-budget.cjs']},
 {name:'android-bridge',args:['native/android/test.cjs','--output-root='+path.join(root,'.local','ci'+tag+'-android-'+Date.now())]},
 ...(process.platform==='win32'?[{name:'pc-source',args:['native/pc/test-source.cjs']}]:[])
];
const arg=n=>process.argv.find(x=>x.startsWith('--'+n+'='))?.slice(n.length+3),shard=(arg('shard')||'1/1').split('/').map(Number),only=arg('only')?.split(',');
assert(shard.length===2&&shard.every(Number.isInteger)&&shard[0]>0&&shard[0]<=shard[1]&&shard[1]<=8,'Use --shard=N/M');
if(only)for(const name of only)assert(tasks.some(t=>t.name===name),'Unknown '+release+' check: '+name);
if(process.argv.includes('--list')){console.log(JSON.stringify(tasks.map(({name,args})=>({name,args})),null,2));process.exit(0);}
const selected=tasks.filter((t,i)=>i%shard[1]===shard[0]-1&&(!only||only.includes(t.name))),out=path.join(root,'reports','ci'+tag);fs.mkdirSync(out,{recursive:true});
const proof=require('./release'+tag+'-source.cjs');proof.verify();const results=[];
for(const task of selected){const started=Date.now(),r=spawnSync(process.execPath,task.args,{cwd:root,encoding:'utf8',windowsHide:true,timeout:600000,maxBuffer:16*1024*1024});
 const passed=!r.error&&r.status===0;results.push({name:task.name,passed,elapsedMs:Date.now()-started});fs.writeFileSync(path.join(out,task.name+'.log'),String(r.stdout||'')+'\n'+String(r.stderr||''));
 console.log((passed?'PASS ':'FAIL ')+task.name);if(!passed){console.error(String(r.error||r.stderr||r.stdout).slice(-5000));process.exitCode=1;}proof.verify();
}
fs.writeFileSync(path.join(out,'shard-'+shard.join('-')+'.json'),JSON.stringify({version:release,passed:results.every(x=>x.passed),checks:results,shard},null,2)+'\n');
