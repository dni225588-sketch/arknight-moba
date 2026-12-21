'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),net=require('node:net'),cp=require('node:child_process');
const option=key=>process.argv.find(a=>a.startsWith('--'+key+'='))?.slice(key.length+3);
const root=path.resolve(__dirname,'..'),frozen=JSON.parse(fs.readFileSync(path.resolve(root,option('source')||'docs/releases/2.0.9-preview-source.json'),'utf8')),game=path.join(root,frozen.game);
const runtime=fs.readFileSync(path.join(game,'assets',frozen.runtime),'utf8');
const hash=t=>crypto.createHash('sha256').update(t).digest('hex');
const dir=path.resolve(root,option('out')||'reports/trio209/network'),assertHash=(bytes,expected)=>assert.equal(hash(bytes),expected);
assertHash(runtime,frozen.runtimeSHA256);assertHash(fs.readFileSync(path.join(game,'lan-core.cjs')),frozen.coreSHA256);
assertHash(fs.readFileSync(path.join(game,'lan-server.cjs')),frozen.roots['lan-server.cjs'].sha256);
const mergeBody=runtime.slice(runtime.indexOf('function lanDiff41('),runtime.indexOf('function lanSyncNet41('));
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function wait(query,description,ms=35000){const end=Date.now()+ms;while(Date.now()<end){const value=await query();if(value)return value;await sleep(80);}throw Error('Timeout '+description);}
async function run(){
 fs.mkdirSync(dir,{recursive:true});const probe=net.createServer();await new Promise(r=>probe.listen(0,'127.0.0.1',r));
 const port=probe.address().port;await new Promise(r=>probe.close(r));const base='http://127.0.0.1:'+port;
 const env={...process.env,ARK_BIND_HOST:'127.0.0.1',ARK_PUBLIC_MODE:'0',ARK_OPEN_BROWSER:'0',ARK_LAN_LOG:path.join(dir,'spectator-host.log')};
 for(const id of ['REPLAY','BALANCE_SETTINGS','UI_SETTINGS','MAP_STUDIO'])env['ARK_'+id+'_DIR']=path.join(dir,'spectator-fixture',id);
 const host=cp.spawn(process.execPath,[path.join(game,'lan-server.cjs'),'--port',String(port)],{env,stdio:'ignore',windowsHide:true});
 let beat;const streams=[];
 async function post(action,body,peer,expectError=false){const response=await fetch(base+'/api/'+action,{method:'POST',headers:{Origin:base,'Content-Type':'application/json','x-ark-client-capabilities':frozen.capability,...(peer?{Authorization:'Bearer '+peer.token}:{})},body:JSON.stringify(body)});
   const reply=await response.json();if(expectError)return {status:response.status,reply};assert(response.ok,action+' '+JSON.stringify(reply));return reply;}
 async function open(peer,spectator=false){
   const c={...peer,snapshot:null,frames:0,deltas:0,readError:null,signal:new AbortController(),samples:[]};
   streams.push(c);const merge=new Function('LAN',mergeBody+';return lanDiff41')({acc41:null});
   const url=new URL('/api/'+(spectator?'spectator-stream':'events'),base);url.searchParams.set('token',peer.token);url.searchParams.set('cap202',frozen.capability);
   const r=await fetch(url,{signal:c.signal.signal});assert(r.ok,'stream HTTP '+r.status);
   c.read=(async()=>{const decoder=new TextDecoder();let data='';for await(const chunk of r.body){data+=decoder.decode(chunk,{stream:true});let i;
     while((i=data.indexOf('\n\n'))>=0){const packet=data.slice(0,i);data=data.slice(i+2);
       for(const line of packet.split('\n'))if(line.startsWith('data:')){const v=JSON.parse(line.slice(5));if(v.room)c.room=v.room;
         if(spectator){assert.equal(v.role,'spectator');assert.equal(v.delayed,true);if(!v.snapshot&&v.state==='buffering')c.buffered=true;}
         if(!v.snapshot)continue;
         if(!c.frames){assert(!v.delta,'new connection must start with a full authoritative snapshot');c.first=v.snapshot;}
         c.frames++;if(v.delta)c.deltas++;
         c.snapshot=v.delta?merge(c.snapshot,v.snapshot):v.snapshot;
         if(spectator){assert(v.serverTime-v.sourceTime>=10000,'spectator got an undelayed snapshot');const sample={delayMs:v.serverTime-v.sourceTime,
           actors:c.snapshot.units.filter(u=>u.kind==='hero').map(u=>({id:u.id,hero:u.hero,state:u.trio209})),objects:c.snapshot.trioSummons209||[]};c.samples.push(sample);}
       }}}
   })().catch(e=>{if(!c.signal.signal.aborted)c.readError=e;});
   return c;
 }
 const row=(snap,id)=>snap?.units?.find(u=>u.id===id),getPet=(snap,id)=>snap?.trioSummons209?.find(u=>u.owner===id);
 try{
   const status=await wait(async()=>{try{const r=await fetch(base+'/api/status');return r.ok&&r.json();}catch{return false;}},'server ready');assert.equal(status.build,frozen.build);
   const map=status.maps.find(m=>m.teamSize===1);assert(map);
   const ownerInfo=await post('create',{name:'重连测试',team:'A',hero:'magallan',mapId:map.id,fillAI:false,bpEnabled:false,d41:true});
   const owner=await open(ownerInfo);await wait(()=>owner.room?.code,'room');const room=owner.room.code;
   const peerInfo=await post('join',{code:room,name:'视野对照',team:'E',hero:'ray',d41:true});const peer=await open(peerInfo);
   const observerInfo=await post('spectate',{code:room,name:'延时观战'});const observer=await open(observerInfo,true);
   assert.equal(observerInfo.delaySeconds,10);
   beat=setInterval(()=>{for(const c of [ownerInfo,peerInfo,observerInfo])post('heartbeat',{},c).catch(()=>{});},2500);
   for(const c of [owner,peer])await post('ready',{ready:true},c);await post('start',{},owner);
   for(const c of [owner,peer])await post('loaded',{progress:100},c);
   await wait(()=>owner.room?.phase==='playing'&&row(owner.snapshot,owner.id)&&row(peer.snapshot,peer.id),'match');
   for(const [c,i] of [[owner,1],[peer,0]]){assert((await post('command',{type:'learn',i},c)).accepted);
     const u=row(c.snapshot,c.id);assert((await post('command',{type:'skill',i,p:{x:u.x+1,z:u.z}},c)).accepted);}
   const deployment=await wait(()=>getPet(owner.snapshot,owner.id),'live drone');const beast=await wait(()=>getPet(peer.snapshot,peer.id),'live sandbeast');
   assert(!getPet(owner.snapshot,peer.id));assert(!getPet(peer.snapshot,owner.id));
   assert(!observer.samples.some(s=>s.objects.length),'spectator saw new summon without configured delay');
   await wait(()=>owner.deltas>0,'delta channel');owner.signal.abort();await owner.read;
   const reconnect=await open(ownerInfo);await wait(()=>reconnect.first,'first snapshot');const restored=getPet(reconnect.first,owner.id);
   assert.equal(restored.id,deployment.id);assert.equal(restored.mode,'frost');assert.equal(row(reconnect.first,owner.id).trio209.charges,2);
   assert(!getPet(reconnect.first,peer.id));await wait(()=>reconnect.deltas>0,'deltas after keyframe');
   const blocked=await post('command',{type:'learn',i:0},observerInfo,true);assert.equal(blocked.status,403);
   const delayed=await wait(()=>observer.samples.find(s=>s.objects.some(v=>v.id===deployment.id)&&s.objects.some(v=>v.id===beast.id)),'delayed both-team summons',45000);
   assert(delayed.actors.some(v=>v.id===owner.id&&v.state?.mode==='frost'&&v.state.charges===2));assert(delayed.actors.some(v=>v.id===peer.id&&v.state?.qPhase==='recall'));
   observer.signal.abort();await observer.read;const restoredObserver=await open(observerInfo,true);await wait(()=>restoredObserver.samples.length,'spectator reconnect');
   const resumed=restoredObserver.samples[0];assert(resumed.objects.some(v=>v.id===deployment.id));
   for(const c of streams)if(c.readError)throw c.readError;
   const report={passed:true,kind:'frozen-loopback-http-sse',runtimeSHA256:frozen.runtimeSHA256,serverSHA256:frozen.roots['lan-server.cjs'].sha256,
     coreSHA256:frozen.coreSHA256,configuredSeconds:observerInfo.delaySeconds,observedDelayMs:delayed.delayMs,reconnectDelayMs:resumed.delayMs,
     owner:{hero:'magallan',learnedSlot:1,fullStateOnReconnect:true,charges:2,sameDeployedDrone:true,subsequentDeltas:reconnect.deltas},
     opponent:{hero:'ray',hiddenFromOwner:true,ownSandbeast:true},spectator:{buffered:!!observer.buffered,sawBothTeams:true,sawBothSummons:true,
     independentReconnection:true,commandHttp:blocked.status,observedStates:delayed.actors.map(v=>({hero:v.hero,state:v.state}))}};
   fs.writeFileSync(path.join(dir,'reconnect-spectator.json'),JSON.stringify(report,null,2)+'\n');console.log(report);
 }finally{clearInterval(beat);for(const c of streams)c.signal.abort();await Promise.allSettled(streams.map(c=>c.read));host.kill();}
}
run().catch(e=>{console.error(e);process.exitCode=1;});