'use strict';
const assert=require('node:assert/strict');
const CAPABILITY='talulah202-v1';
function capabilityGate202(req,res,url,send,capability='talulah202-v1'){
 if(req.method==='GET'&&url.pathname==='/api/capabilities'){
  send(res,200,{schemaVersion:202,protocol:1,capability,requiredCapabilities:[capability]});return true;
 }
 const protectedPost=req.method==='POST'&&/^\/api\/(?:create|join|spectate|command|ready|select|options|start|config|heartbeat|move-session|draft149s|loaded|balance149k|spectator-heartbeat|spectator-config)$/.test(url.pathname);
 const stream=req.method==='GET'&&['/api/events','/api/spectator-stream'].includes(url.pathname);
 if(!protectedPost&&!stream)return false;
 const value=stream?url.searchParams.get('cap202'):req.headers['x-ark-client-capabilities'];
 if(value===capability)return false;
 send(res,409,{error:'客户端资源版本不兼容，请更新游戏后重新进入联机大厅',code:'CLIENT_CAPABILITY_REQUIRED',requiredCapabilities:[capability]});return true;
}
// A capability header alone cannot protect new clients from an old server that
// ignores unknown headers. Check the chosen server before any room/session
// mutation. Only successful exact fingerprints are cached, per selected origin.
function createCapabilityPreflight202(capability,fetcher,now=()=>Date.now()){
 const accepted=new Map(),pending=new Map(),generations=new Map(),sessions=new Set(),blocked=new Set(),mutations=new Set(['create','join','spectate','command','ready','select','options','start','config','heartbeat','move-session','draft149s','loaded','balance149k','spectator-heartbeat','spectator-config','resume']);
 const fresh=new Set(['create','join','spectate','config','spectator-config','move-session','resume']);
 const originOf=endpoint=>String(endpoint||'').replace(/\/+$/,'');
 const sessionKey=(origin,token)=>origin+'\n'+token;
 function incompatible(detail){const error=Error('联机服务器版本不兼容，请更新服务器或切换到与本游戏版本匹配的地址'+(detail?'（'+detail+'）':''));error.status=409;error.code='SERVER_CAPABILITY_REQUIRED';return error;}
 async function ensure(action,endpoint,token=''){
  if(!mutations.has(action))return;
  const origin=originOf(endpoint);
  if(blocked.has(origin)&&!fresh.has(action))throw incompatible('服务器已拒绝当前战斗版本，请重新进入大厅');
  // Once a compatible server has accepted this exact session, movement/attack
  // commands never wait for a read-only capability round trip. The server
  // continues to validate every command header; an explicit 409 revokes it.
  if(action==='command'&&token&&sessions.has(sessionKey(origin,token)))return;
  if(!fresh.has(action)&&accepted.get(origin)>now())return;
  if(pending.has(origin))return pending.get(origin);
  const generation=generations.get(origin)||0;
  const task=Promise.resolve().then(async()=>{const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),6000);
   try{const response=await fetcher(origin+'/api/capabilities',{method:'GET',cache:'no-store',credentials:'omit',signal:controller.signal});
    if(!response.ok)throw incompatible('未提供兼容性握手，HTTP '+response.status);
    let value;try{value=await response.json();}catch{throw incompatible('能力信息无效');}
    if(value?.schemaVersion!==202||value.capability!==capability||!Array.isArray(value.requiredCapabilities)||!value.requiredCapabilities.includes(capability))throw incompatible('战斗核心或地图指纹不同');
    if((generations.get(origin)||0)!==generation)throw incompatible('服务器已拒绝当前战斗版本，请重新进入大厅');
    accepted.set(origin,now()+5000);blocked.delete(origin);
   }catch(error){if((generations.get(origin)||0)===generation)accepted.delete(origin);if(error.code==='SERVER_CAPABILITY_REQUIRED')throw error;if(error.name==='AbortError')throw incompatible('握手超时，请检查服务器地址与网络');throw incompatible('无法验证服务器，请检查地址与网络');}
   finally{clearTimeout(timer);if(pending.get(origin)===task)pending.delete(origin);}
  });pending.set(origin,task);return task;
 }
 function complete(action,endpoint,value,token=''){
  const origin=originOf(endpoint),session=value?.token||token;
  if(session&&accepted.has(origin)&&!blocked.has(origin))sessions.add(sessionKey(origin,session));
  if(action==='leave'||action==='spectator-leave')sessions.delete(sessionKey(origin,session));
 }
 function reject(endpoint){const origin=originOf(endpoint);blocked.add(origin);accepted.delete(origin);generations.set(origin,(generations.get(origin)||0)+1);pending.delete(origin);for(const key of sessions)if(key.startsWith(origin+'\n'))sessions.delete(key);}
 return{ensure,complete,reject};
}
const once=(s,a,b)=>{assert.equal(s.split(a).length,2,'unique capability anchor '+a.slice(0,90));return s.replace(a,b)};
function patchServer(s,capability=CAPABILITY){
 assert(/^[A-Za-z0-9.-]{1,100}$/.test(capability),'safe capability fingerprint required');
 const anchor='const server=http.createServer(async(req,res)=>{';
 s=once(s,anchor,'/* TALULAH_CAPABILITY202 */\n'+capabilityGate202.toString().replace(CAPABILITY,capability)+'\n'+anchor);
 s=once(s,'if(await lobby199.route(req,res,url))return;', 'if(capabilityGate202(req,res,url,json))return;if(await lobby199.route(req,res,url))return;');
 s=once(s,"'Access-Control-Allow-Headers','Authorization,Content-Type'","'Access-Control-Allow-Headers','Authorization,Content-Type,X-Ark-Client-Capabilities'");
 return s;
}
function patchRuntime(s,capability=CAPABILITY){
 assert(/^[A-Za-z0-9.-]{1,100}$/.test(capability),'safe capability fingerprint required');
 const install='/* BIDIRECTIONAL_CAPABILITY202 */\nwindow.__ARK_SERVER_COMPAT202=('+createCapabilityPreflight202.toString()+')('+JSON.stringify(capability)+',(...args)=>fetch(...args));\n';
 s=install+s;
 s=once(s,'const requestSource199=LAN.source;', 'const capabilityEndpoint202=window.__LOBBY_ENDPOINT199?.()||"";await window.__ARK_SERVER_COMPAT202.ensure(action,capabilityEndpoint202,LAN.token||"");const requestSource199=LAN.source;');
 s=once(s,'(window.__LOBBY_ENDPOINT199?.()||"")+"/api/"+action','capabilityEndpoint202+"/api/"+action');
 s=once(s,"async function request(action,data,token,method='POST',keepalive=false){", "async function request(action,data,token,method='POST',keepalive=false){\n  const capabilityEndpoint202=lobbyEndpoint199();if(method==='POST')await window.__ARK_SERVER_COMPAT202.ensure(action,capabilityEndpoint202,token||'');");
 s=once(s,"fetch(lobbyEndpoint199()+'/api/'+action", "fetch(capabilityEndpoint202+'/api/'+action");
 s=once(s,'if(!response.ok)throw Error(value.error||"连接失败");ackResyncClient199(value,requestSource199);return value', 'if(!response.ok){if(value.code==="CLIENT_CAPABILITY_REQUIRED")window.__ARK_SERVER_COMPAT202.reject(capabilityEndpoint202);const error=Error(value.error||"连接失败");error.status=response.status;error.code=value.code;throw error;}window.__ARK_SERVER_COMPAT202.complete(action,capabilityEndpoint202,value,LAN.token||"");ackResyncClient199(value,requestSource199);return value');
 s=once(s,"if(!response.ok){const error=Error(value.error||'连接失败（HTTP '+response.status+'）');error.status=response.status;throw error;}return value;", "if(!response.ok){if(value.code==='CLIENT_CAPABILITY_REQUIRED')window.__ARK_SERVER_COMPAT202.reject(capabilityEndpoint202);const error=Error(value.error||'连接失败（HTTP '+response.status+'）');error.status=response.status;error.code=value.code;throw error;}window.__ARK_SERVER_COMPAT202.complete(action,capabilityEndpoint202,value,token||'');return value;");
 s=once(s,'function lanConnect(){if(LAN.source)LAN.source.close();','async function lanConnect(){if(LAN.source)LAN.source.close();const compatibilityEpoch202=(LAN.compatibilityEpoch202||0)+1;LAN.compatibilityEpoch202=compatibilityEpoch202;const capabilityEndpoint202=window.__LOBBY_ENDPOINT199?.()||"";try{await window.__ARK_SERVER_COMPAT202.ensure("resume",capabilityEndpoint202);}catch(error){if(LAN.compatibilityEpoch202===compatibilityEpoch202)lanNotice(error.message);return;}if(LAN.compatibilityEpoch202!==compatibilityEpoch202||!LAN.token)return;');
 s=once(s,'(window.__LOBBY_ENDPOINT199?.()||"")+"/api/events?', 'capabilityEndpoint202+"/api/events?');
 s=once(s,"function connectWatch(){if(W.source)W.source.close();", "async function connectWatch(){if(W.source)W.source.close();const compatibilityEpoch202=(W.compatibilityEpoch202||0)+1;W.compatibilityEpoch202=compatibilityEpoch202;const capabilityEndpoint202=lobbyEndpoint199();try{await window.__ARK_SERVER_COMPAT202.ensure('resume',capabilityEndpoint202);}catch(error){if(W.compatibilityEpoch202===compatibilityEpoch202)watchStatus(error.message);return;}if(W.compatibilityEpoch202!==compatibilityEpoch202||!W.token||!W.active)return;");
 s=once(s,"lobbyEndpoint199()+'/api/spectator-stream?", "capabilityEndpoint202+'/api/spectator-stream?");
 s=once(s,'catch{sessionStorage.removeItem("ark_lan");LAN.token="";LAN.id=""}', 'catch(error){sessionStorage.removeItem("ark_lan");LAN.token="";LAN.id="";if(error.code==="SERVER_CAPABILITY_REQUIRED"){if(!document.getElementById("lanPanel")||document.getElementById("lanPanel").hidden)lanShow();lanNotice(error.message);return;}}');
 s=once(s,'catch{try{sessionStorage.removeItem(STORE);}catch{}}}const out=await resume.apply(this,arguments);', 'catch(error){try{sessionStorage.removeItem(STORE);}catch{}if(error.code===\'SERVER_CAPABILITY_REQUIRED\'){if(!open())lanShow();S.network=\'error\';status(error.message);return;}}}const out=await resume.apply(this,arguments);');
 s=once(s,'headers:{"Content-Type":"application/json",...LAN.token?', 'headers:{"Content-Type":"application/json","X-Ark-Client-Capabilities":"'+capability+'",...LAN.token?');
 s=once(s,"headers:{...(method==='POST'?{'Content-Type':'application/json'}:{})", "headers:{'X-Ark-Client-Capabilities':'"+capability+"',...(method==='POST'?{'Content-Type':'application/json'}:{})");
 s=once(s,'"/api/events?token="','"/api/events?cap202='+capability+'&token="');
 s=once(s,"'/api/spectator-stream?token='","'/api/spectator-stream?cap202="+capability+"&token='");
 return s;
}
module.exports={CAPABILITY,capabilityGate202,createCapabilityPreflight202,patchServer,patchRuntime};
