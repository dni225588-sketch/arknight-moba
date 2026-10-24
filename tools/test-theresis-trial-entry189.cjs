'use strict';
// Real trial installer + authoritative Match, executing the actual URL boot
// branch before the post-DEV installer. Product and frozen release stay intact.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),U=require('./jian186-patch-utils.cjs'),patch=require('./patch-theresis-trial-entry189.cjs');
const config=JSON.parse(fs.readFileSync(path.join(root,'game/lan-config.json'),'utf8'));
const core=require(path.join(root,'game/lan-core.cjs'));
const html=fs.readFileSync(path.join(root,'game/moba_single.html'),'utf8'),runtime=U.linkedRuntime(html),before=fs.readFileSync(path.join(root,'game/assets',runtime),'utf8'),after=patch.buildRuntime(before);
const client=after.slice(after.indexOf('/* THERESIS_TRIAL_CLIENT_BEGIN */'),after.indexOf('/* THERESIS_TRIAL_CLIENT_END */')+'/* THERESIS_TRIAL_CLIENT_END */'.length);
function auto(source){const a=source.indexOf('if(hsel&&HEROES[hsel]&&!demo&&!qq.has("lan")'),b=source.indexOf('}if(!demo&&!hsel)',a);assert(a>=0&&b>a);return source.slice(a,b+1);}
const checks=[],check=(name,fn)=>{fn();checks.push({name,passed:true});};
function page(url,{mobile=false,hero='surtr',mapId,existing=null}={}){
 let current=new URL(url);const nodes=new Map(),timers=[],events=[],calls={ordinary:0,trial:0,styleMounts:0,entryMounts:0},storage=new Map();
 const map=JSON.parse(JSON.stringify(config.maps17[mapId||current.searchParams.get('map')||config.map.id]||{map:config.map,solids:config.solids}));
 const heroes=JSON.parse(JSON.stringify(config.heroes)),row={insertBefore(el){calls.entryMounts++;nodes.set(el.id,el);}};
 const location={get href(){return current.href;},get search(){return current.search;},assign(url){calls.navigation=url;}};
 const ctx={console,Date,Math,Map,Set,WeakSet,URL,URLSearchParams,performance,
  location,history:{replaceState(a,b,url){current=new URL(url,current);}},localStorage:{getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v)},sessionStorage:{setItem:(k,v)=>storage.set(k,v)},
  document:{head:{appendChild(el){calls.styleMounts++;nodes.set(el.id,el);}},querySelector:s=>s==='#select .prtsSelectActions'?row:null,querySelectorAll:()=>[],getElementById:k=>nodes.get(k)||null,createElement:()=>({dataset:{},style:{},setAttribute(){}})},
  CustomEvent:function(type){this.type=type;},addEventListener(){},dispatchEvent(){},setTimeout(fn){timers.push(fn);},
  HEROES:heroes,hero:heroes[hero],selHeroKey:hero,MAP:map.map,CORE23:core,local23:existing,acc23:0,initializing23:false,gameSpeed:0,summons:['flash','heal'],
  LAN:{active:false,token:null,room:null,id:null},hsel:current.searchParams.get('hero'),qq:current.searchParams,demo:current.searchParams.get('demo'),MOBILE_BOOT177:mobile,
  tacticalNotice(s){events.push(s);},buildSelectPanel(){},practiceLevel6(){},practiceCooldown6(){},attachOfflineReplay165(){},
  offlineDeploy81(s,done){calls.trial++;done();},lanFrame(){},lanSync(s){ctx.LAN.snapshot=s;},
  selectHero(key){ctx.hero=heroes[key];ctx.selHeroKey=key;},TRAINING_UI176:{consumeStart:()=>false}
 };
 ctx.window=ctx;ctx.__EXPANSION={config:()=>({...JSON.parse(JSON.stringify(config)),...JSON.parse(JSON.stringify(map))})};
 ctx.startLocal23=options=>{calls.ordinary++;calls.options=options;const cfg=ctx.__EXPANSION.config();ctx.local23=new core.Match(cfg,[{id:'local23',team:'A',hero:ctx.selHeroKey}],{fillAI:true});};
 ctx.lanStartView=s=>{ctx.LAN.active=true;ctx.LAN.me=s.units.find(u=>u.id==='local23');};ctx.syncLocal23=()=>ctx.lanSync(ctx.local23.snapshot('A'));
 vm.createContext(ctx);
 return{ctx,calls,timers,nodes,events,install:()=>vm.runInContext(client,ctx),auto:code=>vm.runInContext(code,ctx),flush:()=>{while(timers.length)timers.shift()();},url:()=>current.href};
}
function assertTrial(p,hero){assert.equal(p.calls.ordinary,0);const m=p.ctx.local23;assert(m.c.theresisTrial?.enabled);assert.equal(m.map.id,'prts-duel149h');assert.equal(m.players.length,2);assert.equal(m.players[0].hero,hero);assert.equal(m.players[1].hero,'theresis');assert.equal(m.players[1].bot,true);assert.equal(p.ctx.__THERESIS_TRIAL.state().active,true);}
check('Pure patch parses, is byte-idempotent, preserves Wang/Jian and runs UI after DEV101',()=>{
 assert.equal(patch.buildRuntime(after),after);new vm.Script(after);
 assert(after.indexOf('/* THERESIS_TRIAL_CLIENT_BEGIN */')>after.lastIndexOf('const DEV101=(function(){'));
 assert(after.includes('/* JIAN_DISABLED189 */'));for(const name of ['native','board'])assert(after.includes(fs.readFileSync(path.join(root,'art-source/wang189/'+name+'.js'),'utf8').trim()));
});
check('Unfixed cross-map URL reproduced a real ordinary random-opponent Match before trial start',()=>{
 const p=page('http://localhost/game/moba_single.html?map=prts-duel149h&hero=surtr&theresisTrial=1&draft149s=skip');
 p.auto(auto(before).replace(patch.NEXT,patch.OLD));p.install();p.flush();
 assert.equal(p.calls.ordinary,1);assert(!p.ctx.local23.c.theresisTrial);assert.notEqual(p.ctx.local23.players[1].hero,'theresis');assert.equal(p.ctx.__THERESIS_TRIAL.state().active,false);
});
check('Desktop default 5v5 menu button navigates then starts the exact trial and selected friendly hero',()=>{
 const p=page('http://localhost/game/moba_single.html',{hero:'chen'});p.install();assert.equal(p.ctx.MAP.id,config.map.id);assert.equal(p.nodes.get('theresisTrialEntry').onclick(),true);
 const url=new URL(p.calls.navigation);assert.equal(url.searchParams.get('theresisTrial'),'1');assert.equal(url.searchParams.get('hero'),'chen');
 const next=page(url.href,{hero:'ulpian'});next.auto(auto(after));next.install();next.flush();assertTrial(next,'chen');
});
check('Same-map duel menu button creates a real trial without navigation or generic start',()=>{
 const p=page('http://localhost/game/moba_single.html?map=prts-duel149h',{hero:'surtr'});p.auto(auto(after));p.install();p.nodes.get('theresisTrialEntry').onclick();assertTrial(p,'surtr');assert(!p.calls.navigation);
});
for(const mobile of [false,true])check((mobile?'Mobile':'Desktop')+' direct trial URL bypasses ordinary autostart',()=>{
 const p=page('http://localhost/game/moba_single.html?map=prts-duel149h&hero=chen&theresisTrial=1&draft149s=skip',{mobile,hero:'ulpian'});p.auto(auto(after));assert.equal(p.calls.ordinary,0);p.install();p.flush();assertTrial(p,'chen');
});
check('Refresh retains the trial URL marker and creates another true Theresis trial',()=>{
 const p=page('http://localhost/game/moba_single.html?map=prts-duel149h&hero=surtr&theresisTrial=1');p.auto(auto(after));p.install();p.flush();assertTrial(p,'surtr');assert.equal(new URL(p.url()).searchParams.get('theresisTrial'),'1');
 const reload=page(p.url(),{hero:'ulpian'});reload.auto(auto(after));reload.install();reload.flush();assertTrial(reload,'surtr');
});
check('Ordinary hero URLs, including draft flag, retain the legacy generic startup behavior',()=>{
 for(const suffix of ['','&draft149s=skip','&draft149s=1','&theresisTrial=0']){const p=page('http://localhost/game/moba_single.html?map=prts-duel149h&hero=surtr'+suffix);p.auto(auto(after));p.install();p.flush();assert.equal(p.calls.ordinary,1);assert(!p.ctx.local23.c.theresisTrial);assert.equal(p.calls.options.draft149s,suffix==='&draft149s=1');}
});
check('Existing ordinary or network session is never destroyed to force a trial',()=>{
 const existing={id:'existing',c:{}};const p=page('http://localhost/game/moba_single.html?map=prts-duel149h&hero=surtr&theresisTrial=1',{existing});p.auto(auto(after));p.install();p.flush();assert.equal(p.ctx.local23,existing);assert.equal(p.calls.trial,0);
 const network=page('http://localhost/game/moba_single.html?map=prts-duel149h&hero=surtr&theresisTrial=1');network.ctx.LAN.active=true;network.auto(auto(after));network.install();network.flush();assert.equal(network.calls.ordinary,0);assert.equal(network.calls.trial,0);
});
check('Repeated mobile selection-panel remounts never duplicate the trial entry or its scoped style',()=>{
 const p=page('http://localhost/game/moba_single.html?mobile=1',{mobile:true});p.install();
 const entry=p.nodes.get('theresisTrialEntry');for(let i=0;i<5;i++)p.ctx.buildSelectPanel();assert.equal(p.nodes.get('theresisTrialEntry'),entry);assert.equal(p.calls.entryMounts,1);assert.equal(p.calls.styleMounts,1);assert.equal(typeof entry.onclick,'function');
});
const report={passed:true,tests:checks.length,checks,productionUnchanged:U.sha256(fs.readFileSync(path.join(root,'game/assets',runtime)))===U.sha256(before),sourceRuntime:runtime,sourceRuntimeSHA256:U.sha256(before),candidateRuntimeSHA256:U.sha256(after),scope:'Real authoritative Match plus real trial-client VM and production URL-start branch. Browser navigation is verified separately.'};
const dest=path.join(root,'reports/theresis-trial-entry189-cpu.json');fs.writeFileSync(dest,JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report));
