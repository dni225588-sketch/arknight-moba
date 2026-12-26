'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),W=require('./workflow.cjs');
const root=path.resolve(__dirname,'..'),a={};
for(const x of process.argv.slice(2)){const m=/^--(port|tag)=(.+)$/.exec(x);assert(m&&!Object.hasOwn(a,m[1]));a[m[1]]=m[2];}
const tag=a.tag||'b1',port=Number(a.port||19746);assert(/^b[1-9][0-9]*$/.test(tag));assert(Number.isInteger(port)&&port>=1024&&port<=65535);
const source='docs/releases/PERF-004-'+tag+'-source.json',inventory='docs/releases/PERF-004-'+tag+'-files.json',meta=JSON.parse(fs.readFileSync(path.join(root,source)));
assert(meta.preview===true&&meta.formalRelease===false&&meta.previewId==='PERF-004');
const entry={version:meta.version,source,inventory,sourceSHA256:W.fileHash(path.join(root,source)),inventorySHA256:W.fileHash(path.join(root,inventory))};
W.verifyGame(path.join(root,meta.game),W.context(root,entry),{full:true});
for(const [p,h] of Object.entries(meta.sourceBuildInputs))assert.equal(W.fileHash(path.join(root,p)),h,'Maintenance input changed '+p);
const state=path.join(root,'.local/performance206/server-state-'+port);
for(const [k,p] of Object.entries({ARK_LAN_LOG:'logs/server.log',ARK_BALANCE_SETTINGS_DIR:'balance',ARK_MAP_STUDIO_DIR:'maps',ARK_UI_SETTINGS_DIR:'ui',ARK_REPLAY_DIR:'replays'})){
 const f=path.join(state,p);fs.mkdirSync(k==='ARK_LAN_LOG'?path.dirname(f):f,{recursive:true});process.env[k]=f;
}
Object.assign(process.env,{ARK_BIND_HOST:'127.0.0.1',ARK_OPEN_BROWSER:'0',ARK_PUBLIC_MODE:'0',ARK_MANAGED_HOST:'0'});
const game=path.join(root,meta.game),server=path.join(game,'lan-server.cjs');process.chdir(game);process.argv=[process.execPath,server,'--port',String(port)];
console.log(JSON.stringify({url:'http://127.0.0.1:'+port+'/',preview:true,formalRelease:false,source,runtimeSHA256:meta.runtimeSHA256}));require(server);
