'use strict';
// Real HTTP mock servers exercise the actual patched client transport bodies.
// Legacy POST routes intentionally accept mutations, proving the new client
// blocks before an old server can ignore its capability header.
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict'),vm=require('node:vm');
const Cap=require('./capability.cjs'),expected='talulah202-v1-test-core-test-map';
async function verify(runtime,capability=expected){
 const lanStart=runtime.indexOf('async /* ACK_FRESHNESS_CLIENT199 */function lanApi('),lanEnd=runtime.indexOf('function lanNotice(',lanStart);
 const cloudStart=runtime.indexOf("async function request(action,data,token,method='POST',keepalive=false){"),cloudEnd=runtime.indexOf(' // Preserve existing draft/hero request adapters;',cloudStart);
 assert(lanStart>=0&&lanEnd>lanStart&&cloudStart>=0&&cloudEnd>cloudStart);
 const lanSource=runtime.slice(lanStart,lanEnd),cloudSource=runtime.slice(cloudStart,cloudEnd);
 const servers=[],results=[];
 async function server(kind){
  const counts={capabilities:0,mutations:0,actions:[]};let capabilityDelay=0,rejectCommands=false;
  const s=http.createServer((req,res)=>{const u=new URL(req.url,'http://local');res.setHeader('Content-Type','application/json');
   if(u.pathname==='/api/capabilities'){counts.capabilities++;if(kind==='legacy'){res.statusCode=404;res.end(JSON.stringify({error:'unknown action'}));return;}if(kind==='html'){res.setHeader('Content-Type','text/html');res.end('<html>old static fallback</html>');return;}setTimeout(()=>res.end(JSON.stringify({schemaVersion:202,capability:kind==='matching'?capability:'talulah202-v1-other-map',requiredCapabilities:[kind==='matching'?capability:'talulah202-v1-other-map']})),capabilityDelay);return;}
   if(req.method==='POST'){counts.mutations++;counts.actions.push(u.pathname);if(rejectCommands&&u.pathname==='/api/command'){res.statusCode=409;res.end(JSON.stringify({code:'CLIENT_CAPABILITY_REQUIRED',error:'客户端版本已变化，请更新游戏'}));return;}res.end(JSON.stringify({ok:true,...['/api/create','/api/join','/api/spectate'].includes(u.pathname)?{token:'test-session-token'}:{}}));return;}
   res.statusCode=404;res.end('{}');
  });await new Promise(resolve=>s.listen(0,'127.0.0.1',resolve));servers.push(s);return{url:'http://127.0.0.1:'+s.address().port,counts,delay:value=>{capabilityDelay=value;},reject:value=>{rejectCommands=value;}};
 }
 try{
  const legacy=await server('legacy'),html=await server('html'),wrong=await server('wrong'),matching=await server('matching');
  const client=kind=>{let endpoint='',clock=Date.now();const LAN={source:null,token:''},compat=Cap.createCapabilityPreflight202(capability,fetch,()=>clock),window={__ARK_SERVER_COMPAT202:compat,__LOBBY_ENDPOINT199:()=>endpoint};
   const fn=kind==='lan'?new Function('window','LAN','fetch',lanSource+';return lanApi;')(window,LAN,fetch):new Function('window','lobbyEndpoint199','fetch',cloudSource+';return request;')(window,()=>endpoint,fetch);
   return{call:async(action,target)=>{endpoint=target;const value=await fn(action,{},LAN.token);if(value.token)LAN.token=value.token;return value;},ensure:(action,target)=>compat.ensure(action,target,LAN.token),advance:ms=>{clock+=ms;}};
  };
  for(const kind of ['lan','cloud']){
   for(const target of [legacy,html,wrong]){
    const c=client(kind);for(const action of ['create','join','spectate','config','heartbeat','move-session','spectator-config','spectator-heartbeat'])await assert.rejects(c.call(action,target.url),e=>e.code==='SERVER_CAPABILITY_REQUIRED'&&e.status===409&&/服务器版本不兼容/.test(e.message));
    assert.equal(target.counts.mutations,0);results.push(kind+' blocks before mutation for '+(target===legacy?'legacy 404':target===html?'legacy HTML':'wrong combat/map fingerprint'));
   }
   const c=client(kind);for(const action of ['create','join','spectate','config','heartbeat','move-session','spectator-config','spectator-heartbeat'])assert((await c.call(action,matching.url)).ok);
   await assert.rejects(c.call('join',legacy.url),e=>e.code==='SERVER_CAPABILITY_REQUIRED');assert.equal(legacy.counts.mutations,0);results.push(kind+' compatible transport works and endpoint change cannot reuse prior server cache');
  }
  const c=client('cloud');const before=matching.counts.capabilities;await Promise.all(Array.from({length:8},()=>c.ensure('command',matching.url)));assert.equal(matching.counts.capabilities-before,1);results.push('concurrent combat checks share one handshake');
  const n=matching.counts.capabilities;await c.ensure('command',matching.url);assert.equal(matching.counts.capabilities,n);results.push('positive short cache avoids an extra round trip per combat command');
  for(const kind of ['lan','cloud']){
   const bound=client(kind);await bound.call('create',matching.url);bound.advance(10000);matching.delay(1500);
   const before=matching.counts.capabilities,fast=()=>Promise.race([bound.call('command',matching.url).then(v=>v.ok),new Promise(resolve=>setTimeout(()=>resolve(false),500))]);
   assert.equal(await fast(),true,'Bound command waited for expired read-only capability cache');assert.equal(matching.counts.capabilities,before);results.push(kind+' bound combat command adds no handshake RTT after cache expiry');
   const revalidate=bound.ensure('resume',matching.url);await new Promise(resolve=>setTimeout(resolve,30));assert.equal(await fast(),true,'Bound command waited for concurrent high-RTT session preflight');results.push(kind+' bound combat command does not wait for concurrent 1500ms handshake');
   matching.delay(0);matching.reject(true);const requests=matching.counts.mutations;await assert.rejects(bound.call('command',matching.url),e=>e.code==='CLIENT_CAPABILITY_REQUIRED');await assert.rejects(revalidate,e=>e.code==='SERVER_CAPABILITY_REQUIRED');await assert.rejects(bound.call('command',matching.url),e=>e.code==='SERVER_CAPABILITY_REQUIRED');assert.equal(matching.counts.mutations,requests+1);matching.reject(false);results.push(kind+' server version rejection stops subsequent commands and stale handshake cannot reauthorize');
  }
  assert(runtime.includes('async function lanConnect()')&&runtime.includes('async function connectWatch()'));for(const name of ['lanConnect','connectWatch']){const start=runtime.indexOf('async function '+name+'()'),next=runtime.indexOf('new EventSource(',start),test=runtime.indexOf('.ensure(',start);assert(test>start&&test<next);}
  results.push('both player and spectator stream constructors await handshake');
  return{passed:true,checks:results,legacyMutations:legacy.counts.mutations,htmlFallbackMutations:html.counts.mutations,wrongFingerprintMutations:wrong.counts.mutations,matchingMutations:matching.counts.mutations,limitations:['Loopback HTTP mocks and actual extracted transport bodies; no cloud service modified','Bound session commands bypass read-only preflight; server validates every command header and explicit version rejection revokes the binding','5 second positive cache for other continuous requests; fresh room/session establishment always rechecks']};
 }finally{await Promise.all(servers.map(s=>new Promise(resolve=>s.close(resolve))));}
}
if(require.main===module){const runtimeArg=process.argv.find(a=>a.startsWith('--runtime='))?.slice(10);let runtime;if(runtimeArg)runtime=fs.readFileSync(runtimeArg,'utf8');else{const receipt=JSON.parse(fs.readFileSync(path.join(__dirname,'../runtime-preview/build/receipt.json'),'utf8'));runtime=Cap.patchRuntime(fs.readFileSync(path.join(__dirname,'../runtime-preview/build/assets',receipt.runtime),'utf8'),expected);}new vm.Script(runtime);verify(runtime).then(result=>{const out=path.join(__dirname,'bidirectional-preflight-test.json');fs.writeFileSync(out,JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify(result));}).catch(error=>{console.error(error.stack);process.exitCode=1;});}
module.exports={verify};
