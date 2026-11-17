'use strict';
// Local-only preview. Original game, collision data and existing runtime remain untouched.
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),net=require('node:net'),cp=require('node:child_process'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),game='D:/CodexBuild/ark-moba-grass199-native-20261109/game';
const html=fs.readFileSync(path.join(game,'moba_single.html'),'utf8'),name=html.match(/data-runtime-05="assets\/([^"]+)"/)?.[1];assert(name,'Expected current game runtime');
const original=fs.readFileSync(path.join(game,'assets',name),'utf8');
const patched=Buffer.from(require('../art-source/sample202/edge-two-wall-experiment.cjs').patchRuntime(original));
const pick=()=>new Promise((resolve,reject)=>{const s=net.createServer();s.once('error',reject);s.listen(0,'127.0.0.1',()=>{const p=s.address().port;s.close(()=>resolve(p));});});
async function ready(port,proc){for(let i=0;i<100;i++){if(proc.exitCode!==null)throw Error('Local game server exited');try{await new Promise((resolve,reject)=>{const q=http.get({host:'127.0.0.1',port,path:'/api/lobby',timeout:800},r=>{r.resume();r.on('end',()=>r.statusCode===200?resolve():reject(Error('lobby '+r.statusCode)));});q.on('timeout',()=>q.destroy());q.on('error',reject);});return;}catch{await new Promise(r=>setTimeout(r,100));}}throw Error('Local server did not start');}
let child,proxy,closing=false;
function stop(){if(closing)return;closing=true;if(proxy)proxy.close();if(child&&child.exitCode===null)child.kill();}
process.on('SIGINT',()=>{stop();process.exit(0)});process.on('SIGTERM',()=>{stop();process.exit(0)});process.on('exit',stop);
(async()=>{
 const backend=await pick(),port=await pick();assert.notEqual(backend,port);
 child=cp.spawn(process.execPath,[path.join(game,'lan-server.cjs'),'--port',String(backend)],{cwd:game,windowsHide:true,stdio:'ignore',env:{...process.env,ARK_BIND_HOST:'127.0.0.1',ARK_PUBLIC_MODE:'0',ARK_OPEN_BROWSER:'0',ARK_LAN_LOG:path.join(root,'.local','edge202-preview.log')}});
 child.once('error',e=>{console.error(e.message);stop();process.exitCode=1;});await ready(backend,child);
 proxy=http.createServer((req,res)=>{const u=new URL(req.url,'http://127.0.0.1');if(u.pathname==='/assets/'+name){res.writeHead(200,{'Content-Type':'application/javascript; charset=utf-8','Content-Length':patched.length,'Cache-Control':'no-store'});res.end(patched);return;}const upstream=http.request({host:'127.0.0.1',port:backend,path:req.url,method:req.method,headers:{...req.headers,host:'127.0.0.1:'+backend}},up=>{res.writeHead(up.statusCode,up.headers);up.pipe(res);});upstream.on('error',()=>{if(!res.headersSent)res.writeHead(502);res.end('Local preview server unavailable');});req.pipe(upstream);});
 await new Promise((resolve,reject)=>{proxy.once('error',reject);proxy.listen(port,'127.0.0.1',resolve);});
 console.log('局部墙脚斜边实验：仅本机；视觉边界与碰撞有少量偏差。');console.log('http://127.0.0.1:'+port+'/moba_single.html');console.log('保持窗口开启；按 Ctrl+C 退出。');
})().catch(e=>{console.error(e.stack||e);stop();process.exitCode=1;});
