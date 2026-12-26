'use strict';
const fs=require('node:fs'),http=require('node:http'),path=require('node:path'),net=require('node:net'),crypto=require('node:crypto'),cp=require('node:child_process'),assert=require('node:assert/strict');
const wait=ms=>new Promise(r=>setTimeout(r,Math.max(0,ms)));
const sha=bytes=>crypto.createHash('sha256').update(bytes).digest('hex');
const root=path.resolve(__dirname,'..'),meta=require('../docs/releases/MAP-ART-001-b4-source.json');
const heroes=['wisdel','kaltsit','talulah','logos','ines','mon3tr','jian','silence2','gladiia','exusiai'];
function stats(values){const v=[...values].sort((a,b)=>a-b),q=f=>v[Math.max(0,Math.ceil(f*v.length)-1)]??null;return{n:v.length,min:v[0],p50:q(.5),p95:q(.95),p99:q(.99),max:v.at(-1)}}
if(process.env.ARK_MAPART_LOAD_SAMPLER==='1'){
 process.on('message',m=>{if(m==='usage')process.send({mono:performance.now(),cpu:process.cpuUsage(),rss:process.memoryUsage.rss()})});
}else if(require.main===module){main().catch(e=>{console.error(e.message);process.exitCode=1})}
async function main(){
 const game=path.join(root,meta.game),server=path.join(game,'lan-server.cjs'),port=19848,base='http://127.0.0.1:'+port,out=path.join(root,'reports/mapart001/room60-'+Date.now());
 assert.equal(sha(fs.readFileSync(server)),meta.roots['lan-server.cjs'].sha256);assert.equal(sha(fs.readFileSync(path.join(game,'assets',meta.runtime))),meta.runtimeSHA256);
 await new Promise((ok,no)=>{const l=net.createServer();l.once('error',no);l.listen(port,'127.0.0.1',()=>l.close(ok))});fs.mkdirSync(out,{recursive:true});
 console.log('Evidence',out);
 const host=cp.spawn(process.execPath,['--require',__filename,server,'--port',String(port)],{cwd:game,windowsHide:true,stdio:['ignore','ignore','ignore','ipc'],env:{...process.env,ARK_MAPART_LOAD_SAMPLER:'1',ARK_PUBLIC_MODE:'1',ARK_BIND_HOST:'127.0.0.1',ARK_OPEN_BROWSER:'0',ARK_MANAGED_HOST:'0',ARK_LAN_LOG:path.join(out,'server.log'),ARK_BALANCE_SETTINGS_DIR:path.join(out,'balance'),ARK_UI_SETTINGS_DIR:path.join(out,'ui'),ARK_MAP_STUDIO_DIR:path.join(out,'maps'),ARK_REPLAY_DIR:path.join(out,'replays')}});
 const clients=[],streams=[],all=[],latency=[],interval=[],errors=[],samples=[],viewer={frames:0,bytes:0,minDelay:Infinity};
 host.on('message',m=>samples.push(m));let start=Infinity,end=Infinity,drop=0,rejected=0,reconnect=null,spectator=null;
 const report={passed:false,runtimeSHA:meta.runtimeSHA256,serverSHA:sha(fs.readFileSync(server)),harnessSHA:sha(fs.readFileSync(__filename)),mode:'private loopback, stock public-mode server, Hex 5v5, authenticated player SSE and HTTP. No browser rendering or WAN.'};
 const clip=now=>now>=start&&now<=end;
 async function post(action,body,player,expected=200){const r=await fetch(base+'/api/'+action,{method:'POST',headers:{'content-type':'application/json','x-ark-client-capabilities':meta.capability,...player&&{authorization:'Bearer '+player.token}},body:JSON.stringify(body),signal:AbortSignal.timeout(7000)});const response=await r.json();assert.equal(r.status,expected,action+' '+JSON.stringify(response));return response}
 async function until(fn,ms=14000){const deadline=performance.now()+ms;while(performance.now()<deadline){if(errors.length)throw Error(errors.join('; '));if(await fn())return;await wait(35)}throw Error('Timed out waiting for real server stream')}
 function open(p,watch=false){
  const s={frames:0,bytes:0,full:null,live:0,delta:0,localIntervals:[],distance:0,hidden:false};all.push(s);
  const route=(watch?'/api/spectator-stream?':'/api/events?roomElide199=1&')+'cap202='+meta.capability+'&';
  return new Promise((ok,no)=>{
   const req=http.get(base+route+'token='+encodeURIComponent(p.token),res=>{
    if(res.statusCode!==200){res.resume();no(Error('SSE '+res.statusCode));return;}ok(s);let pending='';res.setEncoding('utf8');
    res.on('data',chunk=>{try{
     pending+=chunk;let e;
     while((e=pending.indexOf('\n\n'))>=0){const f=pending.slice(0,e);pending=pending.slice(e+2);if(!f.startsWith('data: '))continue;const v=JSON.parse(f.slice(6));const now=performance.now();if(!v.snapshot)continue;
      if(watch){assert(v.role==='spectator'&&v.delayed&&v.delaySeconds===10);if(clip(now)){viewer.frames++;viewer.bytes+=Buffer.byteLength(f)+2;viewer.minDelay=Math.min(viewer.minDelay,v.serverTime-v.sourceTime)}continue}
      if(s.full===null)s.full=!v.delta;if(v.delta)s.delta++;
      if(!v.ack199)continue;const a=v.ack199;if(s.ack){assert.equal(a.stream,s.ack.stream);assert.equal(a.seq,s.ack.seq+1)}s.ack=a;s.live++;
      if(!clip(now))continue;s.frames++;s.bytes+=Buffer.byteLength(f)+2;
      if(s.last!==undefined){interval.push(now-s.last);s.localIntervals.push(now-s.last)}s.last=now;
      const me=v.snapshot.units?.find(u=>u.id===p.id);if(me){const x=me.x??s.x,z=me.z??s.z;if(Number.isFinite(x)&&Number.isFinite(z)){if(Number.isFinite(s.x))s.distance+=Math.hypot(x-s.x,z-s.z);s.x=x;s.z=z;}}
     }
    }catch(e){errors.push(e.message)}});
    res.on('end',()=>{if(!s.closed&&!s.ended){s.ended=true;drop++}});res.on('error',err=>{if(!s.closed&&!s.ended){s.ended=true;drop++;errors.push(err.message)}});
   });s.close=()=>{s.closed=true;req.destroy()};req.on('error',e=>{if(!s.closed)no(e)});
  });
 }
 try{
  await until(async()=>{try{return(await fetch(base+'/api/status')).ok}catch{return false}});
  for(let i=0;i<10;i++){const p=await post(i?'join':'create',{name:'移动实测'+i,hero:heroes[i],team:i%2?'E':'A',d41:true,...(i?{code:clients[0].room.code}:{fillAI:false,bpEnabled:false,hexMode206:true})});p.accepted=0;clients.push(p);streams.push(await open(p))}
  for(const p of clients)await post('ready',{ready:true},p);await post('start',{},clients[0]);for(const p of clients)await post('loaded',{progress:100},p);
  await until(()=>streams.every(s=>s.live>=3));const originalIds=new Set(streams.map(s=>s.ack.stream));assert.equal(originalIds.size,10);
  host.send('usage');await until(()=>samples.length===1);start=performance.now();end=start+60000;console.log('Started 60s measurement');const sampler=setInterval(()=>host.send('usage'),1000);
  async function actor(p,i){
   const period=116+2*(i%4);let scheduled=start+i*9,hb=start+3500+i*35,iterations=0;
   while(scheduled<end){
    await wait(scheduled-performance.now());const now=performance.now();if(now>=end)break;
    const stream=streams[i];if(stream?.ack&&!stream.closed){
     const segment=Math.floor((now-start)/1200),axis=((segment>>1)+i)%4*Math.PI/4,sign=segment%2?1:-1;
     const r=await post('command',{type:'move',x:Math.cos(axis)*sign,z:Math.sin(axis)*sign,ack199:stream.ack},p);latency.push(performance.now()-now);r.accepted?p.accepted++:rejected++;iterations++;
     if(now>=hb){await post('heartbeat',{ack199:stream.ack},p);hb=now+4000}
    }
    scheduled=Math.max(scheduled+period,performance.now());
   }
   return iterations;
  }
  async function recon(){await wait(start+44500-performance.now());const i=6,old=streams[i];streams[i]=null;old.close();const t=performance.now();await wait(150);const s=await open(clients[i]);await until(()=>s.live>=2);streams[i]=s;assert(s.full&&s.delta>0&&!originalIds.has(s.ack.stream));reconnect={seat:i,intentionalPauseMs:150,totalMs:performance.now()-t,freshPrivateAck:true,fullThenDelta:true,oldFrames:old.frames}}
  async function view(){await wait(start+30000-performance.now());const p=await post('spectate',{name:'延迟观战测试',code:clients[0].room.code});spectator=await open(p,true);await post('command',{type:'move',x:0,z:0},p,403);viewer.readOnly=true}
  try{await Promise.all([...clients.map(actor),recon(),view()]);await wait(end-performance.now())}finally{clearInterval(sampler)}
  host.send('usage');await wait(150);
  const cpu=samples.slice(1).map((m,i)=>((m.cpu.user-samples[i].cpu.user)+(m.cpu.system-samples[i].cpu.system))/(m.mono-samples[i].mono)/10);
  const first=samples[0],last=samples.at(-1),total=last.mono-first.mono,cpuAvg=((last.cpu.user-first.cpu.user)+(last.cpu.system-first.cpu.system))/total/10;
  const bytes=all.reduce((sum,s)=>sum+s.bytes,0);
  Object.assign(report,{measuredMs:end-start,players:10,teams:[5,5],commandPattern:'Continuous 116–122 ms per peer per direction refresh; change direction every 1.2 seconds; normal 4s heartbeats. One peer reconnected at 44.5s. Spectator joined at 30s.',accepted:clients.reduce((sum,c)=>sum+c.accepted,0),acceptedPerPeer:clients.map(c=>c.accepted),rejected,unexpectedDisconnects:drop,playerFrames:all.reduce((sum,s)=>sum+s.frames,0),sseIntervalMs:stats(interval),commandHttpMs:stats(latency),playerSSEDataBytes:bytes,spectator:viewer,reconnect,serverCpuPercentOfOneLogicalCore:{mean:cpuAvg,...stats(cpu)},serverRssMiB:stats(samples.map(m=>m.rss/1048576)),measuredServerElapsedMs:total,simulationDistanceByStream:all.filter(s=>s.frames).map(s=>s.distance),perPeerSegmentP99Ms:all.filter(s=>s.frames>0).map(s=>stats(s.localIntervals).p99),errors});
  assert(!drop&&!errors.length&&!rejected);assert(clients.every(c=>c.accepted>400));assert(viewer.frames>30&&viewer.minDelay>=10000);assert(Number.isFinite(cpuAvg));assert(all.filter(s=>s.frames).every(s=>s.distance>5),'seat failed to physically move');report.passed=true;
 }catch(e){report.error=e.stack;throw e}finally{for(const s of all)s.close?.();if(host.exitCode===null){const ex=new Promise(r=>host.once('exit',r));host.kill();await ex}fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(report,null,2)+'\n',{flag:'wx'});console.log(out,JSON.stringify(report))}
}

