'use strict';
// FX251. Check immutable release inputs, live combat and native source evidence.
// A reviewer supplies qa-review.json after inspecting both layouts and listening.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const W=require('../workflow.cjs'),{browserCoreRange}=require('../add-theresis.cjs');
const root=path.resolve(__dirname,'../..'),stateFile='docs/project-state.json';
const read=p=>fs.readFileSync(p,'utf8'),json=p=>JSON.parse(read(p)),fmt=v=>JSON.stringify(v,null,2)+'\n',hash=W.fileHash;
const heroes=['qiubai','hellagur','chongyue','crownslayer'];
const required={'vfx-audio':heroes,platform:['pc','android'],'input-regression':['bindings']};
const speech=require('./voice-test.cjs');
const stages={
  qiubai:['attack','q','e','e-sheath','r'],
  hellagur:['attack','q','e','r'],
  chongyue:['attack','q','w','e','e-finish','r'],
  crownslayer:['attack','q','q-cut','w','e','r','r-explode']
};
const secondary={
  qiubai:{r:['snow']},hellagur:{r:['slash']},
  chongyue:{w:['drop'],r:['grab','slam']},crownslayer:{w:['land'],r:['smoke']}
};
function checkSource(state,ctx){
  const {meta,fp,inventory}=ctx,prev=state.latestNativeDelivery;
  assert.equal(prev.version,'2.5.0');
  assert.equal(prev.sourceSHA256,'cb4d1f782065f2e327bf578181980ff91fc8c0730460477f5db7f8f8d244db5b');
  assert.equal(prev.inventorySHA256,'67207116787b60db33cdfd4a4e70ed58bdd9b8c5581379bc08bf12863d4aaa51');
  for(const k of ['source','sourceSHA256','inventory','inventorySHA256'])assert.equal(meta.releaseInput[k],prev[k]);
  const old=W.context(root,prev);
  const sourceFile=p=>meta.game+'/'+p,oldFile=p=>old.meta.game+'/'+p;
  W.verifyGame(path.resolve(old.meta.game),old,{full:false});
  W.verifyGame(path.resolve(meta.game),ctx,{full:true});
  for(const [p,h] of Object.entries(meta.sourceBuildInputs))assert.equal(hash(p),h,p);
  const tested=json('.local/fx251/'+state.candidate.tag+'.json');
  assert.equal(tested.source,meta.testedCandidate);assert.equal(tested.sourceSHA256,meta.testedSHA256);
  assert.equal(tested.inventorySHA256,state.candidate.inventorySHA256);
  assert.deepEqual(W.context(root,tested).fp,fp);
  assert.deepEqual({...json(tested.source),testedCandidate:tested.source,testedSHA256:tested.sourceSHA256},meta);
  for(const k of ['coreSHA256','embeddedCoreSHA256','mapSHA256','solidsSHA256'])assert.equal(meta[k],old.meta[k],k);
  for(const m of [old.meta,meta]){
    const runtime=read(m.game+'/assets/'+m.runtime),p=browserCoreRange(runtime);
    assert.equal(W.sha(runtime.slice(p.bodyStart,p.bodyEnd)),m.embeddedCoreSHA256,'Embedded kernel '+m.version);
    assert.equal(hash(m.game+'/lan-core.cjs'),m.coreSHA256);
  }
  const cfg=json(sourceFile('lan-config.json'));
  assert.deepEqual(cfg,{...json(oldFile('lan-config.json')),version:meta.version,build:meta.build},'Gameplay configuration changed');
  const files=inventory.files,oldFiles=old.inventory.files;
  const manifest=json(sourceFile('assets-manifest.json')),assets=Object.keys(manifest).map(n=>'assets/'+n);
  assert.equal(assets.length,meta.assets);
  assert.equal(assets.reduce((n,p)=>n+files[p].bytes,0),meta.assetBytes);
  const expected=new Set(['assets/'+meta.runtime,'assets/'+meta.bootstrap]);
  for(const [p,row] of Object.entries(oldFiles)){
    if(!p.startsWith('assets/')||p==='assets/'+old.meta.runtime||p==='assets/'+old.meta.bootstrap)continue;
    assert.deepEqual(files[p],row,'Existing release asset changed '+p);
    expected.add(p);
  }
  const original=p=>{assert.equal(hash(p),old.meta.sourceBuildInputs[p],p);return json(p)};
  const media=original('art-source/op250/metadata.json'),sfx=original('art-source/op250/sfx.json');
  const base='art-source/fx251/',textureMap=json(base+'metadata.json').heroes;
  const delta=json(base+'manifest.json'),textures=json(base+'playback.json').textures;
  assert.deepEqual(Object.keys(textures).sort(),[...heroes].sort());
  const clips=new Set(),bound=new Set();let count=0;
  function unchanged(p){
    assert(p.startsWith('assets/')&&oldFiles[p],p);
    assert.deepEqual(files[p],oldFiles[p],p);
  }
  for(const hero of heroes){
    const h=media.heroes[hero];
    for(const name of [hero+'250',hero+'Walk250']){
      const m=media.models[name];for(const key of ['skel','atlas','png'])unchanged(m[key]);
    }
    assert.equal(h.battleVoices.length,4);
    for(const p of [h.voice,...h.battleVoices])unchanged(p);
    assert.deepEqual(h.sfx,sfx.heroes[hero].sfx);
    for(const p of Object.values(h.sfx)){
      const clip=sfx.files[path.basename(p)];unchanged(p);
      assert.equal(p,'assets/'+clip.sha256+'.wav');assert.equal(files[p].sha256,clip.sha256);assert.equal(files[p].bytes,clip.bytes);
      clips.add(p);count++;
    }
    assert(Object.keys(textures[hero]).length,hero+' texture bindings');
    for(const [key,p] of Object.entries(textures[hero])){
      assert.equal(textureMap[hero][key],p,key);
      const row=delta[path.basename(p)];
      assert.equal(p,'assets/'+row.sha256+'.png');
      assert.equal(row.mime,'image/png');assert.equal(hash(base+'game/'+p),row.sha256,p);
      assert.equal(files[p].sha256,row.sha256,p);assert.equal(files[p].bytes,row.bytes,p);
      assert.equal(manifest[path.basename(p)].mime,row.mime);
      expected.add(p);bound.add(p);
    }
  }
  assert.equal(count,42);assert.equal(clips.size,38);
  assert.deepEqual(assets.sort(),[...expected].sort(),'Packaged assets differ from prior assets plus bound textures');
  return {cfg,media,textures,summary:{previous:prev.source,previousSHA256:prev.sourceSHA256,
    coreSHA256:meta.coreSHA256,embeddedCoreSHA256:meta.embeddedCoreSHA256,configSHA256:fp.configSHA256,
    assets:meta.assets,assetBytes:meta.assetBytes,textureFiles:bound.size,originalClips:count,uniqueOriginalClips:clips.size}};
}
function verifyMix(ref){
  const wav=fs.readFileSync(ref.path);
  assert.equal(wav.toString('ascii',0,4),'RIFF');assert.equal(wav.toString('ascii',8,16),'WAVEfmt ');
  assert.equal(wav.readUInt32LE(4),wav.length-8);assert.equal(wav.readUInt32LE(40),wav.length-44);
  assert.equal(wav.readUInt16LE(20),1);assert.equal(wav.readUInt16LE(22),1);assert.equal(wav.readUInt32LE(24),22050);
  assert.equal(wav.readUInt16LE(34),16);assert.equal(wav.toString('ascii',36,40),'data');
  let peak=0,sum=0;
  for(let i=44;i<wav.length;i+=2){const v=wav.readInt16LE(i);peak=Math.max(peak,Math.abs(v));sum+=v*v;}
  assert.equal(ref.duration,(wav.length-44)/44100);assert.equal(ref.peak,peak/32767);
  assert.equal(ref.rms,Math.sqrt(sum/((wav.length-44)/2))/32767);
  assert(peak>0&&peak<32767&&ref.rms>.0001,ref.path+' silent or clipped');
  assert.equal(ref.clipped,0,ref.path);
}


