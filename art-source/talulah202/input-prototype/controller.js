(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.TalulahInput202=api;})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';
const DEFAULTS={prts:{q:'KeyQ',w:'Space',extra:'KeyV',r:'KeyR'},lol:{q:'KeyQ',w:'KeyW',extra:'KeyE',r:'KeyR'}};
const LABELS={q:'烈焰双斩',w:'蓄焰反击',extra:'守护冲锋',r:'火雨'};
function make(opts){
 if(!opts||typeof opts.send!=='function'||typeof opts.world!=='function')throw Error('send and world adapters required');
 let scheme='prts',binding={...DEFAULTS.prts},pending=null,cursor=null;
 const status=message=>opts.status?.(message,pending),world=()=>opts.world(),setPending=(v,msg)=>{pending=v;status(msg||'')};
 function configure(next,custom){if(!DEFAULTS[next])throw Error('unknown scheme');const b={...DEFAULTS[next],...(custom||{})};if(new Set(Object.values(b)).size!==4||Object.values(b).some(x=>x!=='Space'&&!/^Key[A-Z]$/.test(x)))throw Error('duplicate or unsupported skill binding');if(next==='prts'&&Object.values(b).some(x=>['KeyW','KeyA','KeyS','KeyD'].includes(x)))throw Error('binding conflicts with movement');scheme=next;binding=b;setPending(null,'');opts.onBindings?.({...binding});}
 function actor(){return world().actor}function validPoint(p){return p&&Number.isFinite(p.x)&&Number.isFinite(p.z)}
 function activate(action){const a=actor(),w=world();if(!a?.alive){status('无法施放');return false;}if(action==='q'){opts.send({type:'skill',i:0,p:{x:a.x,z:a.z}});setPending(null,'');return true;}
 if(action==='w'&&!(w.wRemaining>0)){opts.send({type:'skill',i:1,p:{x:a.x,z:a.z}});setPending(null,'');return true;}
 if(!['w','extra','r'].includes(action))return false;setPending(action,action==='extra'?'选择射程内友军或可见敌人':action==='w'?'选择扇斩方向':'选择火雨方向');return true;}
 function confirm(p){if(!pending||!validPoint(p))return false;const w=world(),a=w.actor,action=pending;if(!a?.alive){setPending(null,'无法施放');return false;}
 if(action==='extra'){const eligible=(w.units||[]).filter(u=>u.alive&&u.id!==a.id&&(u.team===a.team?u.kind==='hero':u.visible!==false&&!['tower','base','building','construct'].includes(u.kind)&&!u.chess23)&&Math.hypot(u.x-a.x,u.z-a.z)<=w.extraRange);const hit=eligible.filter(u=>Math.hypot(u.x-p.x,u.z-p.z)<=w.pickRadius).sort((x,y)=>Math.hypot(x.x-p.x,x.z-p.z)-Math.hypot(y.x-p.x,y.z-p.z))[0];if(!hit){status('请选择范围内的友军或可见敌人');return false;}opts.send({type:'talulahExtra',target:hit.id});setPending(null,'');return true;}
 const dx=p.x-a.x,dz=p.z-a.z;if(Math.hypot(dx,dz)<1e-6){status('请选择有效方向');return false;}if(action==='r'){const h=w.bounds;if(!h||!Number.isFinite(h.x)||!Number.isFinite(h.z)||h.x<=0||h.z<=0)throw Error('invalid world bounds');p={x:Math.max(-h.x,Math.min(h.x,p.x)),z:Math.max(-h.z,Math.min(h.z,p.z))};if(Math.hypot(p.x-a.x,p.z-a.z)<1e-6)return false;}
 opts.send({type:'skill',i:action==='w'?1:2,p:{x:p.x,z:p.z}});setPending(null,'');return true;}
 function key(code,repeat=false){if(repeat)return Object.values(binding).includes(code);if(code==='Escape'&&pending){setPending(null,'已取消');return true;}const action=Object.keys(binding).find(k=>binding[k]===code);return action?activate(action):false;}
 function point(p){cursor=p;if(pending)opts.aim?.(pending,p,world());}
 return {configure,activate,confirm,key,point,cancel(){setPending(null,'已取消')},get pending(){return pending},get scheme(){return scheme},get bindings(){return {...binding}},labels:LABELS};
}
return {make,DEFAULTS,LABELS};
});
