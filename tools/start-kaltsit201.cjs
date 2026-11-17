'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const root=path.resolve(__dirname,'..'),game=path.join(root,'.local/kaltsit201/game'),report=JSON.parse(fs.readFileSync(path.join(root,'reports/kaltsit201/build.json')));
const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
assert(report.developmentCandidate&&report.version==='2.0.1');
for(const n of ['lan-core.cjs','lan-config.json','lan-server.cjs','moba_single.html'])assert.equal(sha(fs.readFileSync(path.join(game,n))),report.rootFiles[n].sha256,n+' changed since candidate build');
const data=path.join(root,'.local/kaltsit201/state');
for(const[k,p]of Object.entries({ARK_LAN_LOG:path.join(data,'logs/server.log'),ARK_BALANCE_SETTINGS_DIR:path.join(data,'balance'),ARK_MAP_STUDIO_DIR:path.join(data,'maps'),ARK_UI_SETTINGS_DIR:path.join(data,'ui'),ARK_REPLAY_DIR:path.join(data,'replays')})){process.env[k]||=p;fs.mkdirSync(k==='ARK_LAN_LOG'?path.dirname(process.env[k]):process.env[k],{recursive:true});}
process.env.ARK_BIND_HOST='127.0.0.1';process.env.ARK_OPEN_BROWSER='0';
const server=path.join(game,'lan-server.cjs');process.chdir(game);process.argv=[process.execPath,server,...(process.argv.length>2?process.argv.slice(2):['--port','18999'])];require(server);
