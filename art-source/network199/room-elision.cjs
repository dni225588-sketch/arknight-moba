'use strict';
// Isolated experiment. Explicit capability negotiation preserves legacy clients.
const assert=require('node:assert/strict'),vm=require('node:vm');
function once(s,needle,replacement,label){const parts=s.split(needle);assert.equal(parts.length,2,'expected one '+label);return parts.join(replacement);}
function patchServer(input){
 if(input.includes('/* ROOM_ELISION_EXPERIMENT */')){assert.equal(patchServer(stripServer(input)),input,'server idempotence');return input;}
 let s=input;
 s=once(s,'function broadcast(r){lobby199.capture(r);const room=publicRoom(r),snaps={};',"/* ROOM_ELISION_EXPERIMENT */const roomElisionEnabled199=new WeakSet(),roomElisionLast199=new WeakMap();function broadcast(r){lobby199.capture(r);const room=publicRoom(r),roomJson199=JSON.stringify(room),snaps={};",'broadcast');
 s=once(s,'p.deltaStream147=stream;}let msg={room};',"p.deltaStream147=stream;}const sendRoom199=!roomElisionEnabled199.has(stream)||roomElisionLast199.get(stream)!==roomJson199;let msg=sendRoom199?{room}:{};",'room selection');
 s=once(s,'msg={room,snapshot:firstDelta?snap:delta,delta:!firstDelta};',"msg={...(sendRoom199?{room}:{}),snapshot:firstDelta?snap:delta,delta:!firstDelta};",'delta room selection');
 s=once(s,"ok=stream.write(packet);liveBackpressure199.wrote(stream,Buffer.byteLength(packet),ok);","ok=stream.write(packet);if(sendRoom199)roomElisionLast199.set(stream,roomJson199);liveBackpressure199.wrote(stream,Buffer.byteLength(packet),ok);",'successful write cache');
 s=once(s,"res.write('retry: 1500\\n\\n');p.stream=res;", "res.write('retry: 1500\\n\\n');if(url.searchParams.get('roomElide199')==='1')roomElisionEnabled199.add(res);p.stream=res;",'explicit stream negotiation');
 new vm.Script(s);assert.equal(stripServer(s),input,'server patch must reverse exactly');return s;
}
function patchClient(input){
 if(input.includes('/* ROOM_ELISION_CLIENT199 */')){assert.equal(patchClient(stripClient(input)),input,'client idempotence');return input;}
 const s=once(input,'+"/api/events?token="+encodeURIComponent(LAN.token));','+"/api/events?token="+encodeURIComponent(LAN.token)/* ROOM_ELISION_CLIENT199 */+"&roomElide199=1");','client opt-in');
 assert(s.includes('v.room=v.room||LAN.room||LAN.room41'),'client must retain room');new vm.Script(s);assert.equal(stripClient(s),input,'client patch must reverse exactly');return s;
}
function stripServer(input){let s=input;if(!s.includes('/* ROOM_ELISION_EXPERIMENT */'))return s;
 s=once(s,"res.write('retry: 1500\\n\\n');if(url.searchParams.get('roomElide199')==='1')roomElisionEnabled199.add(res);p.stream=res;","res.write('retry: 1500\\n\\n');p.stream=res;",'strip stream negotiation');
 s=once(s,"ok=stream.write(packet);if(sendRoom199)roomElisionLast199.set(stream,roomJson199);liveBackpressure199.wrote(stream,Buffer.byteLength(packet),ok);","ok=stream.write(packet);liveBackpressure199.wrote(stream,Buffer.byteLength(packet),ok);",'strip write cache');
 s=once(s,"msg={...(sendRoom199?{room}:{}),snapshot:firstDelta?snap:delta,delta:!firstDelta};",'msg={room,snapshot:firstDelta?snap:delta,delta:!firstDelta};','strip delta room');
 s=once(s,"p.deltaStream147=stream;}const sendRoom199=!roomElisionEnabled199.has(stream)||roomElisionLast199.get(stream)!==roomJson199;let msg=sendRoom199?{room}:{};",'p.deltaStream147=stream;}let msg={room};','strip room selection');
 s=once(s,"/* ROOM_ELISION_EXPERIMENT */const roomElisionEnabled199=new WeakSet(),roomElisionLast199=new WeakMap();function broadcast(r){lobby199.capture(r);const room=publicRoom(r),roomJson199=JSON.stringify(room),snaps={};",'function broadcast(r){lobby199.capture(r);const room=publicRoom(r),snaps={};','strip broadcast');return s;
}
function stripClient(input){if(!input.includes('/* ROOM_ELISION_CLIENT199 */'))return input;return once(input,'+"/api/events?token="+encodeURIComponent(LAN.token)/* ROOM_ELISION_CLIENT199 */+"&roomElide199=1");','+"/api/events?token="+encodeURIComponent(LAN.token));','strip client opt-in');}
module.exports={patchServer,patchClient,stripServer,stripClient};
