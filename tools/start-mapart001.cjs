'use strict';
const fs=require('node:fs'), path=require('node:path'), assert=require('node:assert/strict');
const W=require('./workflow.cjs'), root=path.resolve(__dirname,'..');
const tag=process.argv[2]||'b1', port=Number(process.argv[3]||19770);
assert(/^b[1-9]\d*$/.test(tag)&&Number.isInteger(port)&&port>=1024&&port<=65535);
const prefix='docs/releases/MAP-ART-001-'+tag, source=prefix+'-source.json', inventory=prefix+'-files.json';
const meta=JSON.parse(fs.readFileSync(path.join(root,source)));
assert(meta.previewId==='MAP-ART-001'&&meta.preview&&!meta.formalRelease);
const hash=file=>W.fileHash(path.join(root,file));
const ctx=W.context(root,{version:meta.version,source,inventory,sourceSHA256:hash(source),inventorySHA256:hash(inventory)});
const game=W.verifyGame(path.join(root,meta.game),ctx,{full:true});
for(const [file,expected] of Object.entries(meta.sourceBuildInputs))assert.equal(hash(file),expected,file);
const state=path.join(root,'.local/mapart001/host-'+port);
for(const [key,name] of Object.entries({ARK_LAN_LOG:'logs/server.log',ARK_BALANCE_SETTINGS_DIR:'balance',ARK_MAP_STUDIO_DIR:'maps',ARK_UI_SETTINGS_DIR:'ui',ARK_REPLAY_DIR:'replays'})){
  const dest=path.join(state,name);fs.mkdirSync(key==='ARK_LAN_LOG'?path.dirname(dest):dest,{recursive:true});process.env[key]=dest;
}
Object.assign(process.env,{ARK_BIND_HOST:'127.0.0.1',ARK_OPEN_BROWSER:'0',ARK_PUBLIC_MODE:'0',ARK_MANAGED_HOST:'0'});
const server=path.join(game,'lan-server.cjs');process.chdir(game);process.argv=[process.execPath,server,'--port',String(port)];
require(server);
