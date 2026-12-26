'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),net=require('node:net'),cp=require('node:child_process'),assert=require('node:assert/strict');
const S={root:path.resolve(__dirname,'..')},tag=process.argv[2];assert(/^b[1-9][0-9]*$/.test(tag));
const manifest='docs/releases/BOSS-234-'+tag+'-source.json',cfg=require('../'+manifest),game=path.join(S.root,cfg.game),out=path.join(S.root,'reports/duke234/network-'+tag+'.json');
const sha=v=>crypto.createHash('sha256').update(v).digest('hex'),hashFile=f=>sha(fs.readFileSync(f));
const delay=ms=>new Promise(ok=>setTimeout(ok,ms));
async function until(fn,label,timeout=25000){const end=Date.now()+timeout;do{if(await fn())return;await delay(35);}while(Date.now()<end);throw Error('Timeout: '+label);}
async function run(){
  const files={runtimeSHA256:hashFile(path.join(game,'assets',cfg.runtime)),coreSHA256:hashFile(path.join(game,'lan-core.cjs')),
    configSHA256:hashFile(path.join(game,'lan-config.json')),serverSHA256:hashFile(path.join(game,'lan-server.cjs')),sourceSHA256:hashFile(path.join(S.root,manifest))};
  for(const k of ['runtimeSHA256','coreSHA256','configSHA256'])assert.equal(files[k],cfg[k]);assert.equal(files.serverSHA256,cfg.roots['lan-server.cjs'].sha256);
  const runtime=fs.readFileSync(path.join(game,'assets',cfg.runtime),'utf8'),begin=runtime.indexOf('function lanDiff41('),end=runtime.indexOf('function lanSyncNet41(',begin);
  assert(begin>=0&&end>begin);const mergeSource=runtime.slice(begin,end)+';return lanDiff41';
  fs.mkdirSync(path.dirname(out),{recursive:true});const work=path.join(S.root,'.local/duke234/network-runtime',files.runtimeSHA256.slice(0,12));fs.mkdirSync(work,{recursive:true});
  const portProbe=net.createServer();await new Promise(ok=>portProbe.listen(0,'127.0.0.1',ok));const port=portProbe.address().port;await new Promise(ok=>portProbe.close(ok));
  const base='http://127.0.0.1:'+port,env={...process.env,ARK_BIND_HOST:'127.0.0.1',ARK_PUBLIC_MODE:'0',ARK_OPEN_BROWSER:'0',ARK_LAN_LOG:path.join(work,'server.log')};
  for(const k of ['REPLAY','BALANCE_SETTINGS','UI_SETTINGS','MAP_STUDIO'])env['ARK_'+k+'_DIR']=path.join(work,k);
  const host=cp.spawn(process.execPath,[path.join(game,'lan-server.cjs'),'--port',String(port)],{cwd:game,env,windowsHide:true,stdio:'ignore'}),sessions=[];
  let heartbeat;
  async function api(action,body,session,expected=200){
    const r=await fetch(base+'/api/'+action,{method:'POST',headers:{Origin:base,'Content-Type':'application/json','x-ark-client-capabilities':cfg.capability,...(session?{Authorization:'Bearer '+session.token}:{})},body:JSON.stringify(body)});
    const data=await r.json();assert.equal(r.status,expected,action+' '+JSON.stringify(data));return data;
  }
  async function listen(info,spectator=false){
    const c={...info,spectator,controller:new AbortController(),full:0,delta:0,actions:new Set(),observations:[]},merge=new Function('LAN',mergeSource)({acc41:null});
    sessions.push(c);
    const endpoint=spectator?'spectator-stream':'events';
    const stream=await fetch(base+'/api/'+endpoint+'?token='+encodeURIComponent(c.token)+'&cap202='+encodeURIComponent(cfg.capability),{signal:c.controller.signal});assert(stream.ok);
    c.done=(async()=>{let buf='';const decoder=new TextDecoder();
      for await(const chunk of stream.body){buf+=decoder.decode(chunk,{stream:true});let boundary;
        while((boundary=buf.indexOf('\n\n'))>=0){const packet=buf.slice(0,boundary);buf=buf.slice(boundary+2);
          for(const line of packet.split('\n').filter(l=>l.startsWith('data:'))){const v=JSON.parse(line.slice(5));
            if(v.room)c.room=v.room;if(!v.snapshot)continue;
            if(v.delta){c.delta++;c.snap=merge(c.snap,v.snapshot);}else{c.full++;c.snap=v.snapshot;}
            const operator=c.snap.units.find(u=>u.hero==='duke234'),ally=c.snap.units.find(u=>u.hero==='gladiia');
            const marks=(c.snap.events||[]).filter(e=>e.type==='duke234');
            for(const ev of marks)c.actions.add(ev.action);
            if(operator)c.observations.push({charges:operator.duke234?.charges,delay:spectator&&v.sourceTime?v.serverTime-v.sourceTime:null});
          }
        }
      }
    })().catch(e=>{if(!c.controller.signal.aborted)c.error=e;});return c;
  }
  const row=(c,id)=>c.snap?.units.find(u=>u.id===id),cmd=(c,data)=>api('command',data,c);
  try{
    await until(async()=>{try{return(await fetch(base+'/api/status')).ok;}catch{return false;}},'server start');
    const status=await(await fetch(base+'/api/status')).json(),cap=await(await fetch(base+'/api/capabilities')).json();
    assert.equal(status.build,cfg.build);assert.equal(cap.capability,cfg.capability);
    // Only the level grant uses the localhost sandbox. All selections, casts, snapshots and reconnection use ordinary HTTP/SSE.
    const map=status.maps.find(m=>m.teamSize===5);
    const ownerInfo=await api('create',{hero:'zuole',name:'主测',team:'A',mapId:map.id,fillAI:false,bpEnabled:false,dev:true,d41:true});
    const owner=await listen(ownerInfo),code=ownerInfo.room.code;
    const ally=await listen(await api('join',{code,name:'队友',hero:'gladiia',team:'A',d41:true}));
    const opponent=await listen(await api('join',{code,name:'对手',hero:'typhon',team:'E',d41:true}));
    const specInfo=await api('spectate',{code,name:'观战'}),viewer=await listen(specInfo,true);
    assert.equal(specInfo.delaySeconds,10);await api('command',{type:'learn',i:0},viewer,403);
    heartbeat=setInterval(()=>{for(const c of sessions)if(!c.controller.signal.aborted)api('heartbeat',{},c).catch(()=>{});},2200);
    await api('ready',{hero:'duke234',dukeTrialUnlocked:true},owner);for(const c of [owner,ally,opponent])await api('ready',{ready:true},c);
    const config=await api('config',{},owner);assert.deepEqual(config.heroes.duke234.skills.map(s=>s.name),['血霭遮月','血涌濯身','沉沦之殁']);
    await api('start',{},owner);for(const c of [owner,ally,opponent])await api('loaded',{progress:100},c);
    await until(()=>owner.room.phase==='playing'&&row(owner,owner.id)?.hero==='duke234'&&row(ally,ally.id)?.hero==='gladiia','ready/loaded');
    const start=row(owner,owner.id);assert.deepEqual(start.skillLv,[0,0,0]);assert(!(await cmd(owner,{type:'skill',i:0,p:{x:start.x,z:start.z}})).accepted);
    assert((await cmd(owner,{type:'dev',level:6})).accepted,'sandbox level grant');
    for(const i of [0,1,2])assert((await cmd(owner,{type:'learn',i})).accepted,'learn '+i);
    const first=row(owner,owner.id),point={x:first.x+4,z:first.z};
    assert.equal(row(owner,owner.id).maxMp,100);
    assert((await cmd(owner,{type:'skill',i:1,p:point})).accepted);
    await until(()=>owner.actions.has('e')&&row(ally,owner.id)?.duke234?.charges===1,'E and charge update');
    assert(owner.snap.units.some(u=>u.kind==='spawn234'&&u.ownerId===owner.id));
    assert(!row(opponent,owner.id)&&!opponent.actions.has('e'),'no hidden team leakage');
    await delay(320);
    assert((await cmd(owner,{type:'skill',i:0,p:point})).accepted);
    await until(()=>owner.actions.has('q')&&ally.actions.has('q'),'fog event');
    assert(!(await cmd(owner,{type:'skill',i:2,p:point})).accepted);
    owner.controller.abort();await owner.done;
    const rejoined=await listen(ownerInfo);
    await until(()=>row(rejoined,owner.id)?.duke234?.charges===1,'reconnect snapshot');
    assert(row(rejoined,owner.id).skillCd[0]>0);assert(row(rejoined,owner.id).duke234.nextIn>0);
    await until(()=>viewer.actions.has('q')&&viewer.actions.has('e'),'spectator');
    assert(!opponent.actions.has('e')&&!opponent.actions.has('q'));
    const delays=viewer.observations.map(v=>v.delay).filter(v=>v!=null);
    assert(delays.length&&Math.min(...delays)>=10000);
    assert(rejoined.full>0&&ally.delta>0);
    for(const s of sessions)assert(!s.error,s.error?.message);
    const result={task:'BOSS-234',passed:true,...files,kind:'localhost HTTP / SSE, grant level 6, three seats and one spectator',
      assertions:['Select and learn','E charge, spawn ownership and Q event','Hidden from opponent','Cooldown on reconnect','Delayed Q and E spectator events'],
      full:rejoined.full,delta:ally.delta,minDelay:Math.min(...delays),testSHA256:hashFile(__filename)};
    fs.writeFileSync(out,JSON.stringify(result,null,2)+'\n');console.log(result);

  }finally{clearInterval(heartbeat);for(const c of sessions)c.controller.abort();host.kill();await Promise.allSettled(sessions.map(c=>c.done));}
}
run().catch(e=>{console.error(e);process.exitCode=1;});
