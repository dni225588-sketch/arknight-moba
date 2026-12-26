'use strict';
// Optional per-stream acknowledgement. No client-provided time is trusted.
const assert=require('node:assert/strict'),vm=require('node:vm');
function installAckFreshness199(drop,random,now=()=>performance.now()){
 const states=new WeakMap(),pending=new WeakMap(),stats={resets:0,valid:0,ignored:0};
 const AGE=2500,SUSTAIN=1000,LIMIT=256,STARTUP_GRACE=8000;
 function issue(stream){
  let s=states.get(stream);if(!s){s={id:random(),seq:0,born:now(),sent:new Map(),staleSince:null,highest:0,highestSentAt:null};states.set(stream,s);}
  const seq=++s.seq;s.sent.set(seq,now());if(s.sent.size>LIMIT)s.sent.delete(s.sent.keys().next().value);
  return {stream:s.id,seq};
 }
 function acknowledge(player,ack){
  const stream=player?.stream,s=stream&&states.get(stream);
  const queued=player&&pending.get(player);
  if(queued&&(!stream||queued.socket===stream)&&ack?.stream===queued.stream)return {stream:queued.stream};
  if(queued&&stream&&queued.socket!==stream)pending.delete(player);
  if(!s||!ack||ack.stream!==s.id||!Number.isSafeInteger(ack.seq)||ack.seq<1||ack.seq>s.seq){stats.ignored++;return;}
  if(ack.seq>s.highest){const first=s.sent.keys().next().value;if(!s.sent.has(ack.seq)&&ack.seq>=first){stats.ignored++;return;}s.highest=ack.seq;s.highestSentAt=s.sent.get(ack.seq)??s.sent.get(first);}
  stats.valid++;const at=now(),age=at-s.highestSentAt;
  if(at-s.born<STARTUP_GRACE){s.staleSince=null;return;}
  if(age<=AGE){s.staleSince=null;return;}
  if(s.staleSince===null){s.staleSince=at;return;}
  if(at-s.staleSince>=SUSTAIN){s.staleSince=null;stats.resets++;pending.set(player,{socket:stream,stream:s.id});drop(stream,'ack-stale');return {stream:s.id};}
 }
 return Object.freeze({issue,acknowledge,status:()=>({...stats})});
}
const BEGIN='/* ACK_FRESHNESS199_BEGIN */',END='/* ACK_FRESHNESS199_END */';
const block=()=>BEGIN+'\nconst ackFreshness199=('+installAckFreshness199.toString()+')((s,reason)=>liveBackpressure199.drop(s,reason),()=>crypto.randomBytes(12).toString("hex"));\n'+END+'\n';
const PACKET="try{const packet='data: '+JSON.stringify(msg)+'\\n\\n',ok=stream.write(packet);";
const PACKET_NEW="try{if(r.match&&r.phase==='playing')msg.ack199=ackFreshness199.issue(stream);const packet='data: '+JSON.stringify(msg)+'\\n\\n',ok=stream.write(packet);";
const DELTA="msg={room,snapshot:buildDelta41(p.delta147,p.team,snap),delta:true};";
const DELTA_NEW="const firstDelta=!p.delta147.delta41?.[p.team],delta=buildDelta41(p.delta147,p.team,snap);msg={room,snapshot:firstDelta?snap:delta,delta:!firstDelta};";
const AUTH="if(Date.now()-p.limitAt>1000)";
const AUTH_NEW="const ackResync199=(action==='heartbeat'||action==='command')?ackFreshness199.acknowledge(p,b.ack199):null;if(Date.now()-p.limitAt>1000)";
const HEARTBEAT="json(res,200,{room:publicRoom(r),id:p.id,protocol:PROTOCOL});return;";
const HEARTBEAT_NEW="json(res,200,{room:publicRoom(r),id:p.id,protocol:PROTOCOL,...(ackResync199?{resync199:ackResync199}:{})});return;";
const COMMAND="json(res,200,{accepted,...(reason?{reason}:{})});return;";
const COMMAND_NEW="json(res,200,{accepted,...(reason?{reason}:{}),...(ackResync199?{resync199:ackResync199}:{})});return;";
const CLIENT_SEND='function lanApi(action,data={}){const response=';
const CLIENT_HELPER='function ackResyncClient199(value,requestSource){try{if(value?.resync199?.stream&&value.resync199.stream===LAN.ack199?.stream&&LAN.source===requestSource&&LAN.source?.readyState===1&&LAN.token){LAN.ack199=null;LAN.source.close();lanConnect();}}catch(error){console.error("[network199 resync]",error);}}';
const CLIENT_SEND_NEW='function lanApi(action,data={}){'+CLIENT_HELPER+'const requestSource199=LAN.source;if((action==="command"||action==="heartbeat")&&LAN.ack199)data={...data,ack199:LAN.ack199};const response=';
const CLIENT_RETURN='if(!response.ok)throw Error(value.error||"连接失败");return value}';
const CLIENT_RETURN_NEW='if(!response.ok)throw Error(value.error||"连接失败");ackResyncClient199(value,requestSource199);return value}';
const CLIENT_STREAM='LAN.source.onmessage=e=>{try{';
const CLIENT_STREAM_NEW='const ackSource199=LAN.source;ackSource199.addEventListener("open",()=>{if(LAN.source===ackSource199)LAN.ack199=null;});LAN.source.onmessage=e=>{try{if(LAN.source!==ackSource199)return;';
// A received ACK means the browser parsed the SSE packet, not that models or rendering are ready.
const CLIENT_RECV='const v=JSON.parse(e.data);v.room=v.room||LAN.room||LAN.room41;';
const CLIENT_RECV_NEW='const v=JSON.parse(e.data);if(v.ack199&&typeof v.ack199.stream==="string"&&Number.isSafeInteger(v.ack199.seq))LAN.ack199=v.ack199;v.room=v.room||LAN.room||LAN.room41;';
function once(s,a,b){assert.equal(s.split(a).length,2,'Unique ACK boundary: '+a.slice(0,70));return s.replace(a,b);}
function stripServer(s){if(!s.includes(BEGIN))return s;s=once(s,block(),'');s=once(s,DELTA_NEW,DELTA);s=once(s,PACKET_NEW,PACKET);s=once(s,AUTH_NEW,AUTH);s=once(s,HEARTBEAT_NEW,HEARTBEAT);s=once(s,COMMAND_NEW,COMMAND);new vm.Script(s);return s;}
function stripClient(s){if(!s.includes('ACK_FRESHNESS_CLIENT199'))return s;s=once(s,'/* ACK_FRESHNESS_CLIENT199 */'+CLIENT_SEND_NEW,CLIENT_SEND);s=once(s,CLIENT_RETURN_NEW,CLIENT_RETURN);s=once(s,CLIENT_STREAM_NEW,CLIENT_STREAM);s=once(s,CLIENT_RECV_NEW,CLIENT_RECV);new vm.Script(s);return s;}
function patchServer(s){if(s.includes(BEGIN)){assert.equal(patchServer(stripServer(s)),s);return s;}assert(s.includes('LIVE_BACKPRESSURE199_BEGIN'));const original=s;s=once(s,'function broadcast(r){',block()+'function broadcast(r){');s=once(s,DELTA,DELTA_NEW);s=once(s,PACKET,PACKET_NEW);s=once(s,AUTH,AUTH_NEW);s=once(s,HEARTBEAT,HEARTBEAT_NEW);s=once(s,COMMAND,COMMAND_NEW);new vm.Script(s);assert.equal(stripServer(s),original);return s;}
function patchClient(s){if(s.includes('ACK_FRESHNESS_CLIENT199')){assert.equal(patchClient(stripClient(s)),s);return s;}const original=s;s=once(s,CLIENT_SEND,'/* ACK_FRESHNESS_CLIENT199 */'+CLIENT_SEND_NEW);s=once(s,CLIENT_RETURN,CLIENT_RETURN_NEW);s=once(s,CLIENT_STREAM,CLIENT_STREAM_NEW);s=once(s,CLIENT_RECV,CLIENT_RECV_NEW);new vm.Script(s);assert.equal(stripClient(s),original);return s;}
module.exports={installAckFreshness199,patchServer,patchClient,stripServer,stripClient,block,BEGIN,END,PACKET,PACKET_NEW,DELTA,DELTA_NEW,AUTH,AUTH_NEW,CLIENT_SEND,CLIENT_SEND_NEW,CLIENT_HELPER,CLIENT_RECV,CLIENT_RECV_NEW};
