'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const root=path.resolve(__dirname,'..'),local=path.join(root,'.local/map216');
const port=Number(process.argv[2]||19816),tag=process.argv[3]||'current';
assert(Number.isInteger(port)&&port>=1024&&port<=65535);
assert(/^(current|b[0-9]+)$/.test(tag));
const read=file=>JSON.parse(fs.readFileSync(file,'utf8'));
const info=read(path.join(local,tag+'.json'));
const dir=path.resolve(root,info.game);
assert(dir.startsWith(local+path.sep)&&info.preview===true&&!info.formalRelease);
const hash=file=>crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
const mapFile=path.join(local,'maps','自定义_sanctuary-forest-185.json');
for(let [name,digest] of Object.entries(info.critical))assert.equal(hash(path.join(dir,name)),digest,'文件已变更 '+name);
const home=path.join(local,'sessions',info.tag);
for(const [k,v] of Object.entries({ARK_LAN_LOG:'logs/server.log',ARK_BALANCE_SETTINGS_DIR:'balance',ARK_UI_SETTINGS_DIR:'ui',ARK_REPLAY_DIR:'replays',ARK_MAP_STUDIO_DIR:'maps'})){
 let dst=path.join(home,v);fs.mkdirSync(k==='ARK_LAN_LOG'?path.dirname(dst):dst,{recursive:true});process.env[k]=dst;
}
const dst=path.join(home,'maps',path.basename(mapFile));
if(!fs.existsSync(dst)){
 const original=path.join(local,info.tag,'map.json');assert.equal(hash(original),info.mapFileSHA256);fs.copyFileSync(original,dst,fs.constants.COPYFILE_EXCL)
}
Object.assign(process.env,{ARK_BIND_HOST:'127.0.0.1',ARK_OPEN_BROWSER:'0',ARK_PUBLIC_MODE:'0',ARK_MANAGED_HOST:process.argv.includes('--managed-host')?'1':'0'});
console.log('镜潮水庭 · 本地审核预览，未正式发布。仅监听本机。');
process.chdir(dir);process.argv=[process.execPath,path.join(dir,'lan-server.cjs'),'--port',String(port)];require(process.argv[1]);
