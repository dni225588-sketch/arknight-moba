'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),read=file=>fs.readFileSync(path.join(root,file)),sha=data=>crypto.createHash('sha256').update(data).digest('hex'),meta=JSON.parse(read('docs/releases/MAP-ART-001-b2-source.json')),source=read(meta.game+'/lan-server.cjs').toString(),patch=require('../art-source/mapart001/network.cjs'),final=patch.transform(source);
assert.equal(patch.strip(final),source);
function harness(server){
  const begin=server.indexOf('/* ROOM_ELISION_EXPERIMENT */'),end=server.indexOf('/* MOVE_ORDER_SERVER199_BEGIN */',begin);
  assert(begin>=0&&end>begin);
  const context={Buffer,builds:0,publicRoom:r=>({name:'sealed',phase:r.phase,revision:r.revision}),lobby199:{capture(){}},
    liveBackpressure199:{canWrite:s=>s&&!s.blocked,wrote(){},drop:s=>{s.blocked=true}},
    ackFreshness199:{issue:s=>({stream:s.id,seq:++s.seq})}};
  vm.createContext(context);vm.runInContext(server.slice(begin,end).replace('function buildDelta41(r,team,snap){','function buildDelta41(r,team,snap){builds++;')+'\nthis.enable=s=>roomElisionEnabled199.add(s);',context);
  const writes=[],streams=[],players=[];let tick=0,snapshotCalls=0;
  const make=(id,elide)=>{const s={id,seq:0,write(bytes){writes.push([this.id,bytes]);return true}};if(elide)context.enable(s);streams.push(s);return s};
  for(let i=0;i<10;i++)players.push({team:i%2?'E':'A',d41:i!==9,stream:make('p'+i,i%3===0)});
  const room={phase:'waiting',players,revision:0,match:null}, match={snapshot(team){snapshotCalls++;return {time:tick*.05,events:tick%5?[{kind:'test',key:tick}]:[],units:[{id:'scout'+team,team,x:tick,mp:4,items:[],offer:team},...(tick%7?[{id:'minion'+team,team,hp:tick%9===0?0:23}]:[])],roster:[{team,level:1,assists:0,alive:true,respawn:0,gold:Math.floor(tick/2),cs:0}],vision:[{team,phase:tick>>3}],fields23:[],hex206:{enabled:true},hexFields206:[{team}],winner:null}}};
  for(tick=0;tick<78;tick++){
    if(tick===2){room.match=match;room.phase='loading'}
    if(tick===5){room.phase='playing'}
    if(tick===15)players[0].stream.blocked=true;
    if(tick===25)players[0].stream.blocked=false;
    if(tick===33)players[3].stream=make('reconnect3',true);
    if(tick===35)room.revision++;
    if(tick===41)players[2].team='E';
    if(tick===44)players[2].team='A';
    if(tick===55)players[1].d41=false;
    if(tick===64)players[1].d41=true;
    room.tick41=tick;context.broadcast(room);
  }
  return {builds:context.builds,snapshotCalls,writes};
}
const old=harness(source),next=harness(final);assert.deepEqual(next.writes,old.writes);assert.equal(next.snapshotCalls,old.snapshotCalls);assert(next.builds<old.builds*.55);
assert(next.writes.some(([id,b])=>id==='reconnect3'&&JSON.parse(b.slice(6)).delta===false));for(const [id,bytes]of next.writes){const packet=JSON.parse(bytes.slice(6));if(packet.ack199)assert.equal(packet.ack199.stream,id)}
const report={passed:true,sourceServerSHA256:sha(source),finalServerSHA256:sha(final),harnessSHA256:sha(fs.readFileSync(__filename)),writes:next.writes.length,wireSHA256:sha(JSON.stringify(next.writes)),oldBuilds:old.builds,newBuilds:next.builds,teamSnapshots:next.snapshotCalls,scope:'10 recipients; byte-for-byte actual broadcast/delta code with identical clocks and synthetic same-tick snapshots. Per-peer room elision, team changes, private acks, full/delta mixed, blocked and replacement streams. Not a WAN or bandwidth reduction.'};
fs.writeFileSync(path.join(root,'reports/mapart001/wire-equality-'+report.finalServerSHA256.slice(0,10)+'.json'),JSON.stringify(report,null,2)+'\n',{flag:'wx'});console.log(report);
