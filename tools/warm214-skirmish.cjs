'use strict';

// Playwright-only supplemental observation after the original opening and walk measurements.
function setupSkirmish(){
  const m=window.__V23.test.match(), slots={A:0,E:0};
  const heroes=new Map(m.players.map(p=>[p.id,p]));
  if(heroes.size!==10)throw new Error('Requires 5v5');
  for(const p of heroes.values()){
    const team=p.team,k=slots[team]++,side=team==='A'?-1:1;
    const at=m.nav.resolve(side*(3+Math.floor(k/3)*2),(k%3-1)*2);
    if(!m.nav.walkClear24(at.x,at.z))throw new Error('Invalid fixture point');
    Object.assign(p,at,{level:12,path:null,dest:null,goal:null,target:null});
    for(let i=0;i<p.skillLv.length;i++)p.skillLv[i]=Math.min(i===p.skillLv.length-1?2:3,5);
    m.stats(p);p.hp=p.maxHp;p.mp=p.maxMp;
  }
  const emit=m.emit,attackers=new Set(),teams=new Set(),skills=new Set();
  let hits=0;
  m.emit=function(e){
    if(e.type==='hit' && heroes.has(e.from) && heroes.has(e.to) && heroes.get(e.to).team!==heroes.get(e.from).team){
      hits++;attackers.add(e.from);teams.add(heroes.get(e.from).team);
    }
    if(e.type==='skill' && heroes.has(e.from))skills.add(e.from);
    return emit.apply(this,arguments);
  };
  const p=m.players.find(u=>!u.bot),target=m.players.find(u=>u.team!==p.team);
  window.__V23.test.sync();
  m.intent(p.id,{type:'attack',target:target.id,p:{x:target.x,z:target.z}});
  m.intent(p.id,{type:'skill',i:0,p:{x:target.x,z:target.z}});
  window.__warm214FinishFight=()=>{
    m.emit=emit;
    return {hits,attackers:attackers.size,teams:teams.size,skillUsers:[...skills],
      fixture:'十名干员在中线附近固定起始位置与等级，保留 AI、兵线、伤害、视野与技能原实现。记录八秒交战，包含镜头切入及首次特效。'};
  };
}
function finishSkirmish(){
  const result=window.__warm214FinishFight();delete window.__warm214FinishFight;return result;
}
module.exports={setupSkirmish,finishSkirmish};
