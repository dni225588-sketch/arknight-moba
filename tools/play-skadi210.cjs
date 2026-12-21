'use strict';
const fs=require('node:fs'),path=require('node:path'),cp=require('node:child_process'),net=require('node:net'),assert=require('node:assert/strict');
const S=require('./skadi210-state.cjs'),W=require('./workflow.cjs');
async function status(port){try{const r=await fetch('http://127.0.0.1:'+port+'/api/status',{signal:AbortSignal.timeout(950)});return r.ok?(await r.json()).build:null;}catch{return null;}}
async function vacant(port){const probe=net.createServer();return new Promise(resolve=>{probe.once('error',()=>resolve(false));probe.listen(port,'127.0.0.1',()=>probe.close(()=>resolve(true)));});}
async function run(){
 const state=S.read(S.stateFile);
 const c=[state.candidate,...(state.localPreviewHistory||[])].find(entry=>entry?.source===S.source);
 assert(c && c.source===S.source,'This local launcher requires the registered Skadi candidate.');
 const ctx=W.context(S.root,c);
 W.verifyGame(path.join(S.root,c.game),ctx,{full:false});
 const logs=path.join(S.root,'.local','skadi210','play');fs.mkdirSync(logs,{recursive:true});
 const ports=Array.from({length:6},(_,n)=>19110+n);
 let port;
 for(const n of ports){if(await status(n)===ctx.meta.build){port=n;break;}if(!await vacant(n))continue;
   const env={...process.env,ARK_BIND_HOST:'127.0.0.1',ARK_OPEN_BROWSER:'0',ARK_PUBLIC_MODE:'0',ARK_LAN_LOG:path.join(logs,'server.log')};
   for(const key of ['MAP_STUDIO','UI_SETTINGS','REPLAY','BALANCE_SETTINGS'])env['ARK_'+key+'_DIR']=path.join(logs,key);
   const child=cp.spawn(process.execPath,[path.join(S.root,c.game,'lan-server.cjs'),'--managed-host','--port',String(n)],{cwd:logs,env,detached:true,stdio:'ignore',windowsHide:true});child.unref();
   for(let i=0;i<35;i++){if(await status(n)===ctx.meta.build){port=n;break;}if(child.exitCode!==null)break;await new Promise(ok=>setTimeout(ok,150));}
   if(port)break;
 }
 assert(port,'Local preview could not start on a loopback port.');const url='http://127.0.0.1:'+port+'/moba_single.html';
 if(process.argv.includes('--open')){const child=cp.spawn('explorer.exe',[url],{stdio:'ignore',windowsHide:true,detached:true});child.unref();}
 console.log(url);
}
run().catch(e=>{console.error(e.message);process.exitCode=1;});
