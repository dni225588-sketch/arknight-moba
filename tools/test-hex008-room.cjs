'use strict';

const assert = require('node:assert/strict');
const cp = require('node:child_process');
const crypto = require('node:crypto');
const fs = require('node:fs');
const http = require('node:http');
const net = require('node:net');
const path = require('node:path');
const {setTimeout: delay} = require('node:timers/promises');

const root = path.resolve(__dirname,'..');
const arg = process.argv.find(a=>a.startsWith('--game='))?.slice(7);
if(!arg) throw new Error('Specify a candidate using --game=<directory>');
const game = path.resolve(root,arg);
const reportDir=process.argv.find(a=>a.startsWith('--report-dir='))?.slice(13)||'reports/hex008';
const out = path.join(root,reportDir);
const scratch = path.join(out,'room-runtime');
fs.mkdirSync(scratch,{recursive:true});
const sha = b=>crypto.createHash('sha256').update(b).digest('hex');
const digest=name=>sha(fs.readFileSync(path.join(game,name)));
const runtime=fs.readFileSync(path.join(game,'moba_single.html'),'utf8').match(/data-runtime-05="([^"]+)"/)[1];
const source = {game:arg,server:digest('lan-server.cjs'),core:digest('lan-core.cjs'),config:digest('lan-config.json'),runtime:digest(runtime)};
const capability='hex206-v1-'+source.core.slice(0,16)+'-'+source.config.slice(0,16);
const old=JSON.parse(fs.readFileSync(path.join(game,'lan-config.json'))).version==='2.0.7'
  ? require('../docs/releases/HEX-008-b1-source.json').capability
  : require('../docs/releases/MAP-ART-001-b4-source.json').capability;
