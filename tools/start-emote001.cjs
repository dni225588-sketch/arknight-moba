'use strict';
// Explicit loopback preview, separate mutable state, no user-browser launch.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..');let port=19028,id='b3';
for(const a of process.argv.slice(2)){if(/^--port=\d+$/.test(a))port=Number(a.slice(7));else if(/^--id=b[1-9][0-9]*$/.test(a))id=a.slice(5);else throw Error('Use --port=19028 --id=b3');}
assert.equal(Number(process.versions.node.split('.')[0]),22);assert(Number.isInteger(port)&&port>=1024&&port<=65535);
const verified=require('./build-emote001.cjs').verify(id),game=path.join(root,verified.game),state=path.join(root,'.local/emote001/preview-state-'+port);
for(const[k,p]of Object.entries({ARK_LAN_LOG:'logs/server.log',ARK_BALANCE_SETTINGS_DIR:'balance',ARK_MAP_STUDIO_DIR:'maps',ARK_UI_SETTINGS_DIR:'ui',ARK_REPLAY_DIR:'replays'})){const file=path.join(state,p);fs.mkdirSync(k==='ARK_LAN_LOG'?path.dirname(file):file,{recursive:true});process.env[k]=file;}
process.env.ARK_BIND_HOST='127.0.0.1';process.env.ARK_OPEN_BROWSER='0';process.env.ARK_PUBLIC_MODE='0';process.env.ARK_MANAGED_HOST='0';
const server=path.join(game,'lan-server.cjs');process.chdir(game);process.argv=[process.execPath,server,'--port',String(port)];console.log(JSON.stringify({preview:true,formalRelease:false,url:'http://127.0.0.1:'+port+'/',game:verified.game,runtimeSHA256:verified.runtimeSHA256}));require(server);
