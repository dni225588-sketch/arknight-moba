'use strict';
// OP250. Read only the active tag's reports. The reviewer records the findings
// in qa-review.json after looking at the frames and listening to the audio.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const W=require('../workflow.cjs'),root=path.resolve(__dirname,'../..');
process.chdir(root);
const read=p=>fs.readFileSync(p,'utf8'),json=p=>JSON.parse(read(p)),fmt=v=>JSON.stringify(v,null,2)+'\n';
const hash=W.fileHash, stateFile='docs/project-state.json';
const operators=['qiubai','hellagur','chongyue','crownslayer'], effects=[...operators,'theresis','duke234'];
const devices=['pc','mobile'],themes=['prts','industrial','champion'];
const four=h=>h==='chongyue'||h==='crownslayer';
const lastStep=(device,h)=>device==='pc'&&h==='crownslayer'?'learned':'aim';
const required={
  rules:[...operators,'theresis'],operator:operators,'ui-layout':operators,
  'vfx-audio':effects,network:['op250','theresis'],platform:['pc','android']
};
const media=json('art-source/op250/metadata.json');
function acceptance(checkOnly){
  const priorState=read(stateFile),state=JSON.parse(priorState),{candidate:c,task}=state;
  assert.equal(task.id,'OP250');assert.equal(task.authorized,true);assert.equal(task.status,'in_progress');
  assert.equal(c.version,'2.5.0');assert(c.formalRelease&&!c.preview&&c.status==='frozen');
  assert.equal(c.acceptance,'docs/acceptance/2.5.0.json');
  assert(/^b[1-9]\d*$/.test(c.tag));
  const priorReceipt=read(c.acceptance),r=JSON.parse(priorReceipt),ctx=W.context(root,c);
  const {fp,meta}=ctx,rt=fp.runtimeSHA256,dir='reports/op250/'+c.tag+'/',templates=json(state.rules.templates);
  const native=require('../native2500-profile.cjs').locate(c).profile;
  assert.equal(r.status,'draft','Existing approved ledger is immutable');
  W.receiptShape(r,ctx,{templates});
  assert.deepEqual(r.rules,W.rulesFP(root,state));
  assert.deepEqual(r.scope.map(({category,targets})=>({category,targets})),task.affected.map(({category,targets})=>({category,targets})));
  assert.deepEqual(Object.keys(required).sort(),[...new Set(r.scope.map(s=>s.category))].sort());
  for(const [category,targets] of Object.entries(required)){
    assert.deepEqual(r.scope.filter(s=>s.category===category).flatMap(s=>s.targets).sort(),[...targets].sort(),category);
  }
  const ids=Array.from({length:10},(_,i)=>'OP250-'+String(i+1).padStart(2,'0')).concat('OP250-08N').sort();
  assert.deepEqual(task.requirements.map(t=>t.id).sort(),ids);
  for(const req of task.requirements){
    assert.equal(req.phase,req.id==='OP250-07'?'deliver':'package');
    const matching=r.scope.filter(s=>s.category===req.category&&s.requirements.includes(req.id));
    assert(req.targets.every(h=>matching.some(s=>s.targets.includes(h))),req.id);
  }
  const expected=W.requiredCases(r.scope,templates);
  assert.deepEqual(r.cases.map(t=>t.id).sort(),expected.map(t=>t.id).sort());
  for(const [p,h] of Object.entries(meta.sourceBuildInputs))assert.equal(hash(p),h,p);
  W.verifyGame(path.resolve(c.game),ctx,{full:true});
  const sfx=json('art-source/op250/sfx.json');
  assert.equal(sfx.clipCount,42);assert.equal(sfx.uniqueFiles,38);
  const bank=new Set();
  for(const hero of operators){
    const clips=media.heroes[hero].sfx;
    assert.deepEqual(clips,sfx.heroes[hero].sfx);
    for(const url of Object.values(clips)){
      const entry=sfx.files[path.basename(url)];
      assert.equal(url,'assets/'+entry.sha256+'.wav');
      assert.equal(ctx.inventory.files[url].sha256,entry.sha256);
      assert.equal(ctx.inventory.files[url].bytes,entry.bytes);
      bank.add(url);
    }
  }
  assert.equal(bank.size,sfx.uniqueFiles);
  assert.equal(operators.reduce((n,h)=>n+Object.keys(media.heroes[h].sfx).length,0),sfx.clipCount);
  const checks={},reports=new Map();
  function item(p,kind='report',known){
    assert(p.startsWith(dir)||p.startsWith(native.reports+'/'),p);
    assert(!p.includes('\\')&&!p.split('/').includes('..'),p);
    const sha256=hash(p);
    if(known!==undefined)assert.equal(sha256,known,p);
    if(kind==='report'){
      const doc=json(p);
      assert.equal(doc.passed,true,p);assert.equal(doc.runtimeSHA256,rt,p);
      if(doc.fingerprint)assert.deepEqual(doc.fingerprint,fp,p);
      if(doc.servedSHA256)assert.equal(doc.servedSHA256,rt,p);
      if(doc.tag)assert.equal(doc.tag,c.tag,p);
      if(doc.errors)assert.deepEqual(doc.errors,[],p);
      reports.set(p,doc);
    }
    return {path:p,kind,sha256,runtimeSHA256:rt};
  }
  const report=(name,p,known)=>{checks[name]=item(p,'report',known);return reports.get(p)};
  const mediaRef=(asset,kind,prefix)=>{
    assert(asset?.path?.startsWith(prefix)&&/^[a-f0-9]{64}$/.test(asset.sha256),prefix);
    return item(asset.path,kind,asset.sha256);
  };
  const pre=report('preflight',native.reports+'/preflight.json');
  assert.equal(pre.task,'OP250-06');assert.equal(pre.sourceSHA256,c.sourceSHA256);
  assert.equal(pre.builtPackages,false);assert(pre.sourceValidationOnly);
  assert.equal(pre.android.versionCode,native.versionCode);
  for(const [p,h] of Object.entries(pre.inputs))assert.equal(hash(p),h,p);
  for(const platform of ['pc','android']){
    const v=pre[platform].source;
    assert.equal(v.path,native.reports+'/'+platform+'/native-source.json');
    const nativeReport=report('native-'+platform,v.path,v.sha256);
    assert.equal(nativeReport.sourceSHA256,c.sourceSHA256);
    assert.equal(nativeReport.version,c.version);assert.deepEqual(nativeReport.fingerprint,fp);
  }
  const battle=report('battle',dir+'battle.json'),net=report('network',dir+'network.json');
  for(const doc of [battle,net]){
    assert.equal(doc.coreSHA256,fp.coreSHA256);assert.equal(doc.configSHA256,fp.configSHA256);
  }
  assert.equal(battle.testSHA256,hash('tools/op250/test-battle.cjs'));
  assert.deepEqual(battle.heroes,operators);assert.equal(battle.embeddedCoreSHA256,meta.embeddedCoreSHA256);
  assert.deepEqual(battle.runs.map(v=>v.coreSHA256),[fp.coreSHA256,meta.embeddedCoreSHA256]);
  assert.deepEqual(battle.runs[0].checks,battle.runs[1].checks);
  assert(battle.checksPerCore>=26 && battle.runs.every(run=>run.checks.length===battle.checksPerCore));
  assert.equal(net.testSHA256,hash('tools/op250/network.cjs'));assert.equal(net.serverSHA256,ctx.inventory.files['lan-server.cjs'].sha256);
  assert([meta.testedSHA256,c.sourceSHA256].includes(net.sourceSHA256));
  assert(net.observerReadOnly&&net.minSpectatorDelayMs>0);
  for(const hero of operators)assert(net.checks.some(t=>t.hero===hero&&t.command&&t.full>0&&t.delta>0&&t.reconnectFull>0&&t.reconnectDelta>0&&t.ally&&t.opponentHidden&&t.observer),hero);
  const ther=report('ther',dir+'ther.json');
  assert.equal(ther.task,'OP250-08');assert.equal(ther.harnessSHA256,hash('tools/op250/test-ther.cjs'));
  assert.equal(ther.serverSHA256,net.serverSHA256);assert.equal(ther.configSHA256,fp.configSHA256);
  assert.equal(ther.coreSHA256,fp.coreSHA256);assert.equal(ther.embeddedCoreSHA256,meta.embeddedCoreSHA256);
  assert.deepEqual(ther.runs.map(v=>v.coreSHA256),[fp.coreSHA256,meta.embeddedCoreSHA256]);
  assert.deepEqual(ther.runs[0].checks,ther.runs[1].checks);
  assert(ther.runs[0].checks.some(v=>v.axes===8)&&ther.runs[0].checks.some(v=>v.sources===4));
  assert(ther.runs[0].checks.some(v=>v.hiddenRemoved&&v.enemyRejoinRedacted&&v.alliedAimDelta&&v.explicitAimClear));
  for(const h of [ther.encoderSHA256,ther.decoderSHA256])assert(/^[a-f0-9]{64}$/.test(h));
  const frames=new Map(),clips=new Map();
  for(const device of devices){
    for(const hero of operators){
      const name='display-'+device+'-'+hero,folder=dir+name+'/';
      const doc=report(name,folder+'report.json'),art=media.heroes[hero];
      assert.equal(doc.harnessSHA256,hash('tools/op250/display.cjs'));
      assert.equal(doc.servedSHA256,rt);assert.deepEqual(doc.fingerprint,fp);
      assert.equal(doc.device,device);assert.equal(doc.hero,hero);
      assert.deepEqual(doc.themes,themes);assert.equal(doc.segments,'roster,lobby,bp,battle');
      assert.equal(doc.avatar,art.avatar);assert.equal(doc.voice,art.voice);assert.equal(doc.portrait,art[device]);
      assert(doc.voiceExit.started===1&&doc.voiceExit.voice===0&&doc.voiceExit.closed);
      for(const t of themes){
        const end=lastStep(device,hero);
        const cases=['roster','lobby',...(device==='mobile'?['compact']:[]),'bp','seat','deployment','battle',end];
        const shots=doc.shots.filter(s=>s.theme===t);
        assert.deepEqual(shots.map(s=>s.name).sort(),[...cases].sort(),name+'/'+t);
        const get=key=>doc.checks.find(s=>s.t===t&&s.name===key);
        const refs={};
        for(const shot of shots){
          assert(get(shot.name),shot.name);assert.equal(shot.path,folder+shot.name+'-'+t+'.png');
          refs[shot.name]=mediaRef(shot,'image',folder);
        }
        frames.set(name+'/'+t,refs);
        for(const key of ['roster','seat','lobby',...(device==='mobile'?['compact']:[])]){
          const icon=get(key).icon;
          assert.equal(icon.src,art.avatar);assert(icon.box.width>0&&icon.box.height>0);
        }
        assert.equal(get('roster').detail.src,art.avatar);
        assert.equal(get('bp').art.src,art[device]);assert(get('bp').preview.active&&!get('bp').preview.error);
        assert.deepEqual(get('bp').skills.map(i=>i.src),art.icons);
        assert.deepEqual(get('bp').skills.map(i=>i.label),four(hero)?['Q','空格','E','R']:['Q','E','R']);
        assert(JSON.stringify(get('deployment').art).includes(art[device]));
        assert(get('battle').draws.some(d=>d.src===art.avatar&&d.w>0&&d.h>0));
        assert.deepEqual(get('battle').icons.map(list=>list[0].src),art.icons);
        assert.equal((end==='aim'?get(end).state:get(end)).skills[0].level,1);
        if(end==='aim')assert(get(end).indicator?.hero===hero&&get(end).indicator.vertices>0);
        const voice=get('voice');
        assert(voice.active===1&&voice.last.href===art.voice&&voice.last.duration>0&&voice.graph.state==='running'&&voice.graph.peak>0);
        assert(Math.abs(voice.graph.duration-voice.last.duration)<.0001);
      }
    }
    for(const hero of effects){
      const name='combat-'+device+'-'+hero,folder=dir+name+'/',doc=report(name,folder+'report.json');
      assert(doc.shots?.length,name+' requires original frames');
      if(doc.device)assert([device,device==='mobile'?'mobile-simulated':'pc'].includes(doc.device));
      if(doc.key)assert.equal(doc.key,hero);
      if(doc.hero)assert.equal(doc.hero,hero);
      const harness=hero==='theresis'?'ther-test.cjs':hero==='duke234'?'test-court.cjs':'combat-test.cjs';
      assert.equal(doc.harnessSHA256,hash('tools/op250/'+harness));
      assert.deepEqual(doc.fingerprint,fp);assert.equal(doc.servedSHA256,rt);
      assert.equal(doc.audio.clipped,0);assert(doc.audio.peak>0);
      if(hero!=='duke234'){
        assert.equal(doc.fx.active,0);
        assert.deepEqual(doc.before.ui.skills.map(s=>s.level),[0,0,0]);
        assert.deepEqual(doc.learned.skills.map(s=>s.level),[1,0,0]);
      }
      if(hero==='duke234'){
        assert.equal(doc.task,'OP250-10');assert(doc.releaseInfo.dukeSkillsUnchanged);
        assert.deepEqual(doc.skills[0].display,[0,0,0]);assert.deepEqual(doc.skills[1].display,[1,0,0]);
        for(const item of doc.skills)assert.deepEqual(item.match,item.display);
        for(const label of ['attack-hit','q-contact','e-cast','r-hit','returned','cleanup'])
          assert(doc.shots.some(s=>s.path===folder+label+'.png'),name+' '+label);
      }else if(hero==='theresis'){
        assert.equal(doc.task,'OP250-09');
        for(const label of ['outside','hidden','revealed','hidden-again','left','right','shades-left','cleanup'])
          assert(doc.shots.some(s=>s.label===label),name+' '+label);
      }else{
        assert.equal(doc.fx.playing,0);
        const nativeAudio=doc.fx.native;
        assert.deepEqual(nativeAudio.missing,[]);assert.deepEqual(nativeAudio.fallback,{});
        const played=Object.keys(nativeAudio.played).filter(k=>k.startsWith(hero+'/'));
        assert(played.length>=4,name+' original sound effects');
        for(const k of played)assert(media.heroes[hero].sfx[k.split('/')[1]]&&nativeAudio.played[k]>0,k);
        if(four(hero))assert.equal(doc.before.state.extraLv,1);
        for(const label of ['before-learn','learned','attack','q','e','r','cleanup',...(four(hero)?['w']:[])])
          assert(doc.shots.some(s=>s.label===label),name+' '+label);
      }
      frames.set(name,doc.shots.map(s=>mediaRef(s,'image',folder)));
      clips.set(name,mediaRef(doc.audio,'audio',folder));
    }
  }
  const samples=report('samples',dir+'samples.json');
  assert.equal(samples.testSHA256,hash('tools/op250/test-samples.cjs'));
  assert.equal(samples.all,sfx.clipCount);assert.equal(samples.unique,sfx.uniqueFiles);
  assert.deepEqual(samples.replay.native.missing,[]);assert.deepEqual(samples.replay.native.fallback,{});
  assert.equal(samples.reports.length,8);
  for(const ref of samples.reports)assert.equal(ref.sha256,hash(ref.path));
  const covered=new Set([...samples.combat,...Object.keys(samples.replay.native.played)]);
  for(const h of operators)for(const name of Object.keys(media.heroes[h].sfx))assert(covered.has(h+'/'+name));
  const review=report('review',dir+'qa-review.json');
  assert(Array.isArray(review.limitations));
  for(const hero of effects)assert(typeof review.notes[hero]==='string'&&review.notes[hero].trim(),hero+' review');
  if(fs.existsSync(dir+'listen-join.wav'))checks.selectionAudio=item(dir+'listen-join.wav','audio');
  const displayFields={
    'select-avatar':['roster'],'detail-avatar':['roster'],'bp-seat':['seat'],'lobby-avatar':['lobby'],
    minimap:['battle'],'bp-background':['bp','seat'],deployment:['deployment'],'original-chibi':['bp','battle'],
    'selection-voice':['bp'],'skill-icons':['bp','battle'],'bindings':['battle','input'],
    'normal-entry':['roster','bp','deployment','battle'],'scale-and-overlap':['lobby','seat','battle','input'],
    'keyboard-and-touch':['battle','input']
  };
  r.cases=expected.map(({review:kind,...t})=>{
    const row={...t,environment:{device:t.device},status:'passed',evidence:[]};
    if(t.phase==='deliver')return {...row,status:'not_run'};
    const h=t.target,physical=t.device==='pc',device=physical?'pc':'mobile';
    if(t.category==='platform'){
      assert.equal(t.surface,'native-source');
      row.evidence=[checks.preflight,checks['native-'+h]];
    }else if(t.category==='rules'){
      row.evidence=[h==='theresis'?checks.ther:checks.battle];
    }else if(t.category==='network'){
      row.evidence=h==='theresis'?[checks.ther]:[checks.network,checks.battle];
    }else{
      row.environment.mode=physical?'Edge 电脑':'Edge 模拟触屏';
      const combat='combat-'+device+'-'+h;
      if(t.category==='vfx-audio'){
        row.evidence=[checks[combat]];
        if(operators.includes(h))row.evidence.push(checks.battle,checks.samples);
        if(h==='theresis')row.evidence.push(checks.ther);
        if(t.surface==='audio')row.evidence.push(clips.get(combat));
        else row.evidence.push(...frames.get(combat));
      }else{
        assert(['operator','ui-layout'].includes(t.category),t.category);
        const name='display-'+device+'-'+h,shots=frames.get(name+'/'+t.theme);
        const keys=displayFields[t.surface];assert(keys,t.surface);
        row.evidence=[checks[name],...keys.map(k=>shots[k==='input'?lastStep(device,h):k])];
        if(!physical&&keys.includes('lobby'))row.evidence.push(shots.compact);
        if(t.surface==='selection-voice'&&checks.selectionAudio)row.evidence.push(checks.selectionAudio);
        if(['bindings','keyboard-and-touch'].includes(t.surface))row.evidence.push(checks[combat]);
      }
      if(kind){
        row.evidence.push(checks.review);
        row.review={method:kind,by:review.by||'Codex',note:review.notes[h]};
      }
    }
    assert(row.evidence.length&&row.evidence.every(e=>e&&e.runtimeSHA256===rt),row.id);
    return row;
  });
  const packageCases=r.cases.filter(v=>v.phase==='package');
  assert.equal(packageCases.length,440);assert.equal(r.cases.length-packageCases.length,2);
  assert(packageCases.every(v=>v.status==='passed'));
  r.limitations=review.limitations;r.checks=checks;r.status='approved';
  r.reviewedAt=state.updatedAt=new Date().toISOString();
  W.receiptShape(r,ctx,{templates});
  for(const req of task.requirements)if(req.phase==='package')req.status='verified';
  task.stage='package';task.remaining=['核验正式双端包及游戏源码，再按交付门禁交付。'];
  task.results={...task.results,tag:c.tag,packageCases:packageCases.length,receipt:c.acceptance,checks};
  state.nextAction=task.nextAction=task.remaining[0];
  assert.equal(read(stateFile),priorState);assert.equal(read(c.acceptance),priorReceipt);
  assert.equal(hash(checks.review.path),checks.review.sha256);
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
  assert(!opt.length||(opt.length===1&&opt[0]==='--check'),'Use node tools/op250/accept.cjs [--check]');
  acceptance(opt[0]==='--check');
}
