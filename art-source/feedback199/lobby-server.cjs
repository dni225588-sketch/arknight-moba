'use strict';
const assert=require('node:assert/strict'),vm=require('node:vm');
const BEGIN='/* PUBLIC_LOBBY199_BEGIN */',END='/* PUBLIC_LOBBY199_END */';
function install(){
 const publicMode=process.env.ARK_PUBLIC_MODE==='1',num=(k,f,min,max)=>{const v=Number(process.env[k]);return Number.isFinite(v)&&v>=min&&v<=max?Math.trunc(v):f;};
 const limits={rooms:num('ARK_MAX_ROOMS',publicMode?4:16,1,16),spectatorsPerRoom:num('ARK_MAX_SPECTATORS',4,1,16),delaySeconds:10,snapshotHz:4,bufferBytesPerRoom:8*1024*1024,emptyRoomSeconds:num('ARK_EMPTY_ROOM_SECONDS',publicMode?120:600,60,3600)};
 const metadata=new WeakMap(),buffers=new WeakMap(),prepared=new WeakMap(),createdRooms=new WeakMap(),reservations=new WeakSet(),spectators=new Map(),buckets=new Map();let pendingCreates=0;
 const createdAt=Date.now(),denied=(message,status=403)=>{const e=new Error(message);e.statusCode=status;throw e;};
 const text=(v,f,max=32)=>{if(v==null||v==='')return f;if(typeof v!=='string'||v.length>max||/[<>\x00-\x1f]/.test(v))denied('房间名称格式不正确',400);return v.trim()||f;};
 const token=req=>req.headers.authorization?.replace(/^Bearer /,'')||new URL(req.url,'http://local').searchParams.get('token');
 const ip=req=>{const remote=req.socket.remoteAddress||'unknown';if(publicMode&&process.env.ARK_TRUST_PROXY==='1'&&['127.0.0.1','::1','::ffff:127.0.0.1'].includes(remote)){const real=req.headers['x-real-ip'];if(typeof real==='string'&&require('node:net').isIP(real))return real;}return remote;};
 function rate(req,kind,max){if(!publicMode)return;const key=ip(req)+'|'+kind,now=Date.now(),v=buckets.get(key);if(!v||now-v.at>=60000){buckets.set(key,{at:now,n:1});return;}if(++v.n>max)denied('操作过于频繁，请稍后重试',429);}
 function pass(value){if(value==null||value==='')return null;if(typeof value!=='string'||value.length>128)denied('房间密码格式不正确',400);return value;}
 const derive=(p,salt)=>new Promise((resolve,reject)=>crypto.scrypt(p,salt,32,(e,key)=>e?reject(e):resolve(key)));
 async function password(value){const p=pass(value);if(p===null)return null;const salt=crypto.randomBytes(16),key=await derive(p,salt);return{salt,key};}
 async function authorize(r,value){const entry=metadata.get(r)?.password;if(!entry)return;const p=pass(value);if(p===null)denied('房间密码不正确');const key=await derive(p,entry.salt);if(!crypto.timingSafeEqual(entry.key,key))denied('房间密码不正确');}
 const viewers=r=>[...spectators.values()].filter(s=>s.r===r&&Date.now()-s.seen<45000).length;
 function meta(r){const v=metadata.get(r);return{name:v?.name||'房间 '+r.code,visibility:v?.visibility||'public',passwordProtected:!!v?.password,spectators:viewers(r),spectatorDelaySeconds:limits.delaySeconds};}
 function listRoom(r){const info=meta(r),players=r.players.map(p=>({id:p.id,name:p.name,hero:p.hero,team:p.team,ready:!!p.ready,connected:Date.now()-p.seen<15000}));return{...info,code:r.code,mapId:r.mapId,mapName:config.maps17[r.mapId]?.map.name||'',phase:r.match?.result?'ended':r.phase||'waiting',started:!!r.match,count:players.length,players,capacity:roomTeamSize149h(r)*2,onlinePlayers:players.filter(p=>p.connected).length,updatedAt:Date.now(),latencyMs:null};}
 function lobby(){const list=[...rooms.values()].filter(r=>meta(r).visibility==='public').map(listRoom);return{rooms:list,publicMode,limits:{...limits},serverTime:Date.now(),stats:{rooms:rooms.size,publicRooms:list.length,onlinePlayers:[...rooms.values()].reduce((n,r)=>n+r.players.filter(p=>Date.now()-p.seen<15000).length,0),spectators:spectators.size,spectatorBufferBytes:[...rooms.values()].reduce((n,r)=>n+(buffers.get(r)?.bytes||0),0),spectatorBufferFrames:[...rooms.values()].reduce((n,r)=>n+(buffers.get(r)?.frames.length||0),0),uptimeSeconds:Math.floor((Date.now()-createdAt)/1000)}};}
 function abort(req){if(reservations.has(req)){reservations.delete(req);pendingCreates--;}const r=createdRooms.get(req);if(r&&!r.players.length&&rooms.get(r.code)===r)rooms.delete(r.code);createdRooms.delete(req);}
 async function guard(req,action,b){
  if(!b||typeof b!=='object'||Array.isArray(b))denied('请求格式不正确',400);
  if(publicMode){
   if(action==='balance149k'||['admin','training','editor','debug','dev'].includes(action))denied('公网房间不提供调试或管理写入');
   if((action==='create'||action==='options')&&b.dev===true)denied('公网房间不能开启沙盒');
   if(action==='command'&&(!['move','moveTo','attack','skill','learn','buy','sell','recall','recallCancel','heal','summon','item160','cost','buyHarvester','beacon1512','autoEquip171','customBuild171','costAi159G','evolveLogos195'].includes(b.type)||b.refreshObjective164!==undefined||b.costWave100!==undefined))denied('公网房间禁止调试指令');
  }
  if(action==='create'){
   rate(req,'create',num('ARK_CREATE_RATE',4,1,60));if(rooms.size+pendingCreates>=limits.rooms)denied('服务器房间数量已满',429);
   const visibility=b.visibility==null?'public':b.visibility;if(!['public','private'].includes(visibility))denied('房间公开状态无效',400);
   const name=text(b.roomName,'房间',32);reservations.add(req);pendingCreates++;
   try{const hashed=await password(b.password);delete b.password;prepared.set(b,{name,visibility,password:hashed});}catch(e){abort(req);throw e;}
  }else if(action==='join'){
   rate(req,'join',num('ARK_JOIN_RATE',30,1,180));const r=rooms.get(String(b.code));if(!r)denied('找不到房间',404);await authorize(r,b.password);delete b.password;if(rooms.get(r.code)!==r)denied('房间已关闭',410);
  }
 }
 function created(r,b,req){abort(req);createdRooms.set(req,r);const v=prepared.get(b)||{name:'房间',visibility:'public',password:null};metadata.set(r,v);prepared.delete(b);if(publicMode)r.dev=false;}
 function roomConfig(r){const c=roomConfig149h(r);return{balance149k:c.balance149k,balance:c.balance,heroes:c.heroes,items:c.items,shop160:c.shop160,map:c.map,solids:c.solids};}
 function remove(s,reason='left'){if(!spectators.delete(s.token))return;if(s.stream&&!s.stream.destroyed){try{s.stream.write('data: '+JSON.stringify({role:'spectator',spectator:true,delayed:true,state:'ended',reason,delaySeconds:limits.delaySeconds,serverTime:Date.now()})+'\n\n');s.stream.end();}catch{}}s.stream=null;}
 function capture(r){
  if(!r.match||r.phase!=='playing')return;const now=Date.now();let b=buffers.get(r);if(!b){b={frames:[],bytes:0,last:0};buffers.set(r,b);}if(now-b.last<250)return;b.last=now;
  const snapshot=r.match.snapshot(),jsonText=JSON.stringify(snapshot),size=Buffer.byteLength(jsonText);if(size>1024*1024)return;
  const frame={at:now,json:jsonText,size,winner:snapshot.winner||null};b.frames.push(frame);b.bytes+=size;
  while(b.frames.length>64||b.bytes>limits.bufferBytesPerRoom||b.frames.length>1&&now-b.frames[0].at>16000){const old=b.frames.shift();b.bytes-=old.size;}
 }
 function send(s,force=false){
  const stream=s.stream;if(!stream||stream.destroyed)return;
  if(stream.writableLength>512*1024){remove(s,'slow-connection');return;}
  const now=Date.now(),b=buffers.get(s.r),cut=now-limits.delaySeconds*1000,frame=b?.frames.findLast(f=>f.at<=cut);
  if(frame&&frame.at===s.lastFrame&&!force)return;if(!frame&&!force&&now-s.sentAt<1000)return;
  const packet={role:'spectator',spectator:true,delaySeconds:limits.delaySeconds,delayed:true,state:frame?(frame.winner?'ended':'playing'):s.r.match?'buffering':'waiting',room:publicRoom(s.r),serverTime:now,...(frame?{sourceTime:frame.at}:{})};
  try{const prefix=JSON.stringify(packet);stream.write('data: '+(frame?prefix.slice(0,-1)+',"snapshot":'+frame.json+'}':prefix)+'\n\n');s.lastFrame=frame?.at||0;s.sentAt=now;s.seen=now;}catch{remove(s,'disconnected');}
 }
 async function route(req,res,url){
  if(publicMode&&((url.pathname.startsWith('/api/editor')&&req.method!=='GET')||url.pathname==='/api/ui-theme')){json(res,403,{error:'公网服务不提供本地管理写入'});return true;}
  if(req.method==='GET'&&url.pathname==='/api/lobby'){json(res,200,lobby());return true;}
  if(req.method==='GET'&&url.pathname==='/api/status'){json(res,200,{build:BUILD13,joinUrls:publicMode?[]:joinUrls,maps:Object.values(config.maps17).map(c=>({id:c.map.id,name:c.map.name,mode:c.map.mode||'standard',teamSize:c.map.teamSize===1||c.map.mode==='duel'?1:5,capacity:c.map.teamSize===1||c.map.mode==='duel'?2:10})),version:config.map.version,rooms:lobby().rooms,publicMode});return true;}
  if(req.method==='GET'&&url.pathname==='/api/spectator-stream'){
   const s=spectators.get(token(req));if(!s){json(res,401,{error:'观战凭据失效'});return true;}if(!rooms.has(s.r.code)){remove(s,'room-closed');json(res,410,{error:'房间已关闭'});return true;}
   if(s.stream)s.stream.end();s.stream=res;s.seen=Date.now();res.writeHead(200,{'Content-Type':'text/event-stream','Cache-Control':'no-cache, no-store','Connection':'keep-alive','X-Accel-Buffering':'no'});res.write('retry: 2000\n\n');req.on('close',()=>{if(s.stream===res)s.stream=null;});send(s,true);return true;
  }
  if(req.method==='GET'&&url.pathname==='/api/events'&&spectators.has(token(req))){json(res,403,{error:'观战请使用只读延迟频道'});return true;}
  return false;
 }
 async function action(req,res,url,b,action){
  if(action==='spectate'){
   rate(req,'spectate',num('ARK_SPECTATE_RATE',20,1,180));const r=rooms.get(String(b.code));if(!r)denied('找不到房间',404);await authorize(r,b.password);delete b.password;if(rooms.get(r.code)!==r)denied('房间已关闭',410);
   if(viewers(r)>=limits.spectatorsPerRoom)denied('观战席已满',429);
   const tok=crypto.randomBytes(32).toString('hex'),s={token:tok,r,name:text(b.name,'观战者',24),seen:Date.now(),stream:null,lastFrame:0,sentAt:0};spectators.set(tok,s);
   json(res,200,{token:tok,code:r.code,role:'spectator',delaySeconds:limits.delaySeconds,room:publicRoom(r),protocol:PROTOCOL});return true;
  }
  const s=spectators.get(token(req));
  if(s){s.seen=Date.now();if(!rooms.has(s.r.code)){remove(s,'room-closed');denied('房间已关闭',410);}
   if(['spectator-heartbeat','heartbeat'].includes(action)){json(res,200,{room:publicRoom(s.r),role:'spectator',delaySeconds:limits.delaySeconds,serverTime:Date.now(),protocol:PROTOCOL});return true;}
   if(['spectator-config','config'].includes(action)){json(res,200,roomConfig(s.r));return true;}
   if(['spectator-leave','leave'].includes(action)){const code=s.r.code;remove(s);json(res,200,{ok:true,code,role:'spectator'});return true;}
   denied('观战者只有只读权限');
  }
  if(action.startsWith('spectator-'))denied('观战凭据失效',401);
  await guard(req,action,b);return false;
 }
 function safeError(e){const message=String(e?.message||'请求失败');return publicMode&&(/[A-Za-z]:[\\/]|(?:^|\s)\/(?:home|usr|var|tmp)\/|node:/.test(message))?'服务暂不可用，请稍后重试':message;}
 function maintain(){const now=Date.now();for(const [key,b]of buckets)if(now-b.at>120000)buckets.delete(key);
  for(const r of rooms.values()){
   const online=r.players.filter(p=>now-p.seen<15000);if(!online.some(p=>p.id===r.host)&&online.length)r.host=online[0].id;
   if(publicMode&&r.players.every(p=>now-p.seen>limits.emptyRoomSeconds*1000)){r.match?.finishReplay165?.('房间空闲结束');for(const p of r.players){tokens.delete(p.token);p.stream?.end();}rooms.delete(r.code);}
  }
  for(const s of spectators.values()){if(!rooms.has(s.r.code)){remove(s,'room-closed');continue;}if(now-s.seen>45000&&!s.stream){remove(s,'expired');continue;}send(s);}
 }
 const maintenance=setInterval(maintain,250);maintenance.unref();
 function cors(req,res,url){if(!publicMode||!url.pathname.startsWith('/api/'))return false;res.setHeader('Access-Control-Allow-Origin','*');res.setHeader('Access-Control-Allow-Methods','GET,POST,OPTIONS');res.setHeader('Access-Control-Allow-Headers','Authorization,Content-Type');res.setHeader('Access-Control-Max-Age','600');if(req.method==='OPTIONS'){res.writeHead(204);res.end();return true;}return false;}
 return{publicMode,meta,lobby,guard,created,abort,authorize,route,action,capture,safeError,cors,close(){clearInterval(maintenance);for(const s of spectators.values())remove(s,'server-closed');}};
}
const block=()=>BEGIN+'\nconst lobby199=('+install.toString()+')();\n'+END+'\n';
const edits=[
 ["const url=new URL(req.url,'http://local');if(!validOrigin(req))", "const url=new URL(req.url,'http://local');if(lobby199.cors(req,res,url))return;if(!(lobby199.publicMode&&url.pathname.startsWith('/api/'))&&!validOrigin(req))"],
 ['const publicRoom=r=>({','const publicRoom=r=>({...lobby199.meta(r),'],
 ['function broadcast(r){const room=publicRoom(r),snaps={};','function broadcast(r){lobby199.capture(r);const room=publicRoom(r),snaps={};'],
 ["if(await replayRoute165(req,res,url))return;","if(await lobby199.route(req,res,url))return;if(await replayRoute165(req,res,url))return;"],
 ["const b=await body(req),action=url.pathname.slice(5);","const b=await body(req),action=url.pathname.slice(5);if(await lobby199.action(req,res,url,b,action))return;"],
 ['rooms.set(code,r);','rooms.set(code,r);lobby199.created(r,b,req);'],
 ["return local||!!own?.players.includes(token);","return (!lobby199.publicMode&&local)||!!own?.players.includes(token);"],
 ["}catch(e){if(!res.headersSent)json(res,400,{error:e.message});else res.end();}","}catch(e){lobby199.abort(req);if(!res.headersSent)json(res,e.statusCode||400,{error:lobby199.safeError(e)});else res.end();}"],
 ['async function close(){clearInterval(timer);','async function close(){lobby199.close();clearInterval(timer);'],
];
function one(s,a,b){const at=s.indexOf(a);assert(at>=0&&s.indexOf(a,at+a.length)<0,'Lobby199 unique server anchor '+a.slice(0,100));return s.slice(0,at)+b+s.slice(at+a.length);}
function stripServer(s){if(!s.includes(BEGIN))return s;s=one(s,block(),'');for(const[a,b]of[...edits].reverse())s=one(s,b,a);return s;}
function patchServer(s){if(s.includes(BEGIN)){assert.equal(patchServer(stripServer(s)),s);return s;}for(const[a,b]of edits)s=one(s,a,b);s=one(s,'const server=http.createServer(async(req,res)=>{',block()+'const server=http.createServer(async(req,res)=>{');new vm.Script(s);return s;}
module.exports={BEGIN,END,edits,patchServer,stripServer};
