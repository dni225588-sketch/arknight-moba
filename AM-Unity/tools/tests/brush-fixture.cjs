'use strict';
const { game: ctx } = require('./windows-match-fixture.cjs');
const vm = require('node:vm');
const {BRUSH9}=ctx.module.exports;
const map='ash-tide-11';
function create(hero='ulpian',mapName=map) {
  const heroes=[hero,...['saria','typhon','skadi','bagpipe','haruka'].filter(k=>k!==hero).slice(0,4),'eyja','surtr','chen','exusiai','logos'];
  const seats=heroes.map((hero,i)=>({hero,id:['local','A1','A2','A3','A4','U','V','W','X','Y'][i],team:i<5?'A':'E',theresisTrialUnlocked:true,dukeTrialUnlocked:true}));
  const grand=mapName==='sanctuary-forest-185';
  ctx.ashBegin({map:mapName,team:'A',training:true,seats,grandSanctuary:grand});
  const m=vm.runInContext('battle',ctx);
  m.t=60;m.wave=9999;m.ai=()=>{};
  const byId=Object.fromEntries(m.players.map(h=>[h.id,h]));
  const {local:p,U:u,V:v,A1:a}=byId;
  for(const h of m.players){
    h.level=18;h.skillLv=[5,5,3,3];h.skillCd=[0,0,0,0];
    m.stats(h);h.hp=h.maxHp;h.mp=h.maxMp;
  }
  m.events.length=0;
  return {m,p,u,v,a,byId};
}
const skill=(i,q)=>ctx.ashOrder({type:'skill',i,slot:i,x:q.x,z:q.z,p:q});
const step=n=>JSON.parse(ctx.ashStep(n));
module.exports={ctx,create,step,skill,map,BRUSH9};
