'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),cp=require('node:child_process'),net=require('node:net');
const S=require('./trio209-state.cjs'),W=require('./workflow.cjs');
const option=key=>process.argv.find(a=>a.startsWith('--'+key+'='))?.slice(key.length+3);
const dev=process.argv.includes('--dev'), m=S.read(option('source')||(dev?'.local/trio209/dev-source.json':S.source));
const out=path.resolve(S.root,option('out')||path.join('reports/trio209',dev?'dev':'','network')),game=path.join(S.root,m.game);
fs.mkdirSync(out,{recursive:true});
const sleep=ms=>new Promise(done=>setTimeout(done,ms));
async function until(fn,msg){for(let i=0;i<200;i++){if(await fn())return;await sleep(100);}throw Error(msg);}
async function run(){
  const server=net.createServer();await new Promise(done=>server.listen(0,'127.0.0.1',done));const port=server.address().port;await new Promise(done=>server.close(done));
  const base='http://127.0.0.1:'+port, env={...process.env,ARK_BIND_HOST:'127.0.0.1',ARK_PUBLIC_MODE:'0',ARK_OPEN_BROWSER:'0',ARK_LAN_LOG:path.join(out,'server.log')};
  for(const k of ['REPLAY','BALANCE_SETTINGS','UI_SETTINGS','MAP_STUDIO'])env['ARK_'+k+'_DIR']=path.join(out,k);
  const host=cp.spawn(process.execPath,[path.join(game,'lan-server.cjs'),'--port',String(port)],{env,windowsHide:true,stdio:'ignore'}), clients=[],results=[];
  const text=fs.readFileSync(path.join(game,'assets',m.runtime),'utf8');
  const mergeSource=text.slice(text.indexOf('function lanDiff41('),text.indexOf('function lanSyncNet41('));
  async function api(action,body,peer){
    const r=await fetch(base+'/api/'+action,{method:'POST',headers:{Origin:base,'Content-Type':'application/json','x-ark-client-capabilities':m.capability,...(peer?{Authorization:'Bearer '+peer.token}:{})},body:JSON.stringify(body)});
    const j=await r.json();assert(r.ok,action+' '+JSON.stringify(j));return j;
  }
  async function connect(info){
    const c={...info,pending:new AbortController(),count:0};clients.push(c);
    const merge=new Function('LAN',mergeSource+';return lanDiff41')({acc41:null});
    const r=await fetch(base+'/api/events?token='+encodeURIComponent(c.token)+'&cap202='+encodeURIComponent(m.capability),{signal:c.pending.signal});assert(r.ok);
    c.read=(async()=>{let buf='';const decoder=new TextDecoder();for await(const chunk of r.body){
      buf+=decoder.decode(chunk,{stream:true});let i;
      while((i=buf.indexOf('\n\n'))>=0){const packet=buf.slice(0,i);buf=buf.slice(i+2);
        for(const line of packet.split('\n').filter(l=>l.startsWith('data:'))){const v=JSON.parse(line.slice(5));c.count++;if(v.room)c.room=v.room;if(v.snapshot)c.snapshot=v.delta?merge(c.snapshot,v.snapshot):v.snapshot;}}
    }})().catch(e=>{if(!c.pending.signal.aborted)console.error(e);});
    return c;
  }
  const self=c=>c.snapshot?.units.find(u=>u.id===c.id);
  let heartbeat;
  try{
    await until(async()=>{try{return (await fetch(base+'/api/status')).ok;}catch{return false;}},'Server start');
    const status=await(await fetch(base+'/api/status')).json(),map=status.maps.find(x=>x.teamSize===1);
    assert.equal(status.build,m.build);const cap=await(await fetch(base+'/api/capabilities')).json();assert.equal(cap.capability,m.capability);
    heartbeat=setInterval(()=>{for(const c of clients)if(!c.pending.signal.aborted)api('heartbeat',{},c).catch(()=>{});},2100);
    for(const [hero,peerHero,slot,usesPet] of [['ray','lee',0,true],['magallan','ray',1,true],['lee','magallan',0,false]]){
      const owner=await connect(await api('create',{name:'主测',hero,team:'A',mapId:map.id,fillAI:false,bpEnabled:false,dev:true,d41:true}));
      const peer=await connect(await api('join',{code:owner.room.code,name:'对照',hero:peerHero,team:'E',d41:true}));
      const cfg=await api('config',{},owner);for(const id of S.heroes)assert(cfg.heroes[id]?.skills.length===3,id);
      for(const c of [owner,peer])await api('ready',{ready:true},c);
      await api('start',{},owner);for(const c of [owner,peer])await api('loaded',{progress:100},c);
      await until(()=>self(owner)?.hero===hero&&self(peer)?.hero===peerHero&&owner.room.phase==='playing','Both selected operators enter '+hero);
      assert(self(owner).trio209 && self(peer).trio209);const command=data=>api('command',data,owner);
      assert((await command({type:'learn',i:slot})).accepted,'learn '+hero);
      const u=self(owner);const response=await command({type:'skill',i:slot,p:{x:u.x+1,z:u.z}});
      assert(response.accepted,'cast '+hero);
      if(usesPet){
        await until(()=>owner.snapshot.trioSummons209?.some(x=>x.owner===owner.id),'owner receives summon '+hero);
        assert.equal(peer.snapshot.trioSummons209.some(x=>x.owner===owner.id),false,'hidden summon leaked');
      }
      results.push({hero,peerHero,slot,castAccepted:true,ownState:true,ownerPackets:owner.count,peerPackets:peer.count,summonVisibleToOwner:usesPet,hiddenSummonChecked:usesPet});
      for(const c of [peer,owner]){await api('leave',{},c);c.pending.abort();}
    }
    fs.writeFileSync(path.join(out,'proof.json'),JSON.stringify({passed:true,kind:'real-http-sse-loopback',runtimeSHA256:m.runtimeSHA256,capability:m.capability,results},null,2)+'\n');console.log(results);
  }finally{clearInterval(heartbeat);for(const c of clients)c.pending.abort();await Promise.allSettled(clients.map(c=>c.read));host.kill();}
}
run().catch(e=>{console.error(e);process.exitCode=1;});
