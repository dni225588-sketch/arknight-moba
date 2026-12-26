'use strict';
// Only self-contained checks that use source and assets shipped in this repo.
const fs=require('node:fs'),path=require('node:path'),{spawnSync}=require('node:child_process');
const root=path.resolve(__dirname,'..');
if(['2.0.0','2.0.1','2.0.2','2.0.3'].includes(JSON.parse(fs.readFileSync(path.join(root,'game/lan-config.json'),'utf8')).version)){
 const r=spawnSync(process.execPath,[path.join(root,'tools/ci-regression200.cjs'),...process.argv.slice(2)],{cwd:root,stdio:'inherit',windowsHide:true});
 if(r.error)throw r.error;process.exit(r.status??1);
}
const U=require('./jian186-patch-utils.cjs'),game=path.join(root,'game'),runtime=U.linkedRuntime(fs.readFileSync(path.join(game,'moba_single.html'),'utf8')),runtimeSHA256=U.sha256(fs.readFileSync(path.join(game,'assets',runtime)));
const tests=[
 {name:'test-upstream-pr6.cjs',installed:true},
 {name:'tests/minion-bodies.test.cjs',args:['--engine=server'],label:'minion-bodies (server)'},
 {name:'tests/minion-bodies.test.cjs',args:['--engine=CORE23'],label:'minion-bodies (CORE23)'},
 'tests/player-commands.test.cjs',
 'tests/combat-polish200.test.cjs',
 {name:'test-pr8-compat1951.cjs',installed:true,label:'PR8 + 195 dual-engine compatibility'},
 'test-theresis.cjs','test-theresis-trial.cjs',
 'test-theresis-attack191.cjs',{name:'test-theresis-audio.cjs',raw:true},'test-theresis-attack-audio193.cjs','test-theresis-q191.cjs',
 'test-theresis-q192.cjs','test-theresis-portrait192.cjs','test-chen190.cjs',
 'test-wang189-board.cjs','test-wang189-native.cjs',
 'test-theresis-e193.cjs','test-theresis-q193.cjs','test-jian193.cjs',
 'test-jian193-availability.cjs','test-jian193-native.cjs','test-lane-navigation193.cjs',
 'test-texas193.cjs','test-texas193-availability.cjs','test-texas193-visuals.cjs',
 'test-mobile-status193.cjs','test-theresis-trial-navigation193.cjs',
 'test-jian194-portrait.cjs','test-jian194-audio.cjs','test-texas194-audio.cjs',
 'test-texas194-feedback.cjs','test-combat194.cjs','test-controls194.cjs',
 'test-minions194.cjs',{name:'test-minion-separation194.cjs',installed:false,args:['--legacy-reference'],label:'minion-separation194 (legacy reference)'},
 'test-native-particle194.cjs','test-melee-vfx194.cjs','test-vfx-ranged194.cjs',
 'test-support-vfx194.cjs','test-render-contract194.cjs','test-mudrock194.cjs',
 'test-native-custom-material194.cjs','test-native-canvas-alpha194.cjs','test-native-clear194.cjs',
 'test-melee-ordinary194.cjs','test-ranged-ordinary194.cjs','test-support-custom194.cjs',
 'test-support-ordinary194.cjs','test-nearl-ordinary194.cjs','test-support-remaining194.cjs','test-haruka-wave-boundary194.cjs','test-support-zdistort194.cjs','test-support-skinned194.cjs',
 'test-eyja-native-calibration194.cjs','test-eyja-summer-projectiles194.cjs','test-ranged-projectile-placement194.cjs',
 'test-ranged-material-defaults194.cjs','test-ranged-custom-materials194.cjs',
 'test-eyja-composite-alpha194.cjs','test-ranged-mesh-colors194.cjs','test-ranged-mobile-ui194.cjs',
 'test-ranged-body-space194.cjs','test-support-special194-fixtures.cjs','test-support-portable194.cjs',
 'test-support-anchors194.cjs','test-ranged-attachments194.cjs',
 'test-summoners194.cjs',{name:'test-playerhud194.cjs',raw:true},'test-skill-icons1951.cjs',
 {name:'test-ammo-hud1951.cjs',installed:true},'test-shop194.cjs',
 'test-zuole-shield194.cjs','test-dionysus-qer194.cjs','test-zuole-e194.cjs','test-ceobe-e194.cjs',
 {name:'test-ines195.cjs',installed:true},{name:'test-ew195.cjs',installed:true},
 {name:'test-logos195.cjs',installed:true},{name:'test-snapshot195.cjs',installed:true},
 {name:'test-ew195-fx.cjs',installed:true},{name:'test-logos195-fx.cjs',installed:true},
 {name:'test-rework-audio195.cjs',installed:true},
 {name:'test-bounty1953.cjs',installed:true},
 {name:'test-bounty1953-ui.cjs',installed:true},
 {name:'test-bounty1953-transport.cjs',installed:true},
 {name:'test-qa-resource-clock194.cjs',installed:false,label:'QA resource-clock scheduling contract'},
 {name:'test-viviana196.cjs',installed:true,raw:true},
 {name:'test-viviana196-transport.cjs',installed:true,raw:true},
 {name:'test-viviana196-ui.cjs',installed:true,raw:true,args:['--game',game]},
 ...['test-release197.cjs','test-render197.cjs','test-fx-budget197.cjs','test-logos-idle197.cjs','test-pc-load197.cjs'].map(name=>({name,raw:true})),
 {name:'compose-client199.cjs',raw:true,installed:false,args:['--check']},
 {name:'test-texas-q-buffer199.cjs',raw:true,installed:true},
 {name:'test-client199-state.cjs',raw:true,installed:false},
 {name:'test-client199-theme.cjs',raw:true,installed:false},
 ...['heroes','targeting','movement','lobby-server'].map(suite=>({name:'test-feedback199.cjs',raw:true,installed:true,label:'feedback199 '+suite,args:['--suite='+suite]})),
 {name:'test-ai-retreat198.cjs',raw:true,installed:true,args:['--repo='+root]},
 {name:'test-ai198-edges.cjs',raw:true,installed:true,args:['--repo='+root]},
 {name:'test-vision198.cjs',raw:true,installed:true},
 {name:'../native/android/test.cjs',raw:true,installed:false,label:'Android fixed-origin bridge (Java + JS contracts)'}
];
if(process.argv.includes('--list')){console.log(JSON.stringify(tests.map(t=>typeof t==='string'?{name:t}:t),null,2));process.exit(0);}
const shardArg=process.argv.find(a=>a.startsWith('--shard='))?.slice(8),shard=shardArg?shardArg.split('/').map(Number):[1,1];
if(shard.length!==2||!shard.every(Number.isInteger)||shard[0]<1||shard[0]>shard[1]||shard[1]>8)throw Error('Use --shard=N/M, 1 <= N <= M <= 8');
const onlyArg=process.argv.find(a=>a.startsWith('--only='))?.slice(7),only=onlyArg?new Set(onlyArg.split(',')):null;
if(only)for(const name of only)if(!tests.some(t=>typeof t==='string'?t===name:t.name===name||t.label===name))throw Error('Unknown focused CI suite: '+name);
const selected=tests.filter((t,i)=>i%shard[1]===shard[0]-1&&(!only||only.has(typeof t==='string'?t:t.name)||only.has(t.label))),rawNames=new Set(['test-upstream-pr6.cjs','tests/minion-bodies.test.cjs','tests/player-commands.test.cjs','tests/combat-polish200.test.cjs','test-bounty1953-transport.cjs','test-bounty1953-ui.cjs','test-ammo-hud1951.cjs']);
const compatibility=new Map([['test-ew195.cjs','ew195'],['test-logos195.cjs','logos195'],['test-bounty1953.cjs','bounty1953'],['test-pr8-compat1951.cjs','pr8-compat1951']]);
let fixture=null,passed=0;
// Fixture assets are read-only hardlinks. Recheck the actual delivered source
// on success and on test failure so no legacy test can silently mutate them.
process.on('exit',()=>{try{require('./test-release197.cjs');}catch(e){console.error('Final installed-source integrity failed: '+e.message);process.exitCode=1;}});
function presentation(){if(!fixture){fs.mkdirSync(path.join(root,'.local'),{recursive:true});fixture=require('./ci-presentation-fixture197.cjs').prepare();console.log('Presentation fixture: exact JSON inlining, all 197 logic retained: '+fixture.target);}return fixture;}
for(const entry of selected){
 const spec=typeof entry==='string'?{name:entry}:entry,name=spec.name,label=spec.label||name,worker=compatibility.get(name),raw=spec.raw||rawNames.has(name)||worker;
 const scope=raw?root:presentation().target,scopeGame=path.join(scope,'game'),scopeRuntime=raw?runtime:fixture.runtimes.at(-1).name,expected=raw?runtimeSHA256:fixture.runtimes.at(-1).fixtureSHA256;
 const file=path.join(scope,'tools',worker?'test-viviana196-compat.cjs':name);
 if(!fs.existsSync(file))throw Error('Missing regression check: '+name);
 const installed=spec.installed??(name.includes('194')||['test-theresis-q193.cjs','test-theresis-e193.cjs','test-theresis-attack-audio193.cjs','test-jian193.cjs','test-jian193-availability.cjs','test-lane-navigation193.cjs','test-texas193.cjs','test-texas193-availability.cjs','test-texas193-visuals.cjs','test-mobile-status193.cjs','test-theresis-trial-navigation193.cjs'].includes(name));
 const args=['--max-old-space-size=4096',...(Number(process.versions.node.split('.')[0])>=24?['--no-opt']:[]),'--require',path.join(scope,'tools/feedback199-test-compat.cjs'),file,'--game='+scopeGame,...(worker?['--worker='+worker,'--outdir='+path.join(root,'reports/ci197/installed-'+worker)]:[]),...(installed?['--installed','--expected-sha='+expected]:[]),...(spec.args||[])];
 const timeout=['test-theresis-trial-navigation193.cjs','test-lane-navigation193.cjs','test-jian193.cjs','test-combat194.cjs','test-controls194.cjs'].includes(name)?300000:120000;
 const started=Date.now(),r=spawnSync(process.execPath,args,{cwd:scope,encoding:'utf8',windowsHide:true,timeout,maxBuffer:8*1024*1024});
 if(r.error||r.status!==0){
  console.error('FAIL '+label+' ['+(raw?'raw installed':'inline-JSON presentation')+']\n'+JSON.stringify({node:process.version,status:r.status,signal:r.signal,elapsedMs:Date.now()-started,error:r.error?{code:r.error.code,message:r.error.message}:null,stdoutTail:String(r.stdout||'').slice(-5000),stderrHead:String(r.stderr||'').slice(0,5000),stderrTail:String(r.stderr||'').slice(-1500)}));
  process.exitCode=1;continue;
 }
 passed++;console.log('PASS '+label+' ['+(raw?'raw installed':'inline-JSON presentation')+']');
}
console.log('Passed '+passed+'/'+selected.length+' suites (shard '+shard.join('/')+', '+tests.length+' suites total).');
