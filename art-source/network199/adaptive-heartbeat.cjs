'use strict';
const assert=require('node:assert/strict'),vm=require('node:vm');
const OLD='setInterval(()=>{if(LAN.token)lanApi("heartbeat").catch(e=>lanNotice(e.message))},4e3);';
const MARK='/* ADAPTIVE_HEARTBEAT199_BEGIN */';
function installAdaptiveHeartbeat199(){
 let activeToken='',lastSent=-Infinity,failures=0,retryAt=0;
 const inflight=new Map();
 function step(){
  const token=LAN.token||'',now=performance.now();
  if(token!==activeToken){activeToken=token;lastSent=-Infinity;failures=0;retryAt=0;}
  if(!token||inflight.has(token)||inflight.size>=2||now<retryAt)return;
  const stale=!document.hidden&&LAN.active===true&&LAN.room?.phase==='playing'&&Number.isFinite(LAN.lastRx)&&LAN.lastRx>0&&now-LAN.lastRx>2000;
  if(now-lastSent<(stale?1000:4000))return;
  lastSent=now;
  let task;try{task=Promise.resolve(lanApi('heartbeat'));}catch(error){task=Promise.reject(error);}
  inflight.set(token,task);
  task.then(()=>{if(token===activeToken){failures=0;retryAt=0;}},error=>{if(token===activeToken){failures++;retryAt=performance.now()+Math.min(30000,1000*Math.pow(2,Math.min(failures,5)));try{lanNotice(error?.message||'连接失败');}catch{}}}).finally(()=>{if(inflight.get(token)===task)inflight.delete(token);});
 }
 const timer=setInterval(step,1000);
 return {step,stop(){clearInterval(timer)},status(){return{pending:inflight.size,failures,retryAt,lastSent}}};
}
const BLOCK=()=>MARK+'\n('+installAdaptiveHeartbeat199.toString()+')();\n/* ADAPTIVE_HEARTBEAT199_END */';
function once(s,a,b){assert.equal(s.split(a).length,2,'Unique heartbeat boundary');return s.replace(a,b);}
function stripRuntime(s){return s.includes(MARK)?once(s,BLOCK(),OLD):s;}
function patchRuntime(s){if(s.includes(MARK)){assert.equal(patchRuntime(stripRuntime(s)),s);return s;}const out=once(s,OLD,BLOCK());new vm.Script(out);assert.equal(stripRuntime(out),s);return out;}
module.exports={OLD,MARK,installAdaptiveHeartbeat199,patchRuntime,stripRuntime,BLOCK};
