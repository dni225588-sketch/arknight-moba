'use strict';
// BOSS-234-01. Both engines receive the same trial layer, independently of
// whether the client is still carrying its unmodified embedded engine.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const art=require('../art-source/map231/patch.cjs');
const chests=require('./duke234-chests.cjs'),pool=require('./duke234-pool.cjs');
const block=name=>fs.readFileSync(path.join(__dirname,'..','art-source','duke234','trial-'+name+'.js'),'utf8').trim();
function applyEdits(text,edits,reverse=false){
  for(const [old,replacement] of reverse?[...edits].reverse():edits){
    const [from,to]=reverse?[replacement,old]:[old,replacement];
    const idx=text.indexOf(from);
    assert(idx>=0 && idx===text.lastIndexOf(from),'BOSS-234-01 ambiguous or missing anchor: '+from.slice(0,90));
    text=text.slice(0,idx)+to+text.slice(idx+from.length);
  }
  return text;
}
function coreEdits(){
  const anchor='/* THERESIS_TRIAL_RULES_END */';
  return [
    [anchor,anchor+'\n'+block('core')],
    ['/* THERESIS_TRIAL_ROSTER */', 'if(config.dukeTrial234?.enabled===true)DukeTrial234.validate(config,seats);\n /* THERESIS_TRIAL_ROSTER */'],
    ["this.add({id:'m'+ ++this.seq,kind:'minion',role,team,", "this.add(DukeTrial234.lane(this.c,{id:'m'+ ++this.seq,kind:'minion',role,team,"],
    ['firstWave93:fwv93});','firstWave93:fwv93}));'],
    ["'role','camp','aiState'", "'role','dukeWave234','camp','aiState'"],
    // Share the stalled-waypoint recovery for this duel without setting the
    // old trial flag. Each trial has separate chest rewards and unlocks.
    ["function actor(m,p){return trial(m)&&p?.bot===true&&p.hero==='theresis';}",
     "function actor(m,p){return p?.bot===true&&((trial(m)&&p.hero==='theresis')||(DukeTrial234.active(m.c)&&p.hero==='duke234'&&p.team==='E'));}"],
    ["return trial(this)?false:O.devAllowed101.apply(this,args);",
     "return trial(this)||this.c?.dukeTrial234?.enabled?false:O.devAllowed101.apply(this,args);"],
    ["if(trial(this))throw Error('试炼中禁用数值调试')",
     "if(trial(this)||this.c?.dukeTrial234?.enabled)throw Error('试炼中禁用数值调试')"],
    ["if(trial(this)&&['surrender','disconnect','leave','dev'",
     "if(this.c?.dukeTrial234?.enabled&&['dev','training176','dev101','balance149k','level','gold','cooldown'].includes(c?.type))return false;if(trial(this)&&['surrender','disconnect','leave','dev'"]
  ];
}
function clientEdits(){
  const mount="  for(const card of document.querySelectorAll('#select .heroCard')){const k=card.dataset.theresisKey";
  const start=" mount();if(new URLSearchParams(location.search).get('theresisTrial')==='1'){";
  const mapDefault="const active = override || savedAtBoot || (isDuel?'sanguine231':valid('laterano216')?'laterano216':'verdant184');";
  return [
    // The original MAP-231 preview defaulted every duel to the new design.
    // Here the trial passes an explicit URL override. Ordinary duels keep
    // their old visual default and the player's previously saved preference.
    [mapDefault,"const active = override || savedAtBoot || (valid('laterano216')?'laterano216':'verdant184');"],
    ["return !a||a==='sanguine231';\n  }catch(_){return true}","return a==='sanguine231';\n  }catch(_){return false}"],
    ['qq.get("theresisTrial")!=="1"', 'qq.get("theresisTrial")!=="1"&&qq.get("dukeTrial234")!=="1"'],
    ["function trialActive(){return local23?.c?.theresisTrial?.enabled===true;}",
     "function trialActive(){return local23?.c?.theresisTrial?.enabled===true||local23?.c?.dukeTrial234?.enabled===true;}"],
    ['spawnMinion(u.team===me.team?"A":"E",u.x,u.z,u.role)', 'spawnMinion(u.team===me.team?"A":"E",u.x,u.z,u.role,u.dukeWave234)'],
    ['if(!v)continue;v.net=u;v.hp=u.hp;','if(!v)continue;v.net=u;if(u.dukeWave234){v.dukeWave234=u.dukeWave234;v.type.name=u.name;}v.hp=u.hp;'],
    [mount,'  dukeEntry234();\n'+mount],
    [start,block('client')+'\n'+start]
  ];
}
const patchTrialCore=core=>pool.patchPoolCore(chests.patchChestCore(applyEdits(core,coreEdits())));
const stripTrialCore=core=>applyEdits(chests.stripChestCore(pool.stripPoolCore(core)),coreEdits(),true);
const patchTrialClient=runtime=>chests.patchChestClient(applyEdits(art.apply(runtime),clientEdits()));
const stripTrialClient=runtime=>art.strip(applyEdits(chests.stripChestClient(runtime),clientEdits(),true));
function patchTrial({core,runtime,config}){
  return {core:patchTrialCore(core),runtime:patchTrialClient(runtime),config};
}
module.exports={patchTrial,patchTrialCore,stripTrialCore,patchTrialClient,stripTrialClient};
