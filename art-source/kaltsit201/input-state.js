'use strict';
// Gesture state only: never predicts healing, pet position, skill cooldown or damage.
function createKaltsitInput201(io){
 const now=io.now||(()=>performance.now()),later=io.later||((fn,ms)=>setTimeout(fn,ms)),cancel=io.cancelTimer||(id=>clearTimeout(id));
 const dragPx=9,holdMs=380,doubleMs=280;let skill=null,attack=null,pendingTap=null,lastSelf=null,lastStick=null,epoch=0;
 const point=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.z)?{x:p.x,z:p.z}:null;
 function send(c){if(!io.ready())return false;io.send(c);return true;}
 function clearTap(){if(pendingTap){cancel(pendingTap.timer);pendingTap=null;}}
 function recall(){clearTap();return send({type:'kaltsitCommand201',action:'recall'});}
 function skillOrder(i,mode,p){if(mode!=='tap')clearTap();const q=point(p)||point(io.actor());if(!q||!io.skillReady(i))return false;return send({type:'skill',i,p:mode==='tap'?{kaltsitMode:'tap'}:{...q,kaltsitMode:mode}});}
 function tap(i,p){
  if(!io.ready()||!io.skillReady(i))return false;
  if(io.deployed()){
   if(pendingTap&&pendingTap.i===i&&now()-pendingTap.at<=doubleMs){clearTap();return skillOrder(i,'recall',io.actor());}
   clearTap();const token={i,p:point(p),at:now(),epoch};pendingTap=token;token.timer=later(()=>{if(pendingTap!==token)return;pendingTap=null;if(token.epoch===epoch)skillOrder(i,'tap',token.p);},doubleMs);return true;
  }
  clearTap();return skillOrder(i,'tap',p);
 }
 function beginSkill(i,id,x,y,p){if(skill||!io.ready()||!io.skillReady(i)||i<0||i>1)return false;skill={i,id,x,y,p:point(p),moved:false};return true;}
 function moveSkill(id,x,y,p){if(!skill||skill.id!==id)return false;if(Math.hypot(x-skill.x,y-skill.y)>dragPx)skill.moved=true;const q=point(p);if(q)skill.p=q;return true;}
 function endSkill(id,aborted=false){if(!skill||skill.id!==id)return false;const s=skill;skill=null;if(aborted||!io.ready())return true;if(s.moved){clearTap();skillOrder(s.i,'deploy',s.p);}else tap(s.i,s.p);return true;}
 function beginAttack(id,x,y,p){if(attack||!io.ready())return false;attack={id,x,y,p:point(p),at:now(),moved:false};return true;}
 function moveAttack(id,x,y,p){if(!attack||attack.id!==id)return false;if(Math.hypot(x-attack.x,y-attack.y)>dragPx)attack.moved=true;const q=point(p);if(q)attack.p=q;return true;}
 function endAttack(id,aborted=false){if(!attack||attack.id!==id)return false;const a=attack;attack=null;if(aborted||!io.ready())return true;if(now()-a.at>=holdMs){const p=point(a.p);if(p)send({type:'kaltsitCommand201',action:'deploy',p});}else if(!a.moved)io.attack();return true;}
 function selfRight(x,y){const at=now();if(lastSelf&&at-lastSelf.at<=doubleMs&&Math.hypot(x-lastSelf.x,y-lastSelf.y)<18){lastSelf=null;return recall();}lastSelf={x,y,at};return false;}
 function stickTap(x,y,duration,travel){if(duration>220||travel>10){lastStick=null;return false;}const at=now();if(lastStick&&at-lastStick.at<=doubleMs&&Math.hypot(x-lastStick.x,y-lastStick.y)<22){lastStick=null;return recall();}lastStick={x,y,at};return false;}
 function reset(){epoch++;skill=attack=lastSelf=lastStick=null;clearTap();}
 return Object.freeze({tap,skillOrder,beginSkill,moveSkill,endSkill,beginAttack,moveAttack,endAttack,selfRight,stickTap,recall,reset,state:()=>({skill:skill&&{...skill},attack:attack&&{...attack,held:now()-attack.at>=holdMs},tapPending:!!pendingTap}),constants:{dragPx,holdMs,doubleMs}});
}
if(typeof module!=='undefined'&&module.exports)module.exports={createKaltsitInput201};