assert.notEqual(old,capability);
async function availablePort(){
  const socket=net.createServer();
  await new Promise((resolve,reject)=>{socket.once('error',reject);socket.listen(0,'127.0.0.1',resolve);});
  const port=socket.address().port;
  await new Promise(r=>socket.close(r));
  return [19773,19774].includes(port)?availablePort():port;
}
async function until(test,description,timeout=15000){
  const end=Date.now()+timeout;
  do {const result=await test();if(result)return result;await delay(50);} while(Date.now()<end);
  throw Error('Timed out: '+description);
}
function openStream(base,player){
  const s={frames:0,own:null,phase:null,offer:null,selected:[],privateLeak:false,closed:false};
  const url=new URL('/api/events',base);
  url.searchParams.set('cap202',capability);url.searchParams.set('token',player.token);
  s.opened=new Promise((resolve,reject)=>{
    const req=http.get(url,res=>{
      if(res.statusCode!==200){res.resume();reject(Error('SSE '+res.statusCode));return;}
      let buffer='';res.setEncoding('utf8');
      res.on('data',chunk=>{
        try{
          buffer+=chunk;
          for(let split;(split=buffer.indexOf('\n\n'))>=0;){
            const frame=buffer.slice(0,split);buffer=buffer.slice(split+2);
            const line=frame.split('\n').find(l=>l.startsWith('data: '));if(!line)continue;
            const packet=JSON.parse(line.slice(6));
            if(packet.room?.phase)s.phase=packet.room.phase;
            if(!packet.snapshot)continue;
            s.frames++;
            if(packet.snapshot.hex206?.enabled)s.hexMode=true;
            for(const row of packet.snapshot.units||[]){
              if(row.team!==player.team&&row.hex206?.offer)s.privateLeak=true;
              if(row.id!==player.id||!row.hex206)continue;
              s.own=row.id;
              if(row.hex206.offer)s.offer=row.hex206.offer;
              if(Array.isArray(row.hex206.selected))s.selected=row.hex206.selected;
            }
          }
        } catch(err){s.error=err;}
      });
      res.on('error',err=>{if(!s.closed)s.error=err;});resolve();
    });
    s.close=()=>{s.closed=true;req.destroy();};
    req.on('error',err=>{if(!s.closed){s.error=err;reject(err);}});
  });
  return s;
}
async function main(){
  const port=await availablePort(), base='http://127.0.0.1:'+port;
  const child=cp.spawn(process.execPath,[path.join(game,'lan-server.cjs'),'--port',String(port)],{cwd:game,windowsHide:true,stdio:'ignore',env:{...process.env,ARK_BIND_HOST:'127.0.0.1',ARK_PUBLIC_MODE:'1',ARK_MANAGED_HOST:'0',ARK_OPEN_BROWSER:'0',ARK_LAN_LOG:path.join(scratch,'server.log'),ARK_BALANCE_SETTINGS_DIR:path.join(scratch,'balance'),ARK_UI_SETTINGS_DIR:path.join(scratch,'ui'),ARK_MAP_STUDIO_DIR:path.join(scratch,'maps'),ARK_REPLAY_DIR:path.join(scratch,'replays')}});
  const streams=[],clients=[];
  const report={source,scope:'Two independently authenticated HTTP/SSE game-protocol clients and real unmodified candidate LAN service on loopback. No browser rendering or WAN.',capability,port,checks:{},passed:false};
  async function request(action,body,token,version=capability){
    const r=await fetch(base+'/api/'+action,{method:'POST',headers:{'Content-Type':'application/json','x-ark-client-capabilities':version,...(token?{authorization:'Bearer '+token}:{})},body:JSON.stringify(body),signal:AbortSignal.timeout(5000)});
    return {status:r.status,body:await r.json()};
  }
  async function post(action,body,client){const r=await request(action,body,client?.token);assert.equal(r.status,200,action+' '+JSON.stringify(r.body));return r.body;}
  try{
    const publicCap=await until(async()=>{
      if(child.exitCode!==null)throw Error('service exited '+child.exitCode);
      try{const r=await fetch(base+'/api/capabilities',{signal:AbortSignal.timeout(500)});return r.ok?await r.json():null;}catch{return null;}
    },'server startup');
    assert.equal(publicCap.capability,capability);report.checks.capabilityMatched=true;
    const host=await post('create',{name:'联机验收甲',hero:'typhon',team:'A',roomName:'海克斯验收',hexMode206:true,fillAI:false,bpEnabled:false});
    host.team='A';clients.push(host);
    const join={code:host.room.code,name:'联机验收乙',hero:'chen',team:'E'};
    const incompatible=await request('join',join,null,old);
    assert.equal(incompatible.status,409);assert.equal(incompatible.body.code,'CLIENT_CAPABILITY_REQUIRED');assert(incompatible.body.requiredCapabilities.includes(capability));
    report.checks.previousVersion={status:incompatible.status,code:incompatible.body.code};
    const guest=await post('join',join);guest.team='E';clients.push(guest);
    assert.notEqual(host.token,guest.token);assert.notEqual(host.id,guest.id);
    assert.equal(guest.room.players.length,2);assert.equal(guest.room.hexMode206,true);
    report.checks.twoSeats=guest.room.players.map(p=>({team:p.team,hero:p.hero}));
    for(const p of clients){const s=openStream(base,p);streams.push(s);await s.opened;}
    for(const p of clients)await post('ready',{ready:true},p);
    await post('start',{},host);
    for(const stage of [25,70,100])for(const p of clients)await post('loaded',{progress:stage},p);
    await until(()=>{for(const s of streams)if(s.error)throw s.error;return streams.every(s=>s.phase==='playing'&&s.hexMode&&s.offer?.cards?.length===3);},'both playing with three choices');
    assert(streams.every(s=>!s.privateLeak&&s.offer.round===0));
    assert.notEqual(streams[0].offer.token,streams[1].offer.token);
    const choices=[];
    for(const [i,p] of clients.entries()){
      const {round,token,cards}=streams[i].offer;
      const cardId=cards[0];
      const chosen={type:'hexSelect206',round,token,cardId};
      const response=await post('command',chosen,p);
      assert.equal(response.accepted,true,'server did not accept choice');
      const duplicate=await post('command',chosen,p);
      assert.equal(duplicate.accepted,false,'same opportunity was accepted twice');
      choices.push({team:p.team,round:round+1,offered:cards,chosen:cardId,duplicateRejected:true});
    }
    await until(()=>{for(const s of streams)if(s.error)throw s.error;return streams.every((s,i)=>s.selected.length===1&&s.selected[0]===choices[i].chosen);},'broadcast authoritative selection');
    assert(streams.every(s=>!s.privateLeak));
    report.checks.firstRound=choices;
    report.checks.selectedVisibleOnOwnConnection=true;
    report.checks.opponentOfferKeptPrivate=true;
    report.checks.streams=streams.map(s=>({frames:s.frames,phase:s.phase}));
    report.passed=true;
  }catch(error){report.error=error.stack;process.exitCode=1;}
  finally{
    for(const s of streams)s.close?.();
    if(child.exitCode===null){
      const exit=new Promise(resolve=>child.once('exit',resolve));child.kill();await exit;
    }
    fs.writeFileSync(path.join(out,'room.json'),JSON.stringify(report,null,2)+'\n');
    console.log(JSON.stringify({passed:report.passed,checks:report.checks,error:report.error}));
  }
}
main().catch(err=>{console.error(err);process.exitCode=1;});
