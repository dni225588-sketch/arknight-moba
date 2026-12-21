'use strict';
const {spawn}=require('node:child_process'),net=require('node:net'),path=require('node:path');
const probe=net.createServer();
probe.listen(0,'127.0.0.1',()=>{
 const port=probe.address().port;
 probe.close(()=>{
  const env={...process.env,ARK_BIND_HOST:'127.0.0.1',ARK_OPEN_BROWSER:'0',ARK_PUBLIC_MODE:'0',ARK_LAN_LOG:path.join(__dirname,'play.log')};
  for(const k of ['REPLAY','BALANCE_SETTINGS','UI_SETTINGS','MAP_STUDIO'])env['ARK_'+k+'_DIR']=path.join(__dirname,'local',k);
  const p=spawn(process.execPath,['lan-server.cjs','--port',String(port)],{cwd:path.join(__dirname,'game'),env,windowsHide:true,stdio:['ignore','pipe','inherit']});
  const url='http://127.0.0.1:'+port+'/moba_single.html';
  const stop=()=>{if(p.exitCode===null&&!p.killed)p.kill()};process.once('SIGINT',stop);process.once('SIGTERM',stop);process.once('SIGHUP',stop);p.once('close',code=>{process.exitCode=code||0;});
  p.stdout.once('data',async()=>{
   const r=await fetch(url);if(!r.ok||!(await r.text()).includes('残影与血液试玩预览')){p.kill();throw Error('预览未就绪');}
   console.log('残影与血液试玩预览  '+url+'\n仅本机可用，关闭此窗口结束。本地预览与正式包存档隔离。');
   if(process.argv.includes('--check')){p.kill();return;}
   spawn('rundll32.exe',['url.dll,FileProtocolHandler',url],{windowsHide:true,stdio:'ignore'});
  });p.stdout.resume();
 });
});
