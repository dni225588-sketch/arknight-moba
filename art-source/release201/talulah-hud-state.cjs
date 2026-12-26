'use strict';
function talulahHudState201(player,action,learnable=false,pending=null){
 const p=player||{},t=p.talulah202||{},slot=action==='q'?0:action==='w'?1:2,max=action==='r'?3:5;
 const rank=action==='extra'?Math.max(1,Math.min(5,Math.trunc(t.extraRank||1+Math.floor((Math.max(1,p.level||1)-1)/4)))):Math.max(0,Math.min(max,Math.trunc(p.skillLv?.[slot]||0)));
 const remain=Math.max(0,Number(action==='extra'?t.extraCooldown:p.skillCd?.[slot])||0),second=action==='w'&&t.wRemaining>0;
 const active=action==='q'?(t.qCharges||0)>0:action==='w'?second:action==='r'?(t.channelRemaining||0)>0||!!t.rainActive:!!t.dash;
 const unlearned=rank===0,blocked=!p.alive||p.stun>0||p.silence23>0||p.suppress23>0,busy=(t.channelRemaining||0)>0||!!t.dash;
 const cooldown=remain>.05&&!second,cost={q:35,w:60,extra:50,r:100}[action],mana=Number(p.mp??p.maxMp??0)>=cost;
 const disabled=unlearned||blocked||busy||cooldown||!mana,state=unlearned?'unlearned':blocked?'disabled':second?'active':cooldown?'cooldown':busy?'active':!mana?'mana':active?'active':pending===action?'aiming':'ready';
 const label={q:'双斩',w:'蓄焰',extra:'守护',r:'火雨'}[action],reason=unlearned?'未学习':blocked?'无法施放':busy?(t.channelRemaining>0?'引导中':'冲锋中'):second?'二段可施放':cooldown?'冷却 '+Math.ceil(remain)+' 秒':!mana?'法力不足':active?'生效中':pending===action?'选择目标':'就绪';
 return{action,slot,rank,max,label,rankText:rank+'/'+max,remain,second,active,unlearned,blocked,busy,cooldown,mana,disabled,state,upgradable:action!=='extra'&&!!learnable,reason,automatic:action==='extra'};
}
module.exports={talulahHudState201};
