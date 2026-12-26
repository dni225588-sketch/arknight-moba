'use strict';
// REL-225-01. Run the existing u11 interaction tests on the *actual* merged game.
// node tools/ui225.cjs <new-run-id> [all|prepare|buttons|icons|sound|buttons-match|hall] [pc-prts|mobile-prts|...]
// The five upstream files stay immutable. Keep generated, hashed test scripts alongside the evidence.
// No game, clock, animation or action injections. Local Web Audio monitoring does not change system volume.
const fs=require('node:fs'), path=require('node:path'), assert=require('node:assert/strict');
const {spawnSync}=require('node:child_process');
const W=require('./workflow.cjs');
const root=path.resolve(__dirname,'..');
const [run,suite='all',only]=process.argv.slice(2);
const harnesses={
  buttons:['test-buttons224.cjs','0a4e6fbe3be64a8e3adac3c50a46aabcb8adcbc82df3fe24df0e624463c2d95a'],
  icons:['test-buttons224-icons.cjs','98beff4e68ee66b6cd418eae679574a7d616264ee2740ad4aa6ab84744715c3d'],
  sound:['check-hall223-audio.cjs','34078491c52711e20ed86e8d1455bb40f184b3246b3f65d393ed38dcd5fdfdb2'],
  'buttons-match':['test-buttons224-match.cjs','dd575be684cdc88076d844fe1e6b6cad042700e47b715a7783a722c6051c0b03'],
  hall:['test-hall223.cjs','7523a09ef00e5fe869eebd6de02c1519c8853a4b9a11807040ad0e02c0657e64']
};
assert(run&&/^[a-zA-Z0-9][\w-]{0,48}$/.test(run)&&process.argv.length<=5,'Expected a new run id');
assert(['all','prepare',...Object.keys(harnesses)].includes(suite));
assert(!only || /^(pc|mobile)-(prts|champion|industrial|sanctum)$/.test(only));
const base=path.join(root,'reports/rel225/ui',run);
const scripts=path.join(base,'scripts');
fs.mkdirSync(scripts,{recursive:true});
function toPcm() {
  // Runs in the headless browser. Decode actual monitoring streams for review as PCM.
  window.decode225=async(encoded)=>{
    const bytes=Uint8Array.from(atob(encoded),ch=>ch.charCodeAt(0));
    const ctx=new OfflineAudioContext(1,48000,48000);
    const audio=await ctx.decodeAudioData(bytes.buffer),samples=audio.getChannelData(0);
    const raw=new Int16Array(samples.length);
    let power=0,peak=0;
    for(let i=0;i<samples.length;i++){
      const v=samples[i];power+=v*v;peak=Math.max(peak,Math.abs(v));
      raw[i]=Math.round(Math.max(-1,Math.min(1,v))*32767);
    }
    const pcm=new Uint8Array(raw.buffer);
    let s='';for(let i=0;i<pcm.length;i+=32768)s+=String.fromCharCode(...pcm.subarray(i,i+32768));
    return {pcm:btoa(s),rate:audio.sampleRate,duration:audio.duration,peak,rms:Math.sqrt(power/samples.length)};
  };
}
async function writePcm(page,dir,report,name,encoded){
  const sample=typeof encoded==='string'?await page.evaluate(s=>window.decode225(s),encoded):encoded;
  const data=Buffer.from(sample.pcm,'base64');delete sample.pcm;
  const h=Buffer.alloc(44);h.write('RIFF',0);h.writeUInt32LE(36+data.length,4);h.write('WAVEfmt ',8);
  h.writeUInt32LE(16,16);h.writeUInt16LE(1,20);h.writeUInt16LE(1,22);h.writeUInt32LE(sample.rate,24);
  h.writeUInt32LE(sample.rate*2,28);h.writeUInt16LE(2,32);h.writeUInt16LE(16,34);h.write('data',36);h.writeUInt32LE(data.length,40);
  const bytes=Buffer.concat([h,data]),file=name+'.wav';
  fs.writeFileSync(path.join(dir,file),bytes,{flag:'wx'});
  (report.recordings??=[]).push({...sample,file,sha256:W.sha(bytes),bytes:bytes.length});
  assert(sample.duration>.15&&sample.peak>.001&&sample.rms>.0001,'Recorded audio was silent');
}
function monitorCues(){
  const forward=AudioNode.prototype.connect;
  const expected={55:'combat',94:'tap',118:'tab',153:'select',236:'confirm',150:'back',164:'alert'};
  AudioNode.prototype.connect=function(...args){
    const result=forward.apply(this,args);
    const label=this.buffer&&expected[Math.round(this.buffer.duration*1000)];
    if(this instanceof AudioBufferSourceNode&&args[0] instanceof GainNode&&this.buffer?.numberOfChannels===1&&label){
      const state=window.cueMonitor225??={sources:[],nodes:new WeakSet(),out:this.context.createMediaStreamDestination()};
      if(!state.nodes.has(args[0])){forward.call(args[0],state.out);state.nodes.add(args[0]);state.gain=args[0];}
      const gain=args[0].gain.value;
      state.sources.push({label,at:this.context.currentTime,level:gain,expectedPeak:gain*Math.max(...this.buffer.getChannelData(0).map(Math.abs))});
    }
    return result;
  };
}
async function recordStart(page) {
  await page.waitForFunction(()=>window.cueMonitor225?.out,null,{timeout:4000});
  await page.evaluate(async()=>{
    const state=window.cueMonitor225;
    state.sources=[];
    // A single 55 ms combat tick can yield an undecodable partial Opus frame.
    // Copy raw PCM post gain to an independent monitor whose output is silent.
    const ac=state.gain.context;
    if(!ac.audioWorklet || ac.state!=='running')throw Error('Audio worklet not available');
    const code=[
      "class Capture225 extends AudioWorkletProcessor{",
      " constructor(){super();this.pcm=new Float32Array(sampleRate*45);this.n=0;",
      "  this.port.onmessage=()=>{const buf=this.pcm.slice(0,this.n);this.port.postMessage({buf,over:this.over},[buf.buffer]);};}",
      " process(inputs,outputs){const ch=inputs[0][0],size=outputs[0][0].length;",
      "  if(this.n+size>this.pcm.length){this.over=true;return false;}",
      "  if(ch)this.pcm.set(ch,this.n);this.n+=size;return true;}",
      "}",
      "registerProcessor('cue-capture-225',Capture225);"
    ].join('\n');
    const url=URL.createObjectURL(new Blob([code],{type:'application/javascript'}));
    try{await ac.audioWorklet.addModule(url)}finally{URL.revokeObjectURL(url)}
    const tap=state.tap=new AudioWorkletNode(ac,'cue-capture-225',{numberOfInputs:1,numberOfOutputs:1,outputChannelCount:[1]});
    state.gain.connect(tap);tap.connect(ac.destination);
  });
  await page.waitForTimeout(230);
}
async function recordStop(page,dir,report,kind){
  await page.waitForTimeout(360);
  const rec=await page.evaluate(async()=>{
    const state=window.cueMonitor225,tap=state.tap;
    const captured=await new Promise((ok,fail)=>{
      const timer=setTimeout(()=>fail(Error('Audio worklet readback timeout')),5000);
      tap.port.onmessage=e=>{clearTimeout(timer);ok(e.data)};tap.port.postMessage('flush');
    });
    state.gain.disconnect(tap);tap.disconnect();tap.port.close();
    if(captured.over)throw Error('Audio monitor overflow');
    const rate=tap.context.sampleRate,raw=new Int16Array(captured.buf.length);
    let energy=0,peak=0,j=0;
    for(const v of captured.buf){
      energy+=v*v;peak=Math.max(peak,Math.abs(v));
      raw[j++]=Math.round(Math.max(-1,Math.min(1,v))*32767);
    }
    let text='';const bytes=new Uint8Array(raw.buffer);
    for(let i=0;i<bytes.length;i+=32768)text+=String.fromCharCode(...bytes.subarray(i,i+32768));
    const data={rate,duration:j/rate,peak,rms:Math.sqrt(energy/j),pcm:btoa(text),mode:'post-gain-AudioWorklet-PCM'};
    return {data,sources:state.sources,state:window.__BUTTONS224.state()};
  });
  await writePcm(page,dir,report,kind,rec.data);
  report.feedback={sources:rec.sources,state:rec.state};
  assert.equal(rec.sources.filter(s=>s.label===kind&&s.level>0).length,1,'Expected one audible '+kind);
  if(rec.sources.length===1)assert(Math.abs(rec.data.peak-rec.sources[0].expectedPeak)<.0001,'Audio worklet lost the cue attack');
  assert.equal(rec.state.last,kind);
  assert.equal(rec.state.active,0);
}
function prepare(name){
  const [file,digest]=harnesses[name],input=path.join(root,'tools',file);
  assert.equal(W.fileHash(input),digest,'Upstream harness changed: '+file);
  let s=fs.readFileSync(input,'utf8').replace(/\r\n/g,'\n');
  function replace(before,after) {
    assert.equal(s.split(before).length,2,file+' harness change at '+before.slice(0,90));
    s=s.replace(before,()=>after);
  }
  replace(String.raw`/^u[1-9]\d*$/.test(tag)`, "tag==='2.1.0'");
  replace("const info = read(path.join(root, '.local/ui221', tag + '.json'));\nassert(info.tag === tag && info.game === '.local/ui221/' + tag + '/game' && info.preview && !info.formalRelease);",
    "const info=read(path.join(root,'docs/project-state.json')).candidate;\nassert.equal(info.game,'.local/rel225/game');assert.equal(info.version,tag);assert.equal(info.source,'docs/releases/2.1.0-source.json');");
  replace('const ctx = W.context(root, info);',[
    'const ctx = W.context(root, info);',
    "const u11=read(path.join(root,'docs/releases/UI-224-u11-source.json'));",
    "assert.equal(W.fileHash(path.join(root,'docs/releases/UI-224-u11-source.json')),'de8e7ef72af7411552c1580e3d6d06bdf0a94d250d21cb9db0070cc37edd7411');",
    'assert.deepEqual(ctx.meta.summonerIcons,u11.summonerIcons);assert.equal(ctx.meta.menuSong,u11.menuSong);',
    "assert.equal(W.fileHash(path.join(root,info.game,'assets',ctx.meta.menuSong)),ctx.inventory.files['assets/'+ctx.meta.menuSong].sha256);",
  ].join('\n'));
  replace("'reports/ui221', tag","'reports/rel225/ui', "+JSON.stringify(run));
  replace("const harnessSHA256 = W.fileHash(__filename);",[
    "const harnessSHA256 = W.fileHash(__filename);",
    "const release225={release:tag,taskId:'REL-225',requirementId:'REL-225-01',adapterSHA256:"+JSON.stringify(W.fileHash(__filename))+",upstream:"+JSON.stringify(file)+",upstreamSHA256:"+JSON.stringify(digest)+"};",
    toPcm.toString(),writePcm.toString(),monitorCues.toString(),recordStart.toString(),recordStop.toString()
  ].join('\n'));
  replace('fs.mkdirSync(dir,', "assert(!fs.existsSync(dir),'Evidence exists: '+dir);fs.mkdirSync(dir,");
  replace("page.on('pageerror'", "await page.addInitScript(toPcm);page.on('pageerror'");
  s=s.replace(/schema:\s*1,/, 'schema:1,...release225,').replace(/__dirname/g,"path.join(process.cwd(),'tools')")
     .replace("require('./workflow.cjs')","require(path.join(process.cwd(),'tools/workflow.cjs'))")
     .replace("require('./browser-dependencies.cjs')","require(path.join(process.cwd(),'tools/browser-dependencies.cjs'))");
  if(name==='buttons'){
    replace("info.critical['PRTS地图编辑器.html']", "ctx.inventory.files['PRTS地图编辑器.html'].sha256");
    replace("origin+'/?map='+map+'&mapArt184=laterano216&mobile='+Number(mobile)","origin+'/?map='+map+(mobile?'&mobile=1':'')");
    replace("const bytes=Buffer.from(sample.encoded", "await writePcm(page,dir,r,'buttons',sample.encoded);const bytes=Buffer.from(sample.encoded");
    replace("await hit('#uRole221-0');", "assert.equal((await state()).level,55);await hit('#uRole221-0');");
    replace("await hit('#fit');", "await shot('editor.png');await hit('#fit');");
    replace("await hit('#uReset221');","await hit('#uReset221');assert.equal((await state()).last,'alert');");
  }else if(name==='sound'){
    replace("origin+'/?'+(mobile?'':'map='+retired+'&')+'mapArt184=laterano216&mobile='+Number(mobile)","origin+'/' + (mobile?'?mobile=1':'?map='+retired)");
    replace("const data=Buffer.from(sample.encoded", "await writePcm(page,dir,r,'main',sample.encoded);const data=Buffer.from(sample.encoded");
  }else if(name==='icons'||name==='hall'){
    replace("origin+'/?map='+id+'&mapArt184='+art+'&mobile='+Number(mobile)", "origin+'/?map='+id+(mobile?'&mobile=1':'')");
    if(name==='icons'){
      replace("await localAssets(page,report);","await localAssets(page,report);if(theme==='prts')await page.addInitScript(monitorCues);");
      replace("await click('#draftQuick149s');await wait('#matchDeployment');",
        "if(theme==='prts')await recordStart(page);await click('#draftQuick149s');await wait('#matchDeployment');if(theme==='prts')await recordStop(page,dir,report,'confirm');");
    }
  }else{
    replace("origin + '/?map=' + mapId + '&mapArt184=' + art + '&mobile=' + Number(mobile) + '&expTest=1'", "origin + '/' + (mobile?'?mobile=1':'')");
    replace("await enter(page, report, capture);", "await page.addInitScript(monitorCues);await enter(page, report, capture);");
    replace("if (await page.locator(card).isVisible()) await press(card);",[
      "await page.waitForFunction(()=>document.getElementById('uArt221')?.naturalWidth>0);",
      "await page.waitForTimeout(550);",
      "report.fresh=await page.evaluate(()=>({url:location.href,theme:window.__UI20.theme,selection:window.__STUDIO157.state(),art:window.MAP_ART184.active,test:!!window.__V23.test}));",
      "assert(!report.fresh.test);assert.equal(report.fresh.art,art);assert.equal(report.fresh.theme,'prts');assert.equal(report.fresh.selection.map,'sanctuary-forest-185');",
      "await capture('fresh.png',report.fresh);",
      "if(report.mobile&&!await page.locator(card).isVisible())await press('#mobileMap152');",
      "await press(card);await page.waitForTimeout(360);",
      "await capture('duel-picker.png');",
      "if(report.mobile&&await page.locator('#mobileDrawerBack152 button').isVisible())await press('#mobileDrawerBack152 button');"
    ].join('\n'));
    replace("report.menu = await page.evaluate(() => ({",[
      "await press('#trainingEntry176');",
      "await page.waitForURL(url=>url.searchParams.get('map')===mapId,{timeout:95000,waitUntil:'domcontentloaded'});",
      "await page.waitForFunction(()=>window.__EXPANSION?.inspect().lan.snapshot?.training176?.enabled&&document.getElementById('trainingPanel176')?.getClientRects().length && document.documentElement.classList.contains('trainingActive176'),null,{timeout:155000});",
      "report.trainingUrl=page.url();assert(!/[?&](?:mapArt184|expTest)=/.test(report.trainingUrl));",
      "assert.equal(report.actualRuntime, report.runtimeSHA256);assert.equal(report.actualHTML, report.htmlSHA256);",
      "report.menu = await page.evaluate(() => ({"
    ].join('\n'));
    replace("  await press('#trainingEntry176');\n  await page.waitForFunction(() => window.__TRAINING176_UI?.state().active", "  await page.waitForFunction(() => document.documentElement.classList.contains('trainingActive176') && document.getElementById('trainingPanel176')?.getClientRects().length");
    replace("window.__TRAINING176_UI.state().training.controls.minions","document.getElementById('trainingMinions176')?.getAttribute('aria-pressed')==='true' && window.__EXPANSION.inspect().lan.snapshot?.training176?.controls.minions");
    replace("!window.__TRAINING176_UI.state().open && window.__V23.test.match().t > 5.5","document.getElementById('trainingPanel176').hidden && document.documentElement.classList.contains('trainingActive176') && window.__EXPANSION.inspect().lan.snapshot?.time>5.5");
    replace("window.__TRAINING176_UI.state().active","document.documentElement.classList.contains('trainingActive176')&&!document.getElementById('trainingToggle176')?.hidden");
    replace("await page.waitForFunction(()=>window.__BUTTONS224?.state().enabled",[
      "report.postNavigation=await page.evaluate(()=>({music:__PRESENTATION.music(),button:__BUTTONS224.state()}));",
      "// Map change triggered a real navigation. This fresh Document requires a trusted gesture to unlock audio.",
      "const panel225=page.locator('#trainingPanel176'), gesture225={position:{x:12,y:10},timeout:8500};",
      "if(report.mobile)await panel225.tap(gesture225);else await panel225.click(gesture225);",
      "await page.waitForFunction(()=>window.__BUTTONS224?.state().enabled"
    ].join('\n'));
    replace("await testGestures(page,report,capture);",[
      "await recordStart(page);await testGestures(page,report,capture);await recordStop(page,dir,report,'combat');",
      "const pressExit=async s=>report.mobile?page.locator(s).tap({timeout:12000}):page.locator(s).click({timeout:12000});",
      "await pressExit('#trainingToggle176');await pressExit('[data-training-action=exit]');",
      "await page.waitForFunction(()=>!window.__EXPANSION.inspect().lan.active&&!window.__EXPANSION.inspect().lan.snapshot&&!document.documentElement.classList.contains('trainingActive176')&&document.getElementById('trainingToggle176')?.hidden&&document.getElementById('select')?.getClientRects().length&&document.getElementById('trainingPanel176')?.hidden&&window.__PRESENTATION.hall().playing&&!window.__PRESENTATION.music().playing,null,{timeout:18000});",
      "report.exit=await page.evaluate(()=>({hall:__PRESENTATION.hall(),game:__PRESENTATION.music(),buttons:__BUTTONS224.state()}));await capture('12-return.png',report.exit);"
    ].join('\n'));
  }
  assert(!s.includes('.local/ui221')&&!s.includes('reports/ui221')&&!s.includes('mapArt184=laterano216')&&!s.includes('&expTest=1'));
  const target=path.join(scripts,name+'.cjs');
  if(fs.existsSync(target))assert.equal(W.fileHash(target),W.sha(s));else fs.writeFileSync(target,s,{flag:'wx'});
  const check=spawnSync(process.execPath,['--check',target],{stdio:'inherit',cwd:root});
  assert.equal(check.status,0);
  return target;
}
for(const name of ['all','prepare'].includes(suite)?Object.keys(harnesses):[suite]){
  const file=prepare(name);
  if(suite==='prepare')continue;
  const runTest=spawnSync(process.execPath,[file,'2.1.0',...(only?[only]:[])],{stdio:'inherit',cwd:root});
  if(runTest.status!==0)process.exitCode=1;
}

