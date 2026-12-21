'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const net = require('node:net');
const os = require('node:os');
const {spawn} = require('node:child_process');
const workflow = require('./workflow.cjs');

const root = path.resolve(__dirname, '..');
const profiles = {
  equip212: {port:28712, dir:'equip212', source:'docs/releases/EQUIP-212-source.json', label:'主动装备', bind:'0.0.0.0'},
  wall213: {port:28713, dir:'wall213', source:'docs/releases/WALL-213-source.json', label:'位移碰撞', bind:'127.0.0.1'},
  warm214: {port:28714, dir:'warm214', source:'docs/releases/WARM-214-source.json', label:'特效性能修复', bind:'127.0.0.1'}
};
const selection = Object.keys(profiles).filter(key => process.argv.includes('--'+key));
assert(selection.length <= 1, '只能启动一种试玩版本。');
const profile = profiles[selection[0] || 'equip212'];
const port = profile.port;
const local = 'http://127.0.0.1:' + port;
const filename = '/moba_single.html';
const playDirectory = path.join(root, '.local', profile.dir, 'play');
const hostRecord = path.join(playDirectory, 'host.json');

function lanAddresses() {
  // Prefer the player's physical Wi-Fi or Ethernet over VPN and VM adapters.
  const choices = Object.entries(os.networkInterfaces())
    .filter(([name]) => !/vpn|virtual|vEthernet|loopback|wsl|hyper-v|tun|tap|meta|tailscale|zerotier/i.test(name))
    .flatMap(([name, addresses]) => (addresses || [])
      .filter(a => a.family === 'IPv4' && !a.internal && !a.address.startsWith('169.254.'))
      .map(a => ({address:a.address,wifi:/wi-?fi|wireless|wlan|无线/i.test(name)})));
  return choices.sort((a,b) => Number(b.wifi) - Number(a.wifi)).map(v => v.address);
}
async function status() {
  try {
    const response = await fetch(local + '/api/status', {signal:AbortSignal.timeout(1000)});
    if (response.ok) {
      const build = (await response.json()).build;
      const html = await fetch(local + filename,{signal:AbortSignal.timeout(2000)});
      if (html.ok) return {build,entry:await html.text()};
    }
  } catch {}
  return null;
}
function vacant() {
  return new Promise(resolve => {
    const probe = net.createServer();
    probe.once('error', () => resolve(false));
    probe.listen(port, profile.bind, () => probe.close(() => resolve(true)));
  });
}
function existingHost(sourceSHA) {
  try {
    const record = JSON.parse(fs.readFileSync(hostRecord,'utf8'));
    if (record.sourceSHA256 !== sourceSHA || !Number.isSafeInteger(record.pid) || record.pid <= 0) return false;
    process.kill(record.pid,0);
    return true;
  } catch {return false;}
}
async function run() {
  const state = JSON.parse(fs.readFileSync(path.join(root,'docs/project-state.json'),'utf8'));
  const candidate = [state.candidate,...(state.localPreviewHistory || [])].find(c => c?.source === profile.source);
  assert(candidate, profile.label+'试玩候选尚未登记。');
  const ctx = workflow.context(root,candidate);
  const game = workflow.verifyGame(path.join(root,candidate.game),ctx,{full:false});
  fs.mkdirSync(playDirectory,{recursive:true});
  const matches = async () => {
    const current = await status();
    return current?.build === ctx.meta.build && current.entry.includes('data-runtime-05="assets/'+ctx.meta.runtime+'"');
  };
  if (!existingHost(candidate.sourceSHA256) || !await matches()) {
    assert(await vacant(), port+' 端口已被占用，本次未启动试玩。');
    const env = {...process.env, ARK_BIND_HOST:profile.bind, ARK_PUBLIC_MODE:'0', ARK_OPEN_BROWSER:'0', ARK_LAN_LOG:path.join(playDirectory,'server.log')};
    for (const key of ['MAP_STUDIO','UI_SETTINGS','REPLAY','BALANCE_SETTINGS']) env['ARK_'+key+'_DIR']=path.join(playDirectory,key.toLowerCase());
    const child = spawn(process.execPath,[path.join(game,'lan-server.cjs'),'--port',String(port)],{cwd:playDirectory,env,detached:true,stdio:'ignore',windowsHide:true});
    child.unref();
    let ready = false;
    for(let attempt=0; attempt<35; attempt++){
      if(child.exitCode !== null) break;
      if(await matches()){ready=true;break;}
      await new Promise(done=>setTimeout(done,180));
    }
    assert(ready && child.pid && child.exitCode === null, '启动试玩失败。请检查试玩目录的 server.log。');
    fs.writeFileSync(hostRecord,JSON.stringify({pid:child.pid,port,sourceSHA256:candidate.sourceSHA256,startedAt:new Date().toISOString()},null,2)+'\n');
  }
  console.log(profile.label+'本地试玩（候选版）');
  console.log('电脑：' + local + filename);
  if (profile.bind === '0.0.0.0') for (const a of lanAddresses()) console.log('同一局域网的手机：http://' + a + ':' + port + filename);
  if(process.argv.includes('--open')) {
    const browser=spawn('explorer.exe',[local+filename],{stdio:'ignore',windowsHide:true,detached:true});
    browser.unref();
  }
}
run().catch(error=>{console.error(error.message);process.exitCode=1;});
