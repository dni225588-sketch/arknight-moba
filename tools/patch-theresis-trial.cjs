'use strict';
// Pure source transforms. The root task applies these in sequence after combat/client.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const ROOT=path.resolve(__dirname,'..'),BEGIN='/* THERESIS_TRIAL_RULES_BEGIN */',END='/* THERESIS_TRIAL_RULES_END */';
function once(s,a,b){const i=s.indexOf(a);if(i<0||s.indexOf(a,i+a.length)>=0)throw Error('Missing/ambiguous trial anchor: '+a.slice(0,90));return s.slice(0,i)+b+s.slice(i+a.length);}
function replaceBlock(s,begin,end,block,anchor){const i=s.indexOf(begin);if(i>=0){const j=s.indexOf(end,i);if(j<0||s.indexOf(begin,i+begin.length)>=0)throw Error('Ambiguous trial block');return s.slice(0,i)+block+s.slice(j+end.length);}return once(s,anchor,block+'\n'+anchor);}
function rulesBlock(){return BEGIN+'\n{const trialModule={exports:{}};(function(module){\n'+fs.readFileSync(path.join(ROOT,'heroes/theresis-trial.cjs'),'utf8')+'\n})(trialModule);trialModule.exports.installTheresisTrial(Match,SYSTEMS);module.exports.TheresisTrial=trialModule.exports;}\n'+END;}
function rosterHook(s){const a='function validateRoster(config,seats){',b=a+'\n /* THERESIS_TRIAL_ROSTER */Match.theresisTrialRules?.assertTheresisAccess(config,seats);';if(s.includes('/* THERESIS_TRIAL_ROSTER */'))return s;return once(s,a,b);}
function buildCore(source){let s=rosterHook(poolHook(source)),i=s.indexOf(BEGIN);if(i>=0)s=replaceBlock(s,BEGIN,END,rulesBlock(),'');else s+='\n'+rulesBlock()+'\n';new vm.Script(s);return s;}
function poolHook(s){const a='heroes[h].implemented!==false&&heroes[h].disabled!==true';s=s.replace(/heroes\[h\]\.implemented!==false&&heroes\[h\]\.disabled!==true(?!&&heroes\[h\]\.excludeFromAIPool!==true)/g,a+'&&heroes[h].excludeFromAIPool!==true');const p='filter(h=>!disabled.includes(h)&&(';return s.replaceAll(p,"filter(h=>!disabled.includes(h)&&h!=='theresis'&&(");}
function draftHook(s,access){
 const a='const pool=AI_POOL167.eligible(options.heroes).filter(h=>!previewOnly149x.includes(h));';
 if(s.includes(a))s=s.replace(a,'const pool='+access+'.humanPool(options.heroes,options.seats).filter(h=>!previewOnly149x.includes(h));');
 const pref='preferredHero:pool.includes(raw?.hero)?raw.hero:null,';
 if(s.includes(pref)&&!s.includes(pref+'theresisTrialUnlocked:'))s=s.replace(pref,pref+'theresisTrialUnlocked:raw?.theresisTrialUnlocked===true||options.heroes?.theresis?.trialUnlocked===true,');
 const finish='function finishTurn(hero,automatic,reason,now){';
 if(s.includes(finish)&&!s.includes('/* THERESIS_TRIAL_DRAFT_ACCESS */'))s=s.replace(finish,finish+"\n /* THERESIS_TRIAL_DRAFT_ACCESS */const trialSeat=seats.find(s=>s.id===current()?.seatId);if(current()?.kind==='pick'&&hero==='theresis'&&(trialSeat?.bot||!trialSeat?.theresisTrialUnlocked))throw Error('请先完成特雷西斯的试炼');");
 const roster='connected:!s.bot,lane163:';if(s.includes(roster)&&!s.includes('connected:!s.bot,theresisTrialUnlocked:'))s=s.replace(roster,'connected:!s.bot,theresisTrialUnlocked:s.theresisTrialUnlocked===true,lane163:');
 return s;
}
function buildRuntime(source){
 let s=source,coreAt=s.indexOf('const CORE23='),ret=s.indexOf('return module.exports;})();',coreAt);if(coreAt<0||ret<0)throw Error('CORE23 trial installation point missing');
 let core=s.slice(coreAt,ret);core=rosterHook(core);if(core.includes(BEGIN))core=replaceBlock(core,BEGIN,END,rulesBlock(),'');else core+='\n'+rulesBlock()+'\n';s=s.slice(0,coreAt)+core+s.slice(ret);
 const client=fs.readFileSync(path.join(ROOT,'heroes/theresis-trial-client.js'),'utf8'),cb='/* THERESIS_TRIAL_CLIENT_BEGIN */',ce='/* THERESIS_TRIAL_CLIENT_END */';
 const boot=fs.readFileSync(path.join(ROOT,'heroes/theresis-trial-boot.js'),'utf8');s=replaceBlock(s,'/* THERESIS_TRIAL_BOOT_BEGIN */','/* THERESIS_TRIAL_BOOT_END */',boot.trim(),'window.__EXPANSION.ready=true;');
 s=replaceBlock(s,cb,ce,client.trim(), 'try{window.DEV101=DEV101;}catch(e){}');s=poolHook(s);s=draftHook(s,'CORE23.TheresisTrial');new vm.Script(s);return s;
}
function buildServer(source){
 let s=poolHook(source);s=draftHook(s,"require('./lan-core.cjs').TheresisTrial");
 const a='function makePlayer(r,b){requirePlayable149x(b.hero);';
 if(!s.includes('/* THERESIS_TRIAL_JOIN_ACCESS */'))s=once(s,a,a+"/* THERESIS_TRIAL_JOIN_ACCESS */Match.theresisTrialRules.assertTheresisAccess(config,[{hero:b.hero,bot:false,theresisTrialUnlocked:b.theresisTrialUnlocked===true}]);");
 const p='const p={d41:b.d41===true,id,token,';if(s.includes(p))s=s.replace(p,'const p={d41:b.d41===true,theresisTrialUnlocked:b.theresisTrialUnlocked===true,id,token,');
 const provisional='validateLobby149s(r,[...r.players,{hero,team}]);';if(s.includes(provisional))s=s.replace(provisional,'validateLobby149s(r,[...r.players,{hero,team,theresisTrialUnlocked:b.theresisTrialUnlocked===true}]);');
 const ready="if(action==='ready'){",readyNew=ready+"/* THERESIS_TRIAL_READY_ACCESS */if(typeof b.theresisTrialUnlocked==='boolean')p.theresisTrialUnlocked=b.theresisTrialUnlocked;";
 if(!s.includes('/* THERESIS_TRIAL_READY_ACCESS */'))s=once(s,ready,readyNew);
 const lobby='for(const q of seats)requirePlayable149x(q.hero);';if(!s.includes('/* THERESIS_TRIAL_LOBBY_ACCESS */'))s=once(s,lobby,lobby+'/* THERESIS_TRIAL_LOBBY_ACCESS */Match.theresisTrialRules.assertTheresisAccess(roomConfig149h(r,mapId),seats);');
 const seat='name:p.name,hero:p.hero,summons:p.summons';if(s.includes(seat))s=s.replaceAll(seat,'name:p.name,hero:p.hero,theresisTrialUnlocked:p.theresisTrialUnlocked===true,summons:p.summons');
 new vm.Script(s);return s;
}
function runtimePath(){const html=fs.readFileSync(path.join(ROOT,'game/moba_single.html'),'utf8'),m=html.match(/src\s*=\s*["'](assets\/runtime-05-[^"']+\.js)["']/);if(!m)throw Error('Current runtime-05 script missing from HTML');return path.join(ROOT,'game',m[1]);}
if(require.main===module){const dest=path.join(ROOT,'reports/theresis-trial/patch-preview');fs.mkdirSync(dest,{recursive:true});const core=fs.readFileSync(path.join(ROOT,'game/lan-core.cjs'),'utf8'),server=fs.readFileSync(path.join(ROOT,'game/lan-server.cjs'),'utf8'),runtime=fs.readFileSync(runtimePath(),'utf8');for(const [name,out]of [['lan-core.cjs',buildCore(core)],['lan-server.cjs',buildServer(server)],['runtime-05.js',buildRuntime(runtime)]])fs.writeFileSync(path.join(dest,name),out);console.log('Trial previews only:',dest);}
module.exports={buildCore,buildRuntime,buildServer,rulesBlock,runtimePath};
