'use strict';
const assert=require('node:assert/strict'),crypto=require('node:crypto'),fs=require('node:fs'),http=require('node:http'),path=require('node:path'),vm=require('node:vm'),cp=require('node:child_process');
const root=path.resolve(__dirname,'..');
const meta=require('../docs/releases/MAP-ART-001-b3-source.json');
const game=path.join(root,meta.game),runtime=fs.readFileSync(path.join(game,'assets',meta.runtime),'utf8');
const sha=x=>crypto.createHash('sha256').update(x).digest('hex');
const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
async function until(fn){const deadline=performance.now()+23000;while(!fn()){if(performance.now()>deadline)throw Error('timed out');await wait(35)}}
const extract=(s,a,b)=>s.slice(s.indexOf(a),s.indexOf(b,s.indexOf(a)));
async function capture(out){
 const child=cp.spawn(process.execPath,[path.join(game,'lan-server.cjs'),'--port','19844'],{cwd:game,windowsHide:true,stdio:'ignore',env:{...process.env,ARK_PUBLIC_MODE:'1',ARK_BIND_HOST:'127.0.0.1',ARK_OPEN_BROWSER:'0',ARK_MANAGED_HOST:'0',ARK_LAN_LOG:path.join(out,'server.log'),ARK_BALANCE_SETTINGS_DIR:path.join(out,'balance'),ARK_UI_SETTINGS_DIR:path.join(out,'ui'),ARK_MAP_STUDIO_DIR:path.join(out,'maps'),ARK_REPLAY_DIR:path.join(out,'replays')}});
 const url='http://127.0.0.1:19844',clients=[],streams=[],scheduled=new Set(),trace=[],actions=[];
 let mover,base,failed;
 async function post(type,body,player){const result=await fetch(url+'/api/'+type,{method:'POST',headers:{'content-type':'application/json','x-ark-client-capabilities':meta.capability,...player&&{authorization:'Bearer '+player.token}},body:JSON.stringify(body),signal:AbortSignal.timeout(6000)});const json=await result.json();assert.equal(result.status,200,type+JSON.stringify(json));return json}
 function open(player,idx){
  const ctx=vm.createContext({LAN:{}});vm.runInContext(extract(runtime,'function lanDiff41','function lanSyncNet41'),ctx);
  const req=http.get(url+'/api/events?roomElide199=1&cap202='+meta.capability+'&token='+encodeURIComponent(player.token),res=>{
   const deliveries=[];let pending='',previousDue=0;res.setEncoding('utf8');res.on('data',chunk=>{pending+=chunk;let end;
    while((end=pending.indexOf('\n\n'))>=0){const line=pending.slice(0,end);pending=pending.slice(end+2);if(!line.startsWith('data: '))continue;const packet=JSON.parse(line.slice(6));if(!packet.snapshot)continue;
     const snap=packet.delta?ctx.lanDiff41(ctx.LAN.acc41,packet.snapshot):ctx.LAN.acc41=packet.snapshot;
     if(!packet.ack199)continue;player.ack=packet.ack199;
     const unit=snap.units.find(u=>u.id===mover.id);if(idx===2){assert(!unit,'enemy has spawn visibility');continue;}if(!unit)continue;
     const {x,z,alive,speed,anim,kind}=unit;player.latest={x,z,alive,speed,anim,kind};
     if(idx!==1||base===undefined)continue;
     const recv=performance.now()-base,phase=recv%1700,delay=70+(phase<400?400-phase:0)+[0,12,26,3][trace.length%4];
     const due=Math.max(previousDue,recv+delay);previousDue=due;
     const record={recv,time:snap.time,u:{x,z,alive,speed,anim,kind,id:'fixture'},events:(snap.events||[]).filter(e=>e.from===mover.id&&e.type==='summon'&&e.kind==='flash').map(e=>({id:e.id,from:'fixture',type:e.type,kind:e.kind}))};
     const queued={record,ready:false};deliveries.push(queued);const timer=setTimeout(()=>{scheduled.delete(timer);queued.ready=true;while(deliveries[0]?.ready){const head=deliveries.shift().record;head.delivery=performance.now()-base;trace.push(head)}},Math.max(0,due-recv));scheduled.add(timer);
    }
   });res.on('error',()=>{});
  });req.on('error',err=>{failed=err});streams.push(req);
 }
 try{
  for(let i=0;i<160;i++){try{const s=await fetch(url+'/api/status');if(s.ok)break}catch{}await wait(60)}
  for(const [name,hero,team]of [['行走','wisdel','A'],['同队','kaltsit','A'],['敌对','logos','E']]){
   const n=clients.length,player=await post(n?'join':'create',{name,hero,team,d41:true,summons:['flash','heal'],...(n?{code:clients[0].room.code}:{fillAI:true,bpEnabled:false})});clients.push(player);if(!n)mover=player;open(player,n)
  }
  for(const p of clients)await post('ready',{ready:true},p);
  await post('start',{},mover);for(const p of clients)await post('loaded',{progress:100},p);
  await until(()=>clients.every(p=>p.ack)&&clients[1].latest);base=performance.now();
  const start=mover.latest,len=Math.hypot(start.x,start.z),d={x:-start.x/len,z:-start.z/len};
  async function command(body){if(failed)throw failed;const r=await post('command',{...body,ack199:mover.ack},mover);assert(r.accepted,JSON.stringify({body,r}));}
  await wait(460);
  for(const [sign,ms]of [[1,4800],[-1,2700],[0,800]]){actions.push({at:performance.now()-base,sign});if(sign)await command({type:'moveTo',x:sign>0?0:start.x,z:sign>0?0:start.z});else await command({type:'move',x:0,z:0});await wait(ms)}
  actions.push({at:performance.now()-base,flash:true});const point={x:mover.latest.x+d.x*3.5,z:mover.latest.z+d.z*3.5};await command({type:'summon',i:0,p:point});await wait(1300);
  for(const r of streams)r.destroy();await wait(600);assert(!scheduled.size);assert(trace.length>25);assert(trace.every((r,i)=>!i||r.time>=trace[i-1].time),'SSE packets reordered');assert(trace.some(p=>p.events.length));assert(Math.max(...trace.map(p=>Math.hypot(p.u.x-start.x,p.u.z-start.z)))>5,'fixture walk failed');
  const result={runtime:meta.runtimeSHA256,server:meta.roots['lan-server.cjs'].sha256,note:'B3 three authenticated peers; two same-team peers and one enemy excluded by spawn vision. Viewer delivery via real timer FIFO with base delay and periodic bunching. No private credentials stored.',actions,trace};fs.writeFileSync(path.join(out,'capture.json'),JSON.stringify(result));return result;
 }finally{for(const r of streams)r.destroy();for(const t of scheduled)clearTimeout(t);if(child.exitCode===null){const exit=new Promise(r=>child.once('exit',r));child.kill();await exit}}
}
if(require.main===module){const out=path.join(root,'reports/mapart001/motion-'+Date.now());fs.mkdirSync(out,{recursive:true});console.log(out);capture(out).then(v=>console.log('frames',v.trace.length,'max delays',Math.max(...v.trace.map(p=>p.delivery-p.recv)))).catch(e=>{console.error(e);process.exitCode=1})}
module.exports={capture,extract,runtime,root,sha};


