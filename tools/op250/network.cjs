'use strict';
// OP250-05. Launch an isolated loopback server, then consume full and differential SSE frames with this client's own merger.
const fs=require('node:fs'),path=require('node:path'),net=require('node:net'),cp=require('node:child_process'),assert=require('node:assert/strict');
const W=require('../workflow.cjs'),root=path.resolve(__dirname,'../..');
process.chdir(root);
const tag=process.argv[2];assert(/^b[1-9][0-9]*$/.test(tag));
const candidate=JSON.parse(fs.readFileSync('.local/op250/'+tag+'.json','utf8')),ctx=W.context(root,candidate),cfg=ctx.meta;
const game=path.resolve(cfg.game),output=path.resolve('reports/op250/'+tag+'/network.json');
const delay=ms=>new Promise(ok=>setTimeout(ok,ms));
async function until(fn,label,timeout=28000){const end=Date.now()+timeout;do{if(await fn())return;await delay(40);}while(Date.now()<end);throw Error('Timeout: '+label);}
async function run(){
  const files={runtimeSHA256:W.fileHash(path.join(game,'assets',cfg.runtime)),coreSHA256:W.fileHash(path.join(game,'lan-core.cjs')),
    configSHA256:W.fileHash(path.join(game,'lan-config.json')),serverSHA256:W.fileHash(path.join(game,'lan-server.cjs')),sourceSHA256:W.fileHash(candidate.source)};
  for(const k of ['runtimeSHA256','coreSHA256','configSHA256'])assert.equal(files[k],cfg[k]);
  assert.equal(files.serverSHA256,cfg.roots['lan-server.cjs'].sha256);
  const runtime=fs.readFileSync(path.join(game,'assets',cfg.runtime),'utf8');
  const begin=runtime.indexOf('function lanDiff41('),end=runtime.indexOf('function lanSyncNet41(',begin);
  assert(begin>=0&&end>begin);
  const mergeSource=runtime.slice(begin,end)+';return lanDiff41';
  fs.mkdirSync(path.dirname(output),{recursive:true});
  const work=fs.mkdtempSync(path.resolve('.local/op250/network-'+tag+'-'));
  const portProbe=net.createServer();
  await new Promise(ok=>portProbe.listen(0,'127.0.0.1',ok));
  const port=portProbe.address().port;
  await new Promise(ok=>portProbe.close(ok));
  const base='http://127.0.0.1:'+port,env={...process.env,ARK_BIND_HOST:'127.0.0.1',ARK_PUBLIC_MODE:'0',ARK_OPEN_BROWSER:'0',ARK_LAN_LOG:path.join(work,'server.log')};
  for(const k of ['REPLAY','BALANCE_SETTINGS','UI_SETTINGS','MAP_STUDIO'])env['ARK_'+k+'_DIR']=path.join(work,k);
  const host=cp.spawn(process.execPath,[path.join(game,'lan-server.cjs'),'--port',String(port)],{cwd:game,env,windowsHide:true,stdio:'ignore'}),sessions=[];
  let heartbeat;
  async function api(action,body,session,expected=200){
    const r=await fetch(base+'/api/'+action,{method:'POST',headers:{Origin:base,'Content-Type':'application/json','x-ark-client-capabilities':cfg.capability,...(session?{Authorization:'Bearer '+session.token}:{})},body:JSON.stringify(body)});
    const data=await r.json();assert.equal(r.status,expected,action+' '+JSON.stringify(data).slice(0,300));return data;
  }
  const names=['qiubai','hellagur','chongyue','crownslayer'];
  async function listen(info,spectator=false){
    const c={...info,spectator,controller:new AbortController(),full:0,delta:0,actions:new Set(),delays:[],shown:new Set()},merge=new Function('LAN',mergeSource)({acc41:null});
    sessions.push(c);
    const endpoint=spectator?'spectator-stream':'events';
    const stream=await fetch(base+'/api/'+endpoint+'?token='+encodeURIComponent(c.token)+'&cap202='+encodeURIComponent(cfg.capability),{signal:c.controller.signal});assert(stream.ok);
    c.done=(async()=>{let buf='';const decoder=new TextDecoder();
      for await(const chunk of stream.body){buf+=decoder.decode(chunk,{stream:true});let boundary;
        while((boundary=buf.indexOf('\n\n'))>=0){const packet=buf.slice(0,boundary);buf=buf.slice(boundary+2);
          for(const line of packet.split('\n').filter(l=>l.startsWith('data:'))){const v=JSON.parse(line.slice(5));
            if(v.room)c.room=v.room;if(!v.snapshot)continue;
            if(v.delta){c.delta++;c.snap=merge(c.snap,v.snapshot);}else{c.full++;c.snap=v.snapshot;}
            for(const u of c.snap.units)if(u.kind==='hero'&&names.includes(u.hero))c.shown.add(u.hero);
            for(const ev of c.snap.events||[])if(ev.op250)c.actions.add(ev.op250);
            if(spectator&&v.sourceTime)c.delays.push(v.serverTime-v.sourceTime);
          }
        }
      }
    })().catch(e=>{if(!c.controller.signal.aborted)c.error=e;});return c;
  }
  const row=(c,id=c.id)=>c.snap?.units.find(u=>u.id===id),cmd=(c,data)=>api('command',data,c);
  try{
    await until(async()=>{try{return(await fetch(base+'/api/status')).ok;}catch{return false;}},'start server');
    const status=await(await fetch(base+'/api/status')).json(),cap=await(await fetch(base+'/api/capabilities')).json();
    assert.equal(status.build,cfg.build);assert.equal(cap.capability,cfg.capability);
    const map=status.maps.find(m=>m.teamSize===5);
    const infos=[await api('create',{hero:names[0],name:'测试1',team:'A',mapId:map.id,fillAI:false,bpEnabled:false,dev:true,d41:true})];
    const code=infos[0].room.code;
    for(let i=1;i<names.length;i++)infos.push(await api('join',{code,name:'测试'+(i+1),hero:names[i],team:i<2?'A':'E',d41:true}));
    const players=await Promise.all(infos.map(info=>listen(info)));
    const [owner,moon,fist,smoke]=players;
    const specInfo=await api('spectate',{code,name:'观战'}),viewer=await listen(specInfo,true);
    assert.equal(specInfo.delaySeconds,10);await api('command',{type:'learn',i:0},viewer,403);
    heartbeat=setInterval(()=>{for(const c of sessions)if(!c.controller.signal.aborted)api('heartbeat',{},c).catch(()=>{});},2200);
    for(const c of players)await api('ready',{ready:true},c);
    const config=await api('config',{},owner);
    for(const h of names)assert.equal(config.heroes[h].skills.length,3);
    await api('start',{},owner);for(const c of players)await api('loaded',{progress:100},c);
    await until(()=>players.every((c,i)=>c.room.phase==='playing'&&row(c)?.hero===names[i]),'ready/loaded');
    for(const c of players){
      const u=row(c);assert.deepEqual(u.skillLv,[0,0,0]);assert(!(await cmd(c,{type:'skill',i:0,p:{x:u.x,z:u.z}})).accepted);
      assert(!(await cmd(c,{type:'skill',i:40,p:{x:u.x,z:u.z}})).accepted);
      assert((await cmd(c,{type:'dev',level:6})).accepted,'sandbox level grant');
      for(const i of [0,1,2])assert((await cmd(c,{type:'learn',i})).accepted,'learn '+i);
    }
    await until(()=>players.every(c=>row(c).skillLv.join()==='1,1,1'),'levels');
    assert.equal(row(fist).op250.extraLv,2);assert.equal(row(smoke).op250.extraLv,2);
    assert(!(await cmd(owner,{type:'skill',i:4})).accepted);
    assert((await cmd(fist,{type:'skill',i:4})).accepted);
    await until(()=>row(fist).op250.empower&&row(smoke,fist.id).op250.empower,'power selection delta');
    const keys=['qiubaiQ','hellagurE','chongyueE','crownslayerQ'];
    for(const [index,c] of players.entries()){
      const u=row(c),p={x:u.x+3,z:u.z+3};
      const cast=await cmd(c,{type:'skill',i:[0,1,3,0][index],p});
      assert(cast.accepted,keys[index]+JSON.stringify(cast));
    }
    await until(()=>players.every((c,i)=>c.actions.has(keys[i])&&players[i^1].actions.has(keys[i])),'owner and ally events');
    assert.equal(row(owner,moon.id).op250.charges,1);
    for(const c of players)c.controller.abort();
    await Promise.all(players.map(c=>c.done));
    const resumed=await Promise.all(infos.map(info=>listen(info)));
    await until(()=>resumed.every(c=>row(c)?.op250),'reconnect full state');
    assert(row(resumed[0]).skillCd[0]>0);
    assert(row(resumed[1]).op250.chargeCd>0);
    assert(row(resumed[2]).op250.activeE>0);
    assert(row(resumed[3]).op250.activeQ>0);
    await until(()=>keys.every(k=>viewer.actions.has(k)),'spectator actions');
    assert(viewer.delays.length&&Math.min(...viewer.delays)>=10000);
    const checks=[];
    for(const [i,c] of players.entries()){
      const t=resumed[i];
      assert(c.delta>0&&t.full>0&&t.delta>0,names[i]+' full/delta');
      for(const [j,name] of names.entries())if((j<2)!==(i<2))for(const x of [c,t]){
        assert(!x.actions.has(keys[j])&&!x.shown.has(name),'hidden opponent '+name);
      }
      checks.push({hero:names[i],command:keys[i],full:c.full,delta:c.delta,reconnectFull:t.full,reconnectDelta:t.delta,ally:true,opponentHidden:true,observer:true});
    }
    for(const s of sessions)assert(!s.error,s.error?.message);
    const result={task:'OP250-05',passed:true,...files,kind:'Loopback HTTP/SSE, localhost sandbox level 6, 2v2 at spawn, unmodified candidate server and client lanDiff41',
      checks,observerReadOnly:true,minSpectatorDelayMs:Math.min(...viewer.delays),testSHA256:W.fileHash(__filename)};
    fs.writeFileSync(output,JSON.stringify(result,null,2)+'\n');console.log(result);
  }finally{clearInterval(heartbeat);for(const c of sessions)c.controller.abort();host.kill();await Promise.allSettled(sessions.map(c=>c.done));}
}
run().catch(e=>{console.error(e);process.exitCode=1;});
