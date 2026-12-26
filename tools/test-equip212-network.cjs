'use strict';
const fs=require('node:fs'), path=require('node:path'), cp=require('node:child_process');
const assert=require('node:assert/strict'), crypto=require('node:crypto'),net=require('node:net');
const root=path.resolve(__dirname,'..');
const game=path.resolve(root,process.argv[2]||'.local/equip212/game');
const out=path.resolve(root,process.argv[3]||'reports/equip212/network');
fs.mkdirSync(out,{recursive:true});
const sha=f=>crypto.createHash('sha256').update(fs.readFileSync(path.join(game,f))).digest('hex');
const report={kind:'local-network authoritative equipment commands / SSE, full snapshots',passed:false,coreSHA256:sha('lan-core.cjs'),runtimeSHA256:sha(fs.readFileSync(path.join(game,'moba_single.html'),'utf8').match(/data-runtime-05="([^"]+)"/)[1])};
const pause=ms=>new Promise(resolve=>setTimeout(resolve,ms));
async function until(fn,description){
 const deadline=Date.now()+25000;
 while(Date.now()<deadline){if(await fn())return;await pause(70);}
 throw new Error('Timed out: '+description);
}
async function run(){
 const portProbe=net.createServer();await new Promise(resolve=>portProbe.listen(0,'127.0.0.1',resolve));const port=portProbe.address().port;await new Promise(done=>portProbe.close(done));
 const host='http://127.0.0.1:'+port, env={...process.env,ARK_BIND_HOST:'127.0.0.1',ARK_PUBLIC_MODE:'0',ARK_OPEN_BROWSER:'0',ARK_LAN_LOG:path.join(out,'lan.log')};
 for(const k of ['REPLAY','BALANCE_SETTINGS','UI_SETTINGS','MAP_STUDIO'])env['ARK_'+k+'_DIR']=path.join(out,k);
 const proc=cp.spawn(process.execPath,[path.join(game,'lan-server.cjs'),'--port',String(port)],{cwd:game,env,windowsHide:true,stdio:'ignore'});
 const clients=[];let cap,heartbeat;
 async function api(action,body,c){
  const r=await fetch(host+'/api/'+action,{method:'POST',headers:{Origin:host,'Content-Type':'application/json','x-ark-client-capabilities':cap,...(c?{Authorization:'Bearer '+c.token}:{})},body:JSON.stringify(body)});
  const data=await r.json();assert(r.ok,action+' '+JSON.stringify(data));return data;
 }
 async function add(action,params){const info=await api(action,params);
  const c={...info,controller:new AbortController(),events:new Map(),phase:'',seen:0};clients.push(c);
  const res=await fetch(host+'/api/events?token='+encodeURIComponent(c.token)+'&cap202='+encodeURIComponent(cap),{signal:c.controller.signal});
  assert(res.ok);c.done=(async()=>{
   let buf='';const decoder=new TextDecoder();
   for await(const chunk of res.body){
    buf+=decoder.decode(chunk,{stream:true});
    let p;while((p=buf.indexOf('\n\n'))>=0){const record=buf.slice(0,p);buf=buf.slice(p+2);
     const line=record.split('\n').find(l=>l.startsWith('data: '));if(!line)continue;
     const msg=JSON.parse(line.slice(6));if(msg.room)c.phase=msg.room.phase;
     if(!msg.snapshot)continue;c.seen++;for(const e of msg.snapshot.events||[])if(e.type==='equipment160'&&e.kind!=='purchase')c.events.set(e.id,e);
    }
   }
  })().catch(e=>{if(!c.controller.signal.aborted)c.error=e.message;});return c;
 }
 try{
  await until(async()=>{try{return(await fetch(host+'/api/status')).ok;}catch{return false;}},'server startup');
  cap=(await(await fetch(host+'/api/capabilities')).json()).capability;
  const maps=(await(await fetch(host+'/api/status')).json()).maps;const map=maps.find(m=>m.teamSize===5);
  const owner=await add('create',{mapId:map.id,hero:'skadi',team:'A',fillAI:false,bpEnabled:false,dev:true,name:'测试房主'});
  const code=owner.room.code;const ally=await add('join',{code,hero:'gladiia',team:'A',name:'队友'}), foe=await add('join',{code,hero:'typhon',team:'E',name:'对手'});
  heartbeat=setInterval(()=>{for(const c of clients)api('heartbeat',{},c).catch(()=>{});},2400);
  for(const c of clients)await api('ready',{ready:true},c);
  await api('start',{},owner);for(const c of clients)await api('loaded',{progress:100},c);
  await until(()=>clients.every(c=>c.phase==='playing'&&c.seen>0),'all playing');
  const command=async(data,expected)=>{const r=await api('command',data,owner);assert.equal(r.accepted,expected,JSON.stringify(data));};
  await command({type:'dev',gold:14000},true);
  await command({type:'buy',id:'arena_3157'},true);
  await command({type:'item160',slot:0},true);await command({type:'item160',slot:0},false);
  const stasisEvents=c=>[...c.events.values()].filter(e=>e.kind==='stasis'&&e.from===owner.id);
  await until(()=>stasisEvents(owner).length>0&&stasisEvents(ally).length>0,'accepted stasis seen on owner and friend');
  await pause(450);
  assert.equal(stasisEvents(owner).length,1);assert.equal(stasisEvents(ally).length,1);assert.equal(stasisEvents(foe).length,0);
  assert.equal(stasisEvents(owner)[0].id,stasisEvents(ally)[0].id);
  report.acceptedStasis=stasisEvents(owner)[0];report.remoteRecipients={allyEventCount:stasisEvents(ally).length,enemyAtRemoteSpawnEventCount:stasisEvents(foe).length};report.rejectedSecondItemCommand=true;
  for(const c of clients)assert(!c.error,c.error);
  report.passed=true;
 }finally{
  clearInterval(heartbeat);for(const c of clients)c.controller.abort();
  proc.kill();await Promise.allSettled(clients.map(c=>c.done));
 }
}
run().catch(e=>{report.error=e.stack;console.error(e);process.exitCode=1;}).finally(()=>{fs.writeFileSync(path.join(out,'result.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report));});
