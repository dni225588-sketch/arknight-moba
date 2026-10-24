'use strict';
// Actual generated LAN server on an ephemeral loopback port. No browser, game
// writes, saved user maps, global balance files or LAN-facing test listener.
const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),net=require('node:net');
const assert=require('node:assert/strict'),crypto=require('node:crypto'),{spawn}=require('node:child_process');
const root=path.resolve(__dirname,'..'),layout=require('../art-source/verdant185/layout.cjs');
const hash=x=>crypto.createHash('sha256').update(JSON.stringify(x)).digest('hex');
function geometry(map,solids){return {halfX:map.halfX,halfZ:map.halfZ,allyBase:map.allyBase,enemyBase:map.enemyBase,lanes:map.lanes,walls23:map.walls23,camps:map.camps,objectives:map.objectives,fountains28:map.fountains28,solids};}
if(process.argv.includes('--worker')){
  const original=net.Server.prototype.listen;
  net.Server.prototype.listen=function(...args){
    assert.equal(args[1],'0.0.0.0','Unexpected generated server listener contract');
    args[0]=0;args[1]='127.0.0.1';
    this.once('listening',()=>process.stdout.write('VERDANT185_READY '+JSON.stringify({port:this.address().port,address:this.address().address})+'\n'));
    return original.apply(this,args);
  };
  process.env.ARK_OPEN_BROWSER='0';
  require(path.join(root,'game/lan-server.cjs'));
}else main().catch(e=>{console.error(e.stack||e.message);process.exitCode=1;});
async function main(){
  const config=JSON.parse(fs.readFileSync(path.join(root,'game/lan-config.json'),'utf8'));
  assert(config.maps17?.[layout.ID],'Build the generated 185 game before running this check.');
  assert.equal(config.map.id,layout.ID);
  const tempRoot=fs.mkdtempSync(path.join(os.tmpdir(),'ark-verdant185-server-'));
  const env={...process.env,ARK_LAN_LOG:path.join(tempRoot,'server.log'),ARK_BALANCE_SETTINGS_DIR:path.join(tempRoot,'balance'),ARK_MAP_STUDIO_DIR:path.join(tempRoot,'maps'),ARK_UI_SETTINGS_DIR:path.join(tempRoot,'ui'),ARK_REPLAY_DIR:path.join(tempRoot,'replays'),ARK_OPEN_BROWSER:'0',ARK_MANAGED_HOST:'1'};
  const child=spawn(process.execPath,[__filename,'--worker','--port','0','--managed-host'],{cwd:root,env,windowsHide:true,stdio:['ignore','pipe','pipe']});
  let output='',errors='',closed=false;child.on('close',()=>{closed=true;});child.stderr.on('data',b=>{errors+=b.toString();});
  const report={passed:false,checkedAt:new Date().toISOString(),listener:'127.0.0.1:ephemeral',checks:[],maps:[]};
  try{
    const address=await new Promise((resolve,reject)=>{
      const timeout=setTimeout(()=>reject(Error('LAN test startup timeout: '+errors)),20000);
      child.on('error',e=>{clearTimeout(timeout);reject(e);});
      child.on('exit',code=>{clearTimeout(timeout);reject(Error('LAN server exited '+code+': '+errors));});
      child.stdout.on('data',b=>{output+=b.toString();const m=output.match(/VERDANT185_READY (\{[^\n]+\})/);if(m){clearTimeout(timeout);resolve(JSON.parse(m[1]));}});
    });
    assert.equal(address.address,'127.0.0.1');const base='http://127.0.0.1:'+address.port;
    async function api(route,data,token,{reject=false}={}){
      const response=await fetch(base+route,{method:data===undefined?'GET':'POST',headers:{'Content-Type':'application/json',Origin:base,...(token?{Authorization:'Bearer '+token}:{})},body:data===undefined?undefined:JSON.stringify(data),signal:AbortSignal.timeout(15000)});
      const result=await response.json();if(reject){assert(!response.ok,'Expected request to be rejected');return result;}
      assert(response.ok,route+': '+(result.error||response.status));return result;
    }
    const status=await api('/api/status');for(const id of [layout.ID,layout.OLD_ID])assert(status.maps.some(m=>m.id===id));report.checks.push('Server exposes both official map IDs');
    const catalog=await api('/api/editor/catalog');for(const id of [layout.ID,layout.OLD_ID])assert(catalog.maps[id]);report.checks.push('Editor HTTP catalog exposes both maps');
    async function checkRoomMap(roomToken,id){const c=await api('/api/config',{},roomToken),expected=config.maps17[id];assert.equal(c.map.id,id);assert.equal(c.map.halfX,expected.map.halfX);assert.equal(hash(geometry(c.map,c.solids)),hash(geometry(expected.map,expected.solids)));return c;}
    const host=await api('/api/create',{name:'Layout185 QA',hero:'ulpian',fillAI:false,bpEnabled:false,dev:true});assert.equal(host.room.mapId,layout.ID);await checkRoomMap(host.token,layout.ID);report.checks.push('New room default receives new dimensions and collision');
    const guest=await api('/api/join',{code:host.room.code,name:'Layout185 peer',hero:'surtr',team:'E'});await checkRoomMap(guest.token,layout.ID);
    await api('/api/options',{mapId:layout.OLD_ID},guest.token,{reject:true});report.checks.push('Non-host cannot replace room geometry');
    for(const id of [layout.OLD_ID,layout.ID]){const result=await api('/api/options',{mapId:id},host.token);assert.equal(result.room.mapId,id);const a=await checkRoomMap(host.token,id),b=await checkRoomMap(guest.token,id);assert.equal(hash(geometry(a.map,a.solids)),hash(geometry(b.map,b.solids)));report.maps.push({id,width:a.map.halfX*2,collisionCount:a.solids.length,geometrySHA256:hash(geometry(a.map,a.solids))});}
    report.checks.push('Room map switching synchronizes host/guest width and exact collision');
    const legacy=await api('/api/create',{mapId:layout.OLD_ID,name:'Legacy QA',hero:'ulpian',fillAI:false,bpEnabled:false,dev:true});assert.equal(legacy.room.mapId,layout.OLD_ID);await checkRoomMap(legacy.token,layout.OLD_ID);report.checks.push('Explicit old map creation retains 256 geometry');
    const save=await api('/api/editor/map',catalog.maps[layout.ID]);assert.equal(save.id,'custom-'+layout.ID);assert.equal(save.source,layout.ID);
    const saved=await api('/api/editor/map?base='+layout.ID);assert.equal(saved.map.id,save.id);assert.equal(saved.map.sourceMapId157,layout.ID);assert.equal(saved.map.halfX,147.2);assert.deepEqual(saved.map.walls23,config.maps17[layout.ID].map.walls23);assert.deepEqual(saved.map.solids23,config.maps17[layout.ID].solids);report.checks.push('Actual editor save roundtrips expanded custom ID and collision into isolated temp directory');
    const custom=await api('/api/create',{mapId:save.id,name:'Custom QA',hero:'ulpian',fillAI:false,bpEnabled:false,dev:true});const c=await api('/api/config',{},custom.token);assert.equal(c.map.id,save.id);assert.equal(c.map.halfX,147.2);assert.deepEqual(c.solids,config.maps17[layout.ID].solids);report.checks.push('Room can select expanded editor map without falling back to old map');
    await api('/api/ready',{ready:true},legacy.token);const started=await api('/api/start',{skipBP:true},legacy.token);assert(started.room.started);await api('/api/options',{mapId:layout.ID},legacy.token,{reject:true});await checkRoomMap(legacy.token,layout.OLD_ID);report.checks.push('Started match rejects geometry replacement');
    report.passed=true;
    const option=process.argv.find(v=>v.startsWith('--report='));if(option){const dest=path.resolve(option.slice('--report='.length));assert(!dest.startsWith(path.join(root,'game')+path.sep),'Report must not be inside game');fs.mkdirSync(path.dirname(dest),{recursive:true});fs.writeFileSync(dest,JSON.stringify(report,null,2)+'\n');}
    console.log(JSON.stringify(report,null,2));
  }finally{
    if(!closed)child.kill();await new Promise(resolve=>{if(closed)return resolve();child.once('close',resolve);setTimeout(resolve,5000).unref();});
    // Verify the absolute delete target belongs to this mkdtemp invocation.
    const absolute=path.resolve(tempRoot),tempBase=path.resolve(os.tmpdir());assert.equal(path.dirname(absolute),tempBase);assert(path.basename(absolute).startsWith('ark-verdant185-server-'));if(closed)fs.rmSync(absolute,{recursive:true,force:true});
  }
}