function combat(doc,hero,device,folder,ctx,source,item){
  const {fx,stages:steps,checks,shots,audioState}=doc,art=source.media.heroes[hero],cfg=source.cfg.heroes[hero];
  assert.equal(doc.task,'FX251-01');assert.equal(doc.tag,ctx.entry.tag);
  assert.equal(doc.device,device);assert.equal(doc.key,hero);
  assert.equal(doc.environment,device==='pc'?'headless-desktop':'mobile-simulated');
  assert.equal(doc.servedSHA256,ctx.fp.runtimeSHA256);assert.deepEqual(doc.fingerprint,ctx.fp);
  assert([ctx.meta.testedSHA256,ctx.entry.sourceSHA256].includes(doc.sourceSHA256));
  assert.equal(doc.harnessSHA256,hash('tools/fx251/combat-test.cjs'));
  assert.deepEqual(doc.errors,[]);
  assert.deepEqual(doc.before.ui.skills.map(s=>s.level),[0,0,0]);assert.deepEqual(doc.learned.skills.map(s=>s.level),[1,0,0]);
  if(cfg.extraSkill202)assert.equal(doc.before.state.extraLv,1);
  assert.equal(doc.setup.basic,source.media.rigs[hero+'250'].attack);
  assert.deepEqual(doc.setup.motions,art.motions);
  assert(doc.basic.after.hp<doc.basic.hp&&doc.basic.distance<=doc.basic.range);
  assert.equal(fx.active,0);assert.equal(fx.playing,0);assert.equal(fx.native.pending,0);
  assert.deepEqual(fx.native.fallback,{});assert.deepEqual(fx.native.missing,[]);
  assert.deepEqual(fx.vfx251.missing,[]);assert.equal(fx.vfx251.pending,0);
  if('active' in fx.vfx251)assert.equal(fx.vfx251.active,0);
  assert.equal(audioState.voices,0);assert.deepEqual(audioState.errors,[]);
  speech.silent(doc.speech);
  assert.equal(doc.speech.known,56);assert.equal(doc.speech.draft[hero],art.voice);
  for(const k of ['played','loaded','pending','skipped'])assert.deepEqual(audioState[k],[],hero+' combat speech');
  const ownClip=([k,n])=>k.startsWith(hero+'/')&&Object.hasOwn(art.sfx,k.slice(hero.length+1))&&n>0;
  assert(Object.entries(fx.native.played).filter(ownClip).length>=4,hero+' native sounds');
  const hasDraw=counts=>Object.entries(counts).some(([k,n])=>Object.hasOwn(source.textures[hero],k)&&n>0);
  assert(hasDraw(fx.vfx251.draws),hero+' texture draws');
  const images=new Map(),mixes=[];
  const image=label=>{const ref=images.get(label);assert(ref,folder+label+' screenshot');return ref;};
  function mix(a,label=''){
    assert.equal(a.path,folder+'review'+(label?'-'+label:'')+'.wav');
    verifyMix(a);mixes.push(item(a.path,'audio',a.sha256));
  }
  for(const shot of shots){
    assert(/^[a-z0-9-]+$/.test(shot.label)&&!images.has(shot.label),shot.label);
    assert.equal(shot.path,folder+shot.label+'.png');
    const png=fs.readFileSync(shot.path);assert.equal(png.subarray(0,8).toString('hex'),'89504e470d0a1a0a');
    assert(png.readUInt32BE(16)>png.readUInt32BE(20)&&png.readUInt32BE(20)>0);
    images.set(shot.label,item(shot.path,'image',shot.sha256));
  }
  mix(doc.audio);
  for(const k of ['before-learn','learned','idle','cleanup'])image(k);
  if(hero==='qiubai')image('r-active');
  const expected=stages[hero],phaseLabels=[];
  assert.deepEqual(steps.map(s=>s.label),expected,folder+' skill sequence');
  function metrics(row,name){
    for(const k of ['events','draws','sounds'])assert(row[k][name]>0,folder+name+' '+k);
  }
  const directional=[];
  for(const stage of steps){
    const {label}=stage,basic=label==='attack',letter=label[0].toUpperCase(),action=label.split('-')[1];
    const event=basic?hero+':attack':hero+letter;
    assert.equal(stage.expected,event);assert(stage.endTime>stage.beginTime);
    metrics(stage,stage.action?hero+':'+stage.action:event);
    if(!action)metrics(fx,event);else metrics(fx,hero+':'+action);
    const later=secondary[hero][label]||[];
    for(const a of later)metrics(fx,hero+':'+a);
    const names=[label,...later.map(a=>label+'-'+a)];
    assert.deepEqual(stage.frames.map(f=>f.label),names,folder+label+' held frames');
    for(const name of names){
      image(name);phaseLabels.push(name);
      assert(stage.screens.some(s=>s.label===name&&s.sha256===image(name).sha256),name);
    }
    assert(hasDraw(stage.textures),folder+label+' missing texture draws');
    assert(Object.entries(stage.clips).some(ownClip),folder+label+' missing source sound');
    const [start,end]=stage.cueRange;
    assert(Number.isInteger(start)&&Number.isInteger(end)&&start>=0&&end<=doc.cues.length&&end>start);
    assert(doc.cues.slice(start,end).some(c=>c.stage===label&&c.state==='running'&&c.nonzero&&c.gain>0),label+' playback');
    mix(stage.audio,label);
    if(!basic){
      const slot={Q:0,W:1,E:cfg.extraSkill202?3:1,R:2}[letter];
      const sk=slot===3?cfg.extraSkill202:cfg.skills[slot];
      if(!sk.self&&!(hero==='crownslayer'&&label==='q')){
        directional.push(label);
        const a=checks.find(t=>t.label===label)?.aim;
        assert(a&&a.slot===slot&&a.vertices>0,label+' indicator');
        assert.equal(a.range,sk.range,label+' range');image(label+'-aim');
      }
    }
  }
  assert.deepEqual(checks.map(t=>t.label),directional);
  assert.deepEqual(doc.frames.map(f=>f.label),phaseLabels);
  for(const f of doc.frames){
    const action=f.label.split('-')[1];
    if(f.label==='attack')assert.equal(f.found.type,'attack');
    else if(action&&action!=='sheath')assert.equal(f.found.action,action,f.label);
    else assert.equal(f.found.op250,hero+f.label[0].toUpperCase());
  }
  const phases=phaseLabels.map(image);
  if(hero==='qiubai')phases.push(image('r-active'));
  return {cast:expected.map(image),travel:phases,impact:phases,
    'range-alignment':[...directional.map(label=>image(label+'-aim')),...phases],
    audio:mixes,cleanup:[image('idle'),image('cleanup')]};
}


