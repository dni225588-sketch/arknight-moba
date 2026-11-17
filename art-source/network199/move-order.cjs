'use strict';
// Candidate: server-negotiated epoch and latest-intent fence. Never drops
// non-movement commands. Does not claim globally ordered action execution.
const assert=require('node:assert/strict'),vm=require('node:vm');
const SERVER_MARK='/* MOVE_ORDER_SERVER199_BEGIN */',CLIENT_MARK='/* MOVE_ORDER_CLIENT199_BEGIN */';
const serverLogic=String.raw`/* MOVE_ORDER_SERVER199_BEGIN */
function moveOrderBegin199(player){
 const epoch=crypto.randomBytes(16).toString('hex');
 player.moveOrder199={epoch,last:0};return{moveOrderVersion:1,epoch};
}
function moveOrderCheck199(player,body){
 const move=body.type==='move'||body.type==='moveTo',order=body.moveOrder199,state=player.moveOrder199;
 if(!state)return {allowed:true};
 if(!order||typeof order!=='object'||order.epoch!==state.epoch||!Number.isSafeInteger(order.seq)||order.seq<1){
  return move?{allowed:false,reason:'移动会话已更新'}:{allowed:true};
 }
 if(move&&order.seq<=state.last)return {allowed:false,reason:'已忽略过期移动'};
 state.last=Math.max(state.last,order.seq);
 return {allowed:true};
}
/* MOVE_ORDER_SERVER199_END */
`;
function clientInstaller(){
 const previous=lanApi,state={token:null,generation:0,epoch:null,seq:0,promise:null,legacy:false,lastLocal:0};
 function reset(token){state.token=token;state.generation++;state.epoch=null;state.seq=0;state.promise=null;state.legacy=false;state.lastLocal=0;}
 function checkToken(){const t=LAN.token||'';if(t!==state.token)reset(t);return t;}
 function prepare(){
  const token=checkToken();if(!token||state.epoch||state.legacy)return Promise.resolve();
  if(state.promise)return state.promise;
  const gen=state.generation;
  state.promise=Promise.resolve().then(()=>previous('move-session',{})).then(result=>{
   if(gen!==state.generation||token!==(LAN.token||''))return;
   if(result?.moveOrderVersion===1&&typeof result.epoch==='string'&&/^[a-f0-9]{32}$/.test(result.epoch))state.epoch=result.epoch;
   else state.legacy=true;
  },error=>{
   // Only explicit "unknown action" proves an old server. A network failure
   // may have happened after the new server created an epoch; retry instead of
   // silently sending unsequenced moves into that epoch.
   if(gen===state.generation&&token===(LAN.token||'')&&String(error?.message||'').includes('未知操作'))state.legacy=true;
  }).finally(()=>{if(gen===state.generation)state.promise=null;});
  return state.promise;
 }
 lanApi=function(action,data={}){
  const token=checkToken();
  if(action!=='command'){
   const p=previous.apply(this,arguments);
   if(token&&action!=='move-session'&&!state.epoch&&!state.legacy)void prepare();
   return p;
  }
  const gen=state.generation,seq=++state.seq,move=data?.type==='move'||data?.type==='moveTo';
  state.lastLocal=seq;
  if(!move){
   const body=state.epoch?{...data,moveOrder199:{epoch:state.epoch,seq}}:data;
   if(token&&!state.epoch&&!state.legacy)void prepare();
   return previous.call(this,action,body);
  }
  const dispatch=()=>{
   if(gen!==state.generation||token!==(LAN.token||'')||seq!==state.lastLocal)return{accepted:false,reason:'已忽略过期移动'};
   if(!state.epoch&&!state.legacy)return{accepted:false,reason:'移动连接正在恢复'};
   const body=state.epoch?{...data,moveOrder199:{epoch:state.epoch,seq}}:data;
   return previous.call(this,action,body);
  };
  return state.epoch||state.legacy?dispatch():prepare().then(dispatch);
 };
}
const clientBlock=()=>CLIENT_MARK+'\n('+clientInstaller.toString()+')();\n/* MOVE_ORDER_CLIENT199_END */\n';
function one(s,needle,replace){const a=s.indexOf(needle);assert(a>=0&&s.indexOf(needle,a+needle.length)<0,'Unique boundary '+needle);return s.slice(0,a)+replace+s.slice(a+needle.length);}
function patchServer(s){
 if(s.includes(SERVER_MARK)){assert.equal(patchServer(stripServer(s)),s);return s;}
 s=one(s,'function credential(req){',serverLogic+'function credential(req){');
 s=one(s,"if(action==='heartbeat'){","if(action==='move-session'){json(res,200,moveOrderBegin199(p));return;}if(action==='heartbeat'){");
 const prefix="else if(action==='command'){if(r.phase!=='playing'){json(res,200,{accepted:false,reason:'对局尚未开始，请等待载入完成'});return;}if(!r.match)throw Error('对局尚未开始');";
 s=one(s,prefix,prefix+"const order199=moveOrderCheck199(p,b);if(!order199.allowed){json(res,200,{accepted:false,reason:order199.reason});return;}");
 new vm.Script(s);return s;
}
function patchClient(s){
 if(s.includes(CLIENT_MARK)){assert.equal(patchClient(stripClient(s)),s);return s;}const anchor='window.__EXPANSION.ready=true;';
 s=one(s,anchor,clientBlock()+anchor);new vm.Script(s);return s;
}
function stripServer(s){
 if(!s.includes(SERVER_MARK))return s;
 s=one(s,serverLogic,'');
 s=one(s,"if(action==='move-session'){json(res,200,moveOrderBegin199(p));return;}if(action==='heartbeat'){","if(action==='heartbeat'){");
 s=one(s,"const order199=moveOrderCheck199(p,b);if(!order199.allowed){json(res,200,{accepted:false,reason:order199.reason});return;}",'');
 new vm.Script(s);return s;
}
function stripClient(s){if(!s.includes(CLIENT_MARK))return s;s=one(s,clientBlock(),'');new vm.Script(s);return s;}
module.exports={serverLogic,clientInstaller,patchServer,patchClient,stripServer,stripClient};
