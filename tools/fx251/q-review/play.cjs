'use strict';
// Local playtest only. Each build uses a new immutable preview tree.
// Never run from a release archive or patch any shared assets in place.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const W=require('../../workflow.cjs'),{browserCoreRange}=require('../../add-theresis.cjs');
const root=path.resolve(__dirname,'../../..');process.chdir(root);
const read=p=>fs.readFileSync(p,'utf8'),json=p=>JSON.parse(read(p)),fmt=v=>JSON.stringify(v,null,2)+'\n';
const save=(p,v)=>{fs.mkdirSync(path.dirname(p),{recursive:true});fs.writeFileSync(p,v,{flag:'wx'})};
const base='docs/releases/2.5.1',m=json(base+'-source.json'),stock=json(base+'-files.json');
assert.equal(W.fileHash(base+'-source.json'),'659322db14f2d0a5a71451a431336005fd732d3fafd0a52326931b30b4d1ac9e');
assert.equal(W.fileHash(base+'-files.json'),m.fileInventorySHA256);
const src=p=>read(m.game+'/'+p),raw=src('assets/'+m.runtime);assert.equal(W.sha(raw),m.runtimeSHA256);
const vfx=require('./q.cjs').patch(raw),heading=require('./direction.cjs').patch(vfx);
const patched=require('../ther-review/selected.cjs').patch(heading);
new vm.Script(patched);
const pos=browserCoreRange(patched);assert.equal(W.sha(patched.slice(pos.bodyStart,pos.bodyEnd)),m.embeddedCoreSHA256);
const rtHash=W.sha(patched),folder='.local/fx251/ther-'+rtHash.slice(0,14),game=folder+'/game';
const runtime='theresis-review-'+rtHash.slice(0,16)+'.js';
const boot=src('assets/'+m.bootstrap).replaceAll(m.runtime,runtime),bootstrap='review-boot-'+W.sha(boot).slice(0,16)+'.js';
const page=src('moba_single.html').replaceAll(m.bootstrap,bootstrap).replaceAll(m.runtime,runtime)
 .replace('<title>','<title>试玩预览 · ').replace('</body>','<aside style="pointer-events:none;position:fixed;bottom:1px;left:1px;z-index:2147483645;background:#100a0ccc;color:#ffd2d8;font:11px sans-serif;padding:2px 6px">试玩预览 · 特雷西斯 01 绯月 II + Q</aside></body>');
assert(page.includes('试玩预览 · 特雷西斯')&&page.includes(bootstrap)&&boot.includes(runtime));
const manifest=json(m.game+'/assets-manifest.json'),files={...stock.files};
for(const name of [m.runtime,m.bootstrap]){delete manifest[name];delete files['assets/'+name];}
function add(name,data){
 const shape={bytes:Buffer.byteLength(data),sha256:W.sha(data)};files[name]=shape;
 if(name.startsWith('assets/'))manifest[name.slice(7)]={...shape,mime:'text/javascript'};
 save(game+'/'+name,data);
}
assert(!fs.existsSync(folder),folder);
add('assets/'+runtime,patched);add('assets/'+bootstrap,boot);add('moba_single.html',page);
add('assets-manifest.json',JSON.stringify(manifest)+'\n');
for(const [key,info] of Object.entries(files)){
 const dest=game+'/'+key;
 if(!fs.existsSync(dest)){
  if(key.startsWith('assets/'))fs.linkSync(m.game+'/'+key,dest);
  else fs.copyFileSync(m.game+'/'+key,dest,fs.constants.COPYFILE_EXCL);
 }
 assert.equal(W.fileHash(dest),info.sha256,key);
}
const inputs=['q-review/play.cjs','q-review/q.cjs','q-review/direction.cjs','ther-review/selected.cjs','ther-review/crescent.js'].map(k=>'tools/fx251/'+k);
const meta={task:'FX251-08',preview:true,formalRelease:false,base:base+'-source.json',baseSHA256:W.fileHash(base+'-source.json'),game,runtime,bootstrap,runtimeSHA256:rtHash,headingSHA256:W.sha(heading),sourceBuildInputs:Object.fromEntries(inputs.map(f=>[f,W.fileHash(f)])),coreSHA256:m.coreSHA256,embeddedCoreSHA256:m.embeddedCoreSHA256,configSHA256:m.configSHA256,files};
save(folder+'/review.json',fmt(meta));
save(folder+'/start.cjs',String.raw`'use strict';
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
   const r=await fetch(url);if(!r.ok||!(await r.text()).includes('试玩预览 · 特雷西斯')){p.kill();throw Error('预览未就绪');}
   console.log('特雷西斯 · 试玩预览  '+url+'\n仅本机可用，关闭此窗口结束。未解锁可在本次预览设置中开启开发模式。');
   if(process.argv.includes('--check')){p.kill();return;}
   spawn('rundll32.exe',['url.dll,FileProtocolHandler',url],{windowsHide:true,stdio:'ignore'});
  });p.stdout.resume();
 });
});
`);
save(folder+'/特雷西斯_启动试玩.cmd','@echo off\r\ncd /d "%~dp0"\r\n"'+process.execPath+'" start.cjs\r\nif errorlevel 1 pause\r\n');
console.log(folder,rtHash,Object.keys(files).length);