function acceptance(checkOnly){
  process.chdir(root);
  const priorState=read(stateFile),state=JSON.parse(priorState),{candidate:c,task}=state;
  assert.equal(task.id,'FX251');assert.equal(task.authorized,true);assert.equal(task.status,'in_progress');
  assert.equal(c.version,'2.5.1');assert(c.formalRelease&&!c.preview&&c.status==='frozen');
  assert.equal(c.acceptance,'docs/acceptance/2.5.1.json');assert(/^b[1-9]\d*$/.test(c.tag));
  const priorReceipt=read(c.acceptance),r=JSON.parse(priorReceipt),ctx=W.context(root,c);
  const {fp}=ctx,rt=fp.runtimeSHA256,dir='reports/fx251/'+c.tag+'/',templates=json(state.rules.templates);
  const native=require('../native2510-profile.cjs').locate(c).profile;
  assert.equal(r.status,'draft','Existing approved ledger is immutable');
  W.receiptShape(r,ctx,{templates});assert.deepEqual(r.rules,W.rulesFP(root,state));
  assert.deepEqual(r.scope.map(({category,targets})=>({category,targets})),task.affected.map(({category,targets})=>({category,targets})));
  assert.deepEqual(Object.keys(required).sort(),[...new Set(r.scope.map(s=>s.category))].sort());
  for(const [category,targets] of Object.entries(required)){
    assert.deepEqual(r.scope.filter(s=>s.category===category).flatMap(s=>s.targets).sort(),[...targets].sort(),category);
  }
  const categories={'FX251-01':'vfx-audio','FX251-02':'platform','FX251-03':'platform','FX251-06':'vfx-audio','FX251-07':'input-regression'};
  assert.deepEqual(task.requirements.map(t=>t.id).sort(),Object.keys(categories));
  for(const req of task.requirements){
    assert.equal(req.phase,req.id==='FX251-03'?'deliver':'package');
    assert.equal(req.category,categories[req.id]);
    assert.deepEqual([...req.targets].sort(),[...required[req.category]].sort());
    const matching=r.scope.filter(s=>s.category===req.category&&s.requirements.includes(req.id));
    assert(req.targets.every(h=>matching.some(s=>s.targets.includes(h))),req.id);
  }
  const expected=W.requiredCases(r.scope,templates);
  assert.equal(expected.length,58);assert.deepEqual(r.cases.map(t=>t.id).sort(),expected.map(t=>t.id).sort());
  const source=checkSource(state,ctx),checks={},media=new Map();
  function item(p,kind,known){
    assert(p.startsWith(dir)||p.startsWith(native.reports+'/'),p);
    assert(!p.includes('\\')&&!p.split('/').includes('..'),p);
    assert(fs.lstatSync(p).isFile(),p);
    const sha256=hash(p);
    if(kind!=='report'||known!==undefined)assert.equal(sha256,known,p);
    return {path:p,kind,sha256,runtimeSHA256:rt};
  }
  function report(name,p,known){
    checks[name]=item(p,'report',known);
    const doc=json(p);
    assert.equal(doc.passed,true,p);assert.equal(doc.runtimeSHA256,rt,p);
    if(doc.fingerprint)assert.deepEqual(doc.fingerprint,fp,p);
    if(doc.errors)assert.deepEqual(doc.errors,[],p);
    return doc;
  }
  const pre=report('preflight',native.reports+'/preflight.json');
  assert.equal(pre.task,'FX251-02');assert.equal(pre.sourceSHA256,c.sourceSHA256);assert.deepEqual(pre.fingerprint,fp);
  assert.equal(pre.version,c.version);assert.equal(pre.builtPackages,false);assert(pre.sourceValidationOnly);
  assert.equal(pre.pc.nativeVersion,c.version+'.0');assert.equal(pre.pc.validation.passed,true);
  assert.equal(pre.android.versionCode,native.versionCode);assert.equal(pre.previousCode,native.previousCode);
  assert.equal(pre.previous.sha256,state.latestNativeDelivery.receiptSHA256);
  for(const [p,h] of Object.entries(pre.inputs))assert.equal(hash(p),h,p);
  for(const platform of required.platform){
    const v=pre[platform].source;
    assert.equal(v.path,native.reports+'/'+platform+'/native-source.json');
    const d=report('native-'+platform,v.path,v.sha256);
    assert.equal(d.sourceSHA256,c.sourceSHA256);assert.equal(d.version,c.version);assert.deepEqual(d.fingerprint,fp);
  }
  for(const device of ['pc','mobile'])for(const hero of heroes){
    const name='combat-'+device+'-'+hero,folder=dir+name+'/';
    const doc=report(name,folder+'report.json');
    media.set(name,combat(doc,hero,device,folder,ctx,source,item));
  }
  const voices=report('voices',dir+'voices.json');
  assert.equal(voices.task,'FX251-06');assert.equal(voices.tag,c.tag);
  assert.equal(voices.harnessSHA256,hash('tools/fx251/voice-test.cjs'));
  assert.equal(voices.patchSHA256,hash('tools/fx251/voice.cjs'));
  assert.deepEqual(voices.fingerprint,fp);assert.equal(voices.sourceSHA256,ctx.meta.testedSHA256);
  assert.equal(Object.keys(voices.preserved).length,5);
  assert.deepEqual(voices.layouts.map(row=>row.device),['pc','mobile']);
  const voiceRefs={};
  for(const v of voices.layouts){
    const base=dir+'voice-'+v.device+'/',refs=voiceRefs[v.device]=[checks.voices];
    assert.equal(v.servedSHA256,rt);assert.deepEqual(v.errors,[]);
    speech.silent(v.speech);assert.equal(v.speech.known,56);
    assert.equal(v.legacy.draftActive,0);assert.equal(v.legacy.hero,'ray');
    assert.deepEqual(v.legacy.errors,[]);
    assert(v.legacy.played.some(e=>e.key==='p_atk_sndbstset'));
    assert(v.legacy.deployed.some(e=>e.nonzero&&e.state==='running'&&e.gain>0));
    assert.deepEqual(v.picks.map(p=>p.hero).sort(),[...heroes,'ray','ulpian'].sort());
    assert.deepEqual(v.selection.files,v.picks.map(p=>p.entry.href));
    assert.equal(v.selection.path,base+'selection.wav');
    verifyMix(v.selection);refs.push(item(v.selection.path,'audio',v.selection.sha256));
    for(const pick of v.picks){
      assert.equal(pick.active,1);assert.deepEqual(pick.errors,[]);
      assert.equal(pick.entry.hero,pick.hero);assert.equal(pick.entry.href,v.speech.draft[pick.hero]);
      assert.equal(pick.entry.href,pick.graph.url);assert.equal(pick.entry.loop,false);
      assert(pick.graph.bp&&pick.graph.nonzero&&pick.graph.gain>0&&pick.graph.state==='running');
      assert.equal(pick.entry.duration,pick.graph.duration);
      if(heroes.includes(pick.hero))assert.equal(pick.entry.href,source.media.heroes[pick.hero].voice);
    }
    for(const label of [...v.picks.map(p=>'pick-'+p.hero),'legacy-ray-q']){
      const shot=v.shots.find(s=>s.label===label);assert.equal(shot.path,base+label+'.png');
      refs.push(item(shot.path,'image',shot.sha256));
    }
  }
  const {replay,track,all,unique}=voices.layouts[0].samples;
  assert.equal(all,42);assert.equal(unique,38);
  const sampleNames=heroes.flatMap(h=>Object.keys(source.media.heroes[h].sfx).map(n=>h+'/'+n));
  assert.deepEqual(replay.map(row=>row.keys[0]).sort(),sampleNames.sort());
  for(const [i,row] of replay.entries()){
    assert.deepEqual(row.fallback,{});assert.deepEqual(row.missing,[]);
    const [hero,key]=row.keys[0].split('/');assert.equal(hero,row.hero);
    const url=source.media.heroes[hero].sfx[key];
    assert.equal(track.files[i],url);assert.equal(row.keys.length,1);
    assert(row.playing>0&&row.graph.some(e=>!e.bp&&e.url===url&&e.nonzero&&e.gain>0&&e.state==='running'));
  }
  assert.equal(track.path,dir+'voice-pc/effects.wav');verifyMix(track);
  voiceRefs.pc.push(item(track.path,'audio',track.sha256));
  const keys=report('keys',dir+'keys.json');
  assert.equal(keys.task,'FX251-07');assert.equal(keys.servedSHA256,rt);assert.deepEqual(keys.fingerprint,fp);
  assert.equal(keys.harnessSHA256,hash('tools/fx251/keys-test.cjs'));assert.deepEqual(keys.errors,[]);
  assert.equal(keys.patchSHA256,hash('tools/fx251/keys.cjs'));
  assert.equal(keys.serverSHA256,ctx.inventory.files['lan-server.cjs'].sha256);
  assert.equal(keys.coreSHA256,fp.coreSHA256);assert.equal(keys.configSHA256,fp.configSHA256);
  const inputCases=expected.filter(t=>t.category==='input-regression');
  assert.equal(inputCases.length,6);
  assert.deepEqual(keys.cases.map(k=>k.id).sort(),inputCases.map(t=>t.surface).sort());
  for(const k of keys.cases){
    assert.equal(k.passed,true,k.id);
    if(k.id==='online-heartbeat')assert(k.heartbeats>=3&&k.delta>0);
    else assert.deepEqual([...k.engines].sort(),['offline','server']);
  }
  assert.equal(keys.matches.length,5);assert.equal(keys.roster.length,Object.keys(source.cfg.heroes).length*4);
  for(const hero of Object.keys(source.cfg.heroes))for(const scheme of ['ark','lol'])for(const custom of [false,true]){
    assert(keys.roster.some(v=>v.id===hero&&v.scheme===scheme&&v.custom===custom),hero+' key binding '+scheme+' '+custom);
  }
  for(const m of keys.matches){assert(m.passed);assert.equal(m.servedSHA256,rt);}
  assert(keys.shots.length>0);
  const keyShots=keys.shots.map(s=>item(s.path,'image',s.sha256));
  const review=report('review',dir+'qa-review.json');
  assert(Array.isArray(review.limitations));assert(typeof review.by==='string'&&review.by.trim());
  for(const h of heroes)assert(typeof review.notes[h]==='string'&&review.notes[h].trim(),h+' review');
  r.cases=expected.map(({review:kind,...t})=>{
    const row={...t,environment:{device:t.device},status:'passed',evidence:[]};
    if(t.phase==='deliver'){
      assert.equal(t.category,'platform');assert.equal(t.surface,'package-integrity');
      return {...row,status:'not_run'};
    }
    if(t.category==='platform'){
      assert.equal(t.surface,'native-source');row.evidence=[checks.preflight,checks['native-'+t.target]];
    }else if(t.category==='input-regression'){
      assert.equal(t.device,'logic');assert.equal(t.target,'bindings');
      row.evidence=[checks.keys,...keyShots];
    }else{
      assert.equal(t.category,'vfx-audio');
      const device=t.device==='pc'?'pc':'mobile',name='combat-'+device+'-'+t.target;
      row.environment.mode=device==='pc'?'Edge 电脑实战':'Edge 模拟横屏触控';
      const evidence=media.get(name)[t.surface];assert(evidence.length,row.id);
      row.evidence=[checks[name],...evidence];
      if(t.surface==='audio')row.evidence.push(...voiceRefs[device]);
      if(kind){
        row.evidence.push(checks.review);
        row.review={method:kind,by:review.by,note:review.notes[t.target]};
      }
    }
    assert(row.evidence.length&&row.evidence.every(e=>e&&e.runtimeSHA256===rt),row.id);
    return row;
  });
  const packageCases=r.cases.filter(t=>t.phase==='package');
  assert.equal(packageCases.length,56);assert.equal(r.cases.filter(t=>t.status==='not_run').length,2);
  assert(packageCases.every(t=>t.status==='passed'));
  r.limitations=review.limitations;r.checks=checks;r.sourceChecks=source.summary;r.status='approved';
  r.reviewedAt=state.updatedAt=new Date().toISOString();
  W.receiptShape(r,ctx,{templates});
  for(const req of task.requirements)if(req.phase==='package')req.status='verified';
  task.stage='package';task.remaining=['核验正式双端包及游戏源码，再按交付门禁交付。'];
  task.results={...task.results,tag:c.tag,packageCases:packageCases.length,receipt:c.acceptance,checks};
  state.nextAction=task.nextAction=task.remaining[0];
  assert.equal(read(stateFile),priorState);assert.equal(read(c.acceptance),priorReceipt);
  for(const ref of Object.values(checks))assert.equal(hash(ref.path),ref.sha256,ref.path);
  if(checkOnly){console.log('Evidence validated without updating the ledger',c.tag,rt,packageCases.length);return;}
  const acceptanceText=fmt(r),stateText=fmt(state);
  try{
    fs.writeFileSync(c.acceptance,acceptanceText);
    fs.writeFileSync(stateFile,stateText);
    assert.deepEqual(W.gate({root,phase:'package'}).fingerprint,fp);
  }catch(e){
    if(read(stateFile)===stateText)fs.writeFileSync(stateFile,priorState);
    if(read(c.acceptance)===acceptanceText)fs.writeFileSync(c.acceptance,priorReceipt);
    throw e;
  }
  console.log('Approved',c.tag,rt,packageCases.length,'package checks, 2 delivery checks pending');
}
if(require.main===module){
  const opt=process.argv.slice(2);
  assert(!opt.length||(opt.length===1&&opt[0]==='--check'),'Use node tools/fx251/accept.cjs [--check]');
  acceptance(opt[0]==='--check');
}
