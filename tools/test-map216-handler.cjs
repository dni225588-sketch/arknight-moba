'use strict';
// Load only the original request handler and map initialization with a memory HTTP adapter.
// This test never binds a port or starts a background service.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const {createRequire}=require('node:module');
const {EventEmitter}=require('node:events');
const root=path.resolve(__dirname,'..'),info=require('../.local/map216/current.json'),game=path.join(root,info.game),out=path.join(root,'reports/map216',info.tag);
const sha=x=>crypto.createHash('sha256').update(x).digest('hex');
const file=path.join(game,'lan-server.cjs'),host=fs.readFileSync(file,'utf8');
assert.equal(sha(host),info.critical['lan-server.cjs']);
const draft=path.join(root,'.local/map216/maps/自定义_sanctuary-forest-185.json');
assert.equal(sha(fs.readFileSync(draft)),info.mapFileSHA256);
const fakeProcess=new EventEmitter();Object.assign(fakeProcess,{argv:['node',file,'--port','19816'],env:{ARK_LAN_LOG:path.join(out,'memory-test.log'),ARK_MAP_STUDIO_DIR:path.dirname(draft),ARK_UI_SETTINGS_DIR:out,ARK_REPLAY_DIR:out,ARK_BALANCE_SETTINGS_DIR:out,ARK_PUBLIC_MODE:'0',ARK_BIND_HOST:'127.0.0.1'},version:process.version,platform:process.platform,cwd:()=>game});
let handler;
const local=createRequire(file),req=name=>name==='http'?{createServer:callback=>{handler=callback;return new EventEmitter()}}:local(name);
const script=host.slice(0,host.indexOf('server.listen('));
assert(script.includes('const server=http.createServer(')&&!script.includes('server.listen('));
const run=new Function('require','__dirname','__filename','module','process','setInterval','setTimeout',script);
const inert=()=>({unref(){}});
run(req,game,file,{exports:{}},fakeProcess,inert,inert);
function request(url){
 return new Promise((resolve,reject)=>{
 const req={method:'GET',url,headers:{host:'127.0.0.1:19816'},socket:{remoteAddress:'127.0.0.1'}};
 const res={setHeader(){},writeHead(code){this.code=code},end(data){this.code===200?resolve(String(data)):reject(Error(url+' '+this.code+' '+String(data).slice(0,200)))}};
 handler(req,res).catch(reject)
 })
}
(async()=>{
 const [status,editor,saved]=await Promise.all(['/api/status','/editor-map.js','/api/editor/map'].map(request));
 const maps=JSON.parse(status).maps;assert(maps.length>=4);
 let context={window:{}};vm.runInNewContext(editor,context,{timeout:1000});
 const map=context.window.ARK_EDITOR_MAPS157['sanctuary-forest-185'];
 const match=JSON.parse(saved).maps['sanctuary-forest-185'];
 assert.equal(match.id,map.id);assert.equal(match.tide216,true);assert.equal(match.walls23.length,104);
 assert(maps.some(it=>it.id===map.id)&&maps.some(it=>it.id==='sanctuary-forest-185'));
 assert.equal(sha(JSON.stringify(map)),require('../reports/map216/cores.json').mapSHA256);
 const result={passed:true,method:'In-memory native GET handlers only. No listening socket.',runtimeSHA256:info.fingerprint.runtimeSHA256,serverSHA256:sha(host),mapFileSHA256:info.mapFileSHA256,normalizedMapSHA256:sha(JSON.stringify(map)),maps};
 console.log(result);fs.writeFileSync(path.join(out,'handler.json'),JSON.stringify(result,null,2))
})().catch(e=>{console.error(e.stack);process.exitCode=1});
