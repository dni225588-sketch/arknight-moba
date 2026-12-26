'use strict';
// HEX-006: actual authenticated public-mode HTTP/SSE lifecycle on a private
// loopback server. No user game, cloud service or Match state is modified.
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),net=require('node:net'),cp=require('node:child_process'),assert=require('node:assert/strict');
const W=require('./workflow.cjs'),root=path.resolve(__dirname,'..'),args={};
for(const a of process.argv.slice(2)){const m=/^--(game|source|out|port)=(.+)$/.exec(a);assert(m&&!args[m[1]],'Use unique --game --source --out --port');args[m[1]]=m[2];}
for(const n of ['game','source','out','port'])assert(args[n],'Explicit '+n+' required');
assert.equal(Number(process.versions.node.split('.')[0]),22,'Fixed Node22 required');
const game=path.resolve(root,args.game),source=path.resolve(root,args.source),out=path.resolve(root,args.out),port=Number(args.port),origin='http://127.0.0.1:'+port;
assert(Number.isInteger(port)&&port>=1024&&port<=65535);assert(!fs.existsSync(out),'Fresh evidence directory required');assert(path.relative(root,out).startsWith('reports'+path.sep),'Reports directory required');
const meta=JSON.parse(fs.readFileSync(source,'utf8')),rel=p=>path.relative(root,p).replaceAll('\\','/'),wait=ms=>new Promise(r=>setTimeout(r,ms));
for(const[n,m]of Object.entries(meta.roots))assert.equal(W.fileHash(path.join(game,n)),m.sha256,'Candidate root differs: '+n);
assert.equal(W.fileHash(path.join(game,'assets',meta.runtime)),meta.runtimeSHA256);fs.mkdirSync(out,{recursive:true});
const report={schema:1,id:'HEX-006',kind:'actual public-mode loopback HTTP/SSE integration',passed:false,createdAt:new Date().toISOString(),source:{path:rel(source),sha256:W.fileHash(source)},runtimeSHA256:meta.runtimeSHA256,fingerprint:W.fingerprint(meta),harnessSHA256:W.fileHash(__filename),publicMode:true,command:'hexSelect206/hexActive206',checks:[],clients:[],errors:[],limitations:['Two synthetic authenticated teammate clients and one read-only delayed spectator on the actual candidate server.','No WAN, cloud deployment, stress/capacity, renderer, physical Android or visual claim.','Tokens are ephemeral test credentials and are omitted from this report.','This test uses normal public HTTP endpoints and snapshots; it does not access or edit in-process Match objects.']};
let child,heartbeat,host,friend,spectator,capability=meta.capability;
const channels=[];
function check(name,value,detail){assert(value,name+(detail?' '+JSON.stringify(detail):''));report.checks.push({name,passed:true,...(detail?{detail}:{})});}
async function until(label,fn,ms=6000){const end=Date.now()+ms;let value;while(Date.now()<end){value=await fn();if(value)return value;await wait(50);}throw Error('Timeout: '+label);}
async function post(action,body={},token,expected=200){const r=await fetch(origin+'/api/'+action,{method:'POST',headers:{'content-type':'application/json','x-ark-client-capabilities':capability,...(token?{authorization:'Bearer '+token}:{})},body:JSON.stringify(body),signal:AbortSignal.timeout(6000)}),data=await r.json();assert.equal(r.status,expected,'HTTP '+action+': '+JSON.stringify(data));return data;}
function slim(u){return{id:u.id,hero:u.hero,team:u.team,alive:u.alive,mp:u.mp,skillLv:u.skillLv,skillCd:u.skillCd,points:u.points,x:u.x,z:u.z,hex206:u.hex206?{selected:u.hex206.selected,selectionCount:u.hex206.selectionCount}:null};}
function stream(endpoint,token,label){
 const state={label,latest:null,room:null,rows:[],packets:0,full:0,delta:0,errors:[],ready:false,closed:false};channels.push(state);let buffer='',req;
 const opened=new Promise((resolve,reject)=>{
  req=http.get(origin+'/api/'+endpoint+'?token='+encodeURIComponent(token)+'&cap202='+encodeURIComponent(capability),res=>{
   if(res.statusCode!==200){res.resume();reject(Error('SSE '+label+' HTTP '+res.statusCode));return;}state.ready=true;resolve(state);
   res.setEncoding('utf8');res.on('data',chunk=>{try{buffer+=chunk;assert(buffer.length<2*1024*1024,'Oversized unframed SSE buffer');let split;while((split=buffer.indexOf('\n\n'))>=0){const event=buffer.slice(0,split);buffer=buffer.slice(split+2);const data=event.split('\n').filter(l=>l.startsWith('data:')).map(l=>l.slice(5).trim()).join('\n');if(!data)continue;const packet=JSON.parse(data);state.packets++;if(packet.room)state.room=packet.room;
     const snapshot=packet.snapshot;if(snapshot){if(packet.delta&&state.latest){const map=new Map(state.latest.units.map(u=>[u.id,u]));for(const id of snapshot.removed||[])map.delete(id);for(const u of snapshot.units||[])map.set(u.id,{...map.get(u.id),...u});state.latest={...state.latest,...snapshot,units:[...map.values()]};state.delta++;}else{state.latest=structuredClone(snapshot);state.full++;}}
     const row={at:Date.now(),state:packet.state||state.room?.phase,delayed:!!packet.delayed,sourceTime:packet.sourceTime,serverTime:packet.serverTime,delta:!!packet.delta,time:state.latest?.time,clearedIds:(snapshot?.units||[]).filter(u=>Object.hasOwn(u,'emote001')&&u.emote001===null).map(u=>u.id),heroes:(state.latest?.units||[]).filter(u=>u.kind==='hero').map(slim)};state.rows.push(row);if(state.rows.length>1000)state.rows.shift();
    }}catch(e){state.errors.push(String(e));}});
   res.on('error',e=>{if(!state.closed)state.errors.push(String(e));});
  });req.on('error',e=>{if(!state.closed){state.errors.push(String(e));reject(e);}});
 });
 state.close=()=>{state.closed=true;req?.destroy();};return opened;
}
async function freePort(){await new Promise((resolve,reject)=>{const s=net.createServer();s.once('error',reject);s.listen(port,'127.0.0.1',()=>s.close(resolve));});}
async function main(){
 await freePort();child=cp.spawn(process.execPath,[path.join(game,'lan-server.cjs'),'--port',String(port)],{cwd:game,windowsHide:true,stdio:'ignore',env:{...process.env,ARK_PUBLIC_MODE:'1',ARK_BIND_HOST:'127.0.0.1',ARK_OPEN_BROWSER:'0',ARK_MANAGED_HOST:'0',ARK_LAN_LOG:path.join(out,'server.log'),ARK_BALANCE_SETTINGS_DIR:path.join(out,'balance'),ARK_UI_SETTINGS_DIR:path.join(out,'ui'),ARK_MAP_STUDIO_DIR:path.join(out,'maps'),ARK_REPLAY_DIR:path.join(out,'replays')}});
 await until('owned server ready',async()=>{if(child.exitCode!==null)throw Error('Owned server exited');try{return(await fetch(origin+'/api/status',{signal:AbortSignal.timeout(1000)})).status===200;}catch{return false;}},15000);
 const caps=await(await fetch(origin+'/api/capabilities')).json();check('served capability equals actual candidate',caps.capability===capability);
 host=await post('create',{name:'海克斯甲',hero:'typhon',team:'A',fillAI:true,bpEnabled:false,d41:true,roomName:'HEX-006联机验收',hexMode206:false});
 check('standard room defaults false',host.room.hexMode206===false);
 const mode=await post('options',{hexMode206:true},host.token);check('host sets hex mode before match',mode.room?.hexMode206===true);
 friend=await post('join',{name:'海克斯乙',hero:'chen',team:'E',code:host.room.code,d41:true});
 check('joining player sees room mode',friend.room.hexMode206===true);
 const a=await stream('events',host.token,'host'),b=await stream('events',friend.token,'opponent');
 spectator=await post('spectate',{name:'只读观战',code:host.room.code});const watch=await stream('spectator-stream',spectator.token,'delayed-spectator');
 check('spectator retains read-only delay',spectator.role==='spectator'&&spectator.delaySeconds===10);
 heartbeat=setInterval(()=>{for(const p of [host,friend])post('heartbeat',{},p.token).catch(e=>report.errors.push(String(e)));post('spectator-heartbeat',{},spectator.token).catch(e=>report.errors.push(String(e)));},2000);
 await post('ready',{ready:true},host.token);await post('ready',{ready:true},friend.token);await post('start',{},host.token);
 const early=await post('command',{type:'hexSelect206',round:0,token:'invalid',cardId:'UC04'},host.token);check('selection denied during loading',early.accepted===false);
 await post('loaded',{progress:100},host.token);await post('loaded',{progress:100},friend.token);
 await until('playing',async()=>{const r=await post('heartbeat',{},host.token);return r.room?.phase==='playing';},20000);
 await until('host receives actual core offer',()=>a.latest?.hex206?.enabled&&a.latest?.units.find(u=>u.id===host.id)?.hex206?.offer,8000);
 const own=()=>a.latest.units.find(u=>u.id===host.id),other=()=>b.latest?.units.find(u=>u.id===host.id);
 const offer=structuredClone(own().hex206.offer);
 check('first authoritative offer three unique cards',offer.cards.length===3&&new Set(offer.cards).size===3&&offer.round===0);
 const enemyView=other();check('opponent cannot read host offer',!enemyView?.hex206?.offer);
 const invalid=await post('command',{type:'hexSelect206',round:offer.round,token:'forged',cardId:offer.cards[0]},host.token);check('forged offer rejected',invalid.accepted===false);
 const impersonate=await post('command',{type:'hexSelect206',round:offer.round,token:offer.token,cardId:offer.cards[0],playerId:host.id},friend.token);check('opponent cannot spend host offer',impersonate.accepted===false);
 const select=await post('command',{type:'hexSelect206',round:offer.round,token:offer.token,cardId:offer.cards[0]},host.token);check('public whitelist permits valid owned selection',select.accepted===true);
 await until('selection delivered in actual deltas',()=>own()?.hex206?.selected?.includes(offer.cards[0])&&a.delta>0,8000);
 check('one opportunity consumed and offer cleared',own().hex206.selectionCount===1&&!own().hex206.offer);
 const duplicate=await post('command',{type:'hexSelect206',round:offer.round,token:offer.token,cardId:offer.cards[0]},host.token);check('same selection replay rejected',duplicate.accepted===false);
 const active=await post('command',{type:'hexActive206',cardId:'NOT_OWNED',x:0,z:0},host.token);check('unowned extra skill rejected',active.accepted===false);
 const denied=await post('command',{type:'hexSelect206',round:0,token:offer.token,cardId:offer.cards[0]},spectator.token,403);check('spectator cannot select',typeof denied.error==='string');
 const friendOwn=b.latest.units.find(u=>u.id===friend.id),fo=structuredClone(friendOwn.hex206.offer);
 const friendSelect=await post('command',{type:'hexSelect206',round:fo.round,token:fo.token,cardId:fo.cards[0]},friend.token);check('opponent has independent own offer',friendSelect.accepted===true);
 a.close();const re=await stream('events',host.token,'host-reconnected');await until('reconnect gets full selected state',()=>re.full>0&&re.latest?.units.find(u=>u.id===host.id)?.hex206?.selected?.includes(offer.cards[0]),8000);
 const row=re.latest.units.find(u=>u.id===host.id);check('reconnect preserves selection and used count',row.hex206.selectionCount===1&&!row.hex206.offer);
 await until('delayed watcher receives selected card',()=>watch.rows.some(r=>r.delayed&&r.heroes.some(u=>u.id===host.id&&u.hex206?.selected?.includes(offer.cards[0]))),18000);
 const delayed=watch.rows.find(r=>r.delayed&&r.heroes.some(u=>u.id===host.id&&u.hex206?.selected?.includes(offer.cards[0])));
 check('spectator receives delayed actual hex snapshot',delayed.serverTime-delayed.sourceTime>=9500,{observedDelayMs:delayed.serverTime-delayed.sourceTime});
 check('both live clients use incremental snapshots',a.delta>0&&b.delta>0);
 check('top-level mode survives incremental accumulator',re.latest.hex206.enabled===true&&b.latest.hex206.enabled===true);
 const emote=await post('command',{type:'emote001',id:0},host.token);check('existing emote command still works in hex match',emote.accepted===true);
 for(const st of channels){assert.deepEqual(st.errors,[]);report.clients.push({label:st.label,packets:st.packets,full:st.full,delta:st.delta,rows:st.rows});}
 assert.deepEqual(report.errors,[]);report.passed=true;
}
main().catch(e=>{report.error=e.stack;report.passed=false;process.exitCode=1;console.error(e.stack);}).finally(async()=>{clearInterval(heartbeat);for(const s of channels)s.close();if(host)await post('leave',{},host.token).catch(()=>{});if(friend)await post('leave',{},friend.token).catch(()=>{});if(spectator)await post('spectator-leave',{},spectator.token).catch(()=>{});if(child&&child.exitCode===null){child.kill();await Promise.race([new Promise(r=>child.once('exit',r)),wait(3000)]);}report.ownedServerStopped=!child||child.exitCode!==null||!!child.signalCode;report.productSourceUnchanged=W.fileHash(path.join(game,'assets',meta.runtime))===meta.runtimeSHA256&&Object.entries(meta.roots).every(([n,m])=>W.fileHash(path.join(game,n))===m.sha256);if(!report.ownedServerStopped||!report.productSourceUnchanged)report.passed=false;if(!report.passed)process.exitCode=1;if(!report.clients.length)for(const st of channels)report.clients.push({label:st.label,packets:st.packets,full:st.full,delta:st.delta,errors:st.errors,rows:st.rows});report.finishedAt=new Date().toISOString();fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify({passed:report.passed,checks:report.checks.length,out:rel(out),error:report.error}));});