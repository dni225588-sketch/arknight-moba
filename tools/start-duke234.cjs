'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const root=path.resolve(__dirname,'..'),local=path.join(root,'.local/duke234');
const port=Number(process.argv[2]||19934),tag=process.argv[3]||'b15';
assert(Number.isInteger(port)&&port>=1024&&port<=65535);
assert(/^(b[1-9][0-9]*)$/.test(tag));
const read=file=>JSON.parse(fs.readFileSync(file,'utf8'));
const info=read(path.join(local,tag+'.json'));
const dir=path.resolve(root,info.game);
assert(dir===path.join(local,tag,'game'));
const formal=info.formalRelease===true&&info.preview===false;
if(formal){
 const W=require('./workflow.cjs'),ctx=W.context(root,info);
 assert.equal(ctx.meta.build,'ark-moba-release-2110');assert.equal(ctx.meta.formalRelease,true);
 W.verifyGame(dir,ctx,{full:false});
}else assert(info.preview===true&&!info.formalRelease);
const hash=file=>crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
for(let [name,digest] of Object.entries(info.critical))assert.equal(hash(path.join(dir,name)),digest,'文件已变更 '+name);
const home=path.join(local,'sessions',info.tag);
for(const [k,v] of Object.entries({ARK_LAN_LOG:'logs/server.log',ARK_BALANCE_SETTINGS_DIR:'balance',ARK_UI_SETTINGS_DIR:'ui',ARK_REPLAY_DIR:'replays',ARK_MAP_STUDIO_DIR:'maps'})){
 let dst=path.join(home,v);fs.mkdirSync(k==='ARK_LAN_LOG'?path.dirname(dst):dst,{recursive:true});process.env[k]=dst;
}
Object.assign(process.env,{ARK_BIND_HOST:'127.0.0.1',ARK_OPEN_BROWSER:'0',ARK_PUBLIC_MODE:'0',ARK_MANAGED_HOST:process.argv.includes('--managed-host')?'1':'0'});
console.log(formal?'灰烬交汇 2.1.1 · 本机正式候选验收，未发布。':'灰烬交汇 · 血魔大君的试炼 · 本地审核预览，未正式发布。仅监听本机。');
if(process.argv.includes('--open')){
 const address='http://127.0.0.1:'+port+'/moba_single.html';
 const openWhenReady=async()=>{
  for(let i=0;i<40;i++){
   await new Promise(done=>setTimeout(done,150));
   if(process.exitCode)return;
   const text=await fetch(address).then(r=>r.text()).catch(()=>null);
   if(text&&text.includes(info.fingerprint.runtimeSHA256.slice(0,16))){
    require('node:child_process').execFile('rundll32.exe',['url.dll,FileProtocolHandler',address],{windowsHide:true},err=>{if(err)console.warn(address);});
    return;
   }
  }
  console.warn('本机预览未就绪');
 };
 void openWhenReady();
}
process.chdir(dir);process.argv=[process.execPath,path.join(dir,'lan-server.cjs'),'--port',String(port)];require(process.argv[1]);
