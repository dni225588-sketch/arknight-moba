'use strict';
// Local preview only. Never launches the user's browser or binds a public host.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),root=path.resolve(__dirname,'..');
function parseArgs(args,defaultPort=19007){let text;for(let i=0;i<args.length;i++){const arg=args[i];assert(text===undefined,'Only one --port is allowed');if(arg==='--port'){assert(i+1<args.length,'--port needs a value');text=args[++i];}else{const m=arg.match(/^--port=(.+)$/);assert(m,'Use --port <loopback-port>');text=m[1];}}const port=Number(text??defaultPort);assert(Number.isInteger(port)&&port>=1024&&port<=65535,'Valid explicit local port required');return{port};}
function start(args=process.argv.slice(2)){
assert.equal(Number(process.versions.node.split('.')[0]),22,'Use the fixed Node.js22 toolchain');
const {port}=parseArgs(args);
const spec=JSON.parse(fs.readFileSync(path.join(root,'art-source/performance204/spec.json'))),verified=require('./build-performance204.cjs').verifyPreview({});
assert.equal(spec.defaultPort,19007,'Update the parser default together with preview specification');
const state=path.join(root,'.local/performance204/state');for(const[k,n]of Object.entries({ARK_LAN_LOG:'logs/server.log',ARK_BALANCE_SETTINGS_DIR:'balance',ARK_MAP_STUDIO_DIR:'maps',ARK_UI_SETTINGS_DIR:'ui',ARK_REPLAY_DIR:'replays'})){const p=path.join(state,n);process.env[k]=p;fs.mkdirSync(k==='ARK_LAN_LOG'?path.dirname(p):p,{recursive:true});}
process.env.ARK_BIND_HOST='127.0.0.1';process.env.ARK_OPEN_BROWSER='0';const server=path.join(verified.game,'lan-server.cjs');process.chdir(verified.game);process.argv=[process.execPath,server,'--port',String(port),'--managed-host'];console.log(JSON.stringify({preview:true,formalRelease:false,url:'http://127.0.0.1:'+port+'/',runtimeSHA256:verified.runtimeSHA256,game:verified.game}));require(server);
}
if(require.main===module){try{start();}catch(e){console.error(e.stack);process.exitCode=1;}}
module.exports={parseArgs,start};
