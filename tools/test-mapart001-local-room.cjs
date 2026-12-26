'use strict';
const path=require('node:path'),fs=require('node:fs'),crypto=require('node:crypto'),http=require('node:http'),net=require('node:net'),cp=require('node:child_process'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),sha=x=>crypto.createHash('sha256').update(x).digest('hex'),wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
const heroes=['wisdel','kaltsit','talulah','logos','ines','mon3tr','jian','silence2','gladiia','exusiai'];
const percentile=(values,p)=>values.slice().sort((a,b)=>a-b)[Math.min(values.length-1,Math.floor(values.length*p))];
async function test(tag,port,out){
  const meta=JSON.parse(fs.readFileSync(path.join(root,'docs/releases/MAP-ART-001-'+tag+'-source.json'))),game=path.join(root,meta.game),server=path.join(game,'lan-server.cjs'),url='http://127.0.0.1:'+port;
  assert.equal(sha(fs.readFileSync(server)),meta.roots['lan-server.cjs'].sha256);fs.mkdirSync(out);
  await new Promise((resolve,reject)=>{const socket=net.createServer();socket.once('error',reject);socket.listen(port,'127.0.0.1',()=>socket.close(resolve))});
  const child=cp.spawn(process.execPath,[server,'--port',String(port)],{cwd:game,windowsHide:true,stdio:'ignore',env:{...process.env,ARK_PUBLIC_MODE:'1',ARK_BIND_HOST:'127.0.0.1',ARK_OPEN_BROWSER:'0',ARK_MANAGED_HOST:'0',ARK_LAN_LOG:path.join(out,'server.log'),ARK_BALANCE_SETTINGS_DIR:path.join(out,'balance'),ARK_UI_SETTINGS_DIR:path.join(out,'ui'),ARK_MAP_STUDIO_DIR:path.join(out,'maps'),ARK_REPLAY_DIR:path.join(out,'replays')}});
  const clients=[],allStreams=[],errors=[],latencies=[],intervals=[],streams=[],ids=new Set();let measuring=false;
  async function post(name,body,player){const response=await fetch(url+'/api/'+name,{method:'POST',headers:{'content-type':'application/json','x-ark-client-capabilities':meta.capability,...player&&{authorization:'Bearer '+player.token}},body:JSON.stringify(body),signal:AbortSignal.timeout(6000)}),result=await response.json();assert.equal(response.status,200,name+': '+JSON.stringify(result));return result;}
  async function until(fn,timeout=10000){const until=performance.now()+timeout;while(performance.now()<until){if(await fn())return;if(errors.length)throw Error(errors.join(', '));await wait(40)}throw Error('Timed out waiting for frames');}
  async function open(player){
    const data={seq:0,full:0,delta:0,bytes:0,live:0,firstSessionFull:null,times:new Map()};allStreams.push(data);
    await new Promise((resolve,reject)=>{
      const req=http.get(url+'/api/events?roomElide199=1&cap202='+encodeURIComponent(meta.capability)+'&token='+encodeURIComponent(player.token),res=>{
        if(res.statusCode!==200){res.resume();reject(Error('SSE HTTP '+res.statusCode));return} resolve();let pending='';
        res.setEncoding('utf8');res.on('data',chunk=>{
          try{pending+=chunk;let split;while((split=pending.indexOf('\n\n'))>=0){const frame=pending.slice(0,split);pending=pending.slice(split+2);if(!frame.startsWith('data: '))continue;const packet=JSON.parse(frame.slice(6));if(!packet.snapshot)continue;
            if(packet.delta)data.delta++;else data.full++;if(data.firstSessionFull===null)data.firstSessionFull=!packet.delta;
            if(packet.ack199){assert.equal(packet.ack199.seq,data.seq+1);if(data.ack)assert.equal(packet.ack199.stream,data.ack.stream);data.ack=packet.ack199;data.seq=packet.ack199.seq;data.live++}
            if(measuring&&packet.ack199){const now=performance.now();if(data.last!==undefined)intervals.push(now-data.last);data.last=now;data.bytes+=Buffer.byteLength(frame)+2;
              if(packet.delta)data.times.set(packet.snapshot.time,sha(JSON.stringify(packet.snapshot)))}
          }}catch(err){errors.push(err.message)}
        });res.on('error',error=>{if(!data.closed)errors.push(error.message)});
      });data.close=()=>{data.closed=true;req.destroy()};req.on('error',error=>{if(!data.closed)reject(error)});
    });return data;
  }
  try{
    await until(async()=>{try{return (await fetch(url+'/api/status')).ok}catch{return false}},18000);
    for(let n=0;n<10;n++){
      const body={name:'校验'+n,hero:heroes[n],team:n%2?'E':'A',d41:true,...(n?{code:clients[0].room.code}:{fillAI:false,bpEnabled:false,hexMode206:true,roomName:'局域十人实测'})};
      const player=await post(n?'join':'create',body);clients.push(player);streams.push(await open(player));
    }
    for(const player of clients)await post('ready',{ready:true},player);
    await post('start',{},clients[0]);for(const player of clients)await post('loaded',{progress:100},player);
    await until(()=>streams.every(s=>s.live>=3),25000);
    for(const s of streams){assert(s.firstSessionFull);ids.add(s.ack.stream)}assert.equal(ids.size,10);
    measuring=true;const measuredStart=performance.now();
    for(let iteration=0;iteration<12;iteration++){
      const from=performance.now(), n=iteration%10;
      const ack=await post('command',{type:'move',x:iteration%2?.4:-.4,z:.2,ack199:streams[n].ack},clients[n]);
      latencies.push(performance.now()-from);assert(ack.accepted,'valid move command rejected');
      if(iteration%3===0)await Promise.all(clients.map((p,i)=>post('heartbeat',{ack199:streams[i].ack},p)));
      await wait(300);
    }
    const elapsed=performance.now()-measuredStart;measuring=false;
    const packetTimes=streams.map(s=>[...s.times.keys()]);
    let equalTeamPackets=0,distinctEnemyPackets=0;
    for(const time of packetTimes[0]){
      if(!streams.every(s=>s.times.has(time)))continue;
      assert(streams.every((s,i)=>s.times.get(time)===streams[i%2].times.get(time)),'same team / time received different content');
      equalTeamPackets++;if(streams[0].times.get(time)!==streams[1].times.get(time))distinctEnemyPackets++;
    }
    assert(equalTeamPackets>=10&&distinctEnemyPackets>=1);
    const first=streams[0];first.close();await wait(120);streams[0]=await open(clients[0]);await until(()=>streams[0].live>=2);
    assert(streams[0].firstSessionFull&&streams[0].delta>0);assert(!ids.has(streams[0].ack.stream));assert(!errors.length,errors.join(', '));
    return {tag,serverSHA256:sha(fs.readFileSync(server)),runtimeSHA256:meta.runtimeSHA256,protocol:meta.capability,clients:10,teamCounts:[5,5],actualServer:true,mode:'public-mode Hex 5v5, all human fixture clients, loopback',measuredMs:elapsed,
      acceptedMoves:latencies.length,commandHttpMs:{p50:percentile(latencies,.5),p95:percentile(latencies,.95),max:Math.max(...latencies)},sseIntervalMs:{samples:intervals.length,p50:percentile(intervals,.5),p95:percentile(intervals,.95),max:Math.max(...intervals)},bytes:allStreams.reduce((n,s)=>n+s.bytes,0),equalTeamFrames:equalTeamPackets,opposingFramesDifferent:distinctEnemyPackets,distinctPrivateAckStreams:ids.size,reconnectFullAndNewAck:true,errors};
  }finally{measuring=false;for(const s of allStreams)s.close?.();if(child.exitCode===null){const exit=new Promise(resolve=>child.once('exit',resolve));child.kill();await exit}}
}
async function main(){
  const out=path.join(root,'reports/mapart001/room10-'+Date.now());fs.mkdirSync(out,{recursive:true});
  const report={passed:false,harnessSHA256:sha(fs.readFileSync(__filename)),runs:[],limitations:['Local authenticated SSE from two real server versions, one short sample each in serial. HTTP acknowledgment is not animation latency, no WAN measurement. Across independent games tokens, IDs and clocks differ; same-input byte equivalence belongs to the separate differential fixture.']};
  try{for(const [tag,port]of [['b2',19842],['b3',19843]])report.runs.push(await test(tag,port,path.join(out,tag)));report.passed=true}
  catch(err){report.error=err.stack;throw err}
  finally{fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(report,null,2)+'\n',{flag:'wx'});console.log(path.join(out,'report.json'),JSON.stringify(report))}
}
main().catch(error=>{console.error(error.message);process.exitCode=1});
