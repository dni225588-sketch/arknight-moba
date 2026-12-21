'use strict';
const { readFileSync, writeFileSync, existsSync, mkdirSync } = require('node:fs');
const path = require('node:path');
const { createHash } = require('node:crypto');
const assert = require('node:assert/strict');
const dir234 = path.join(__dirname,'../art-source/duke234/source');
function visuals234(game) {
  const src = JSON.parse(readFileSync(path.join(dir234, 'source.json'), 'utf8'));
  const out = path.join(game, 'assets');
  mkdirSync(out, {recursive:true});
  function asset(name) {
    assert.equal(path.basename(name), name);
    const data = readFileSync(path.join(dir234,name));
    const digest = createHash('sha256').update(data).digest('hex');
    assert.equal(digest,src.sources[name].sha256,name);
    const file = digest + path.extname(name), dst = path.join(out,file);
    if(existsSync(dst))assert(readFileSync(dst).equals(data));
    else writeFileSync(dst,data,{flag:'wx'});
    return 'assets/'+file;
  }
  const map=(obj,fn)=>Object.fromEntries(Object.entries(obj).map(([k,v])=>[k,fn(v)]));
  const portrait=asset(src.portrait);
  // Keep the character portrait intact. The shared thumbnail has a separate
  // square viewport, so neither global avatar CSS nor the deployment crop changes.
  const image=readFileSync(path.join(dir234,src.portrait)).toString('base64');
  const focus=Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="192" height="192" viewBox="412 0 190 190"><image width="1024" height="1024" xlink:href="data:image/png;base64,'+image+'"/></svg>');
  const icon=createHash('sha256').update(focus).digest('hex')+'.svg',dst=path.join(out,icon);
  if(existsSync(dst))assert(readFileSync(dst).equals(focus));else writeFileSync(dst,focus,{flag:'wx'});
  return {avatar:'assets/'+icon,portrait,model:portrait,rigs:map(src.rigs,r=>map(r,asset)),sfx:map(src.sfx,asset),materials:map(src.materials,asset)};
}

function patchVisual({runtime, game}) {
  const files = visuals234(game);
  const js = readFileSync(path.join(__dirname, '../art-source/duke234/visual-client.js'),'utf8')
    .replace('/* ASSETS_DUKE234 */null',JSON.stringify(files))
    .replace('/* NATIVE_COURT_SOUND */',()=>readFileSync(path.join(dir234,'../court-sound.js'),'utf8'));
  function swap(from, to) {
    const pos = runtime.indexOf(from);
    assert(pos>=0 && runtime.lastIndexOf(from)===pos, 'Expected unique Red Court anchor: '+from);
    runtime = runtime.slice(0,pos) + to + runtime.slice(pos+from.length);
  }
  const boot = '(async function boot(){mobileStage177(';
  swap(boot, '\n/* DUKE234_VISUAL_BEGIN */\n'+js+'\n/* DUKE234_VISUAL_END */\n'+boot);
  // Reuse the existing minion animation update, bars and corpse pool on the trial team.
  const bind='const key=identity(m),epoch=S.epoch;S.instances.add(m);';
  swap(bind,`const wave=arguments[4], court=(wave==='touch'||wave==='gift')&&window.__DUKE234_VISUAL?.rig(wave);
  const key=court?'court234_'+wave:identity(m),epoch=S.epoch;S.instances.add(m);
  if(court)m.courtTroop234={wave,rig:court,code:wave==='touch'?'D234-T':'D234-G'};`);
  // Keep trial rigs outside the normal minion cache.
  swap('const base=S.cache.get(key);if(!base||!S.instances.has(m)', 'const base=m.courtTroop234?.rig||S.cache.get(key);if(!base||!S.instances.has(m)');
  swap('m.minion194={key,code:META.models[key].code,epoch:', 'm.minion194={key,code:m.courtTroop234?.code||META.models[key].code,epoch:');
  swap('const base=S.cache.get(m.minion194.key);if(!base)return;', 'const base=m.courtTroop234?.rig||S.cache.get(m.minion194.key);if(!base)return;');
  swap('const chosen=META.models[m.minion194.key].animationMap[name]||name;', 'const chosen=m.courtTroop234?name:META.models[m.minion194.key].animationMap[name]||name;');
  swap('window.__MINIONS194={preload,draw,drawBar,','window.__MINIONS194={preload,draw,drawBar,courtCorpse234:corpse,');
  swap("m.skeleton.color.set(1,1,1,1);mobPlay(m,'Idle',true);return true;", 
    "m.skeleton.color.set(1,1,1,1);mobPlay(m,'Idle',true);if(m.courtTroop234){const start=m.state.setAnimation(1,'Start',false);start.timeScale=2;m.state.addEmptyAnimation(1,.06,start.animation.duration-.07);}return true;");
  // Only the trial's special wave and explicitly marked tower use these overrides.
  swap('m.sizeMul=bodyScale[m.role];m.barY=6*m.sizeMul+.5;', "m.sizeMul=m.courtTroop234?.wave==='touch'?0.48:bodyScale[m.role];m.barY=6*m.sizeMul+.5;");
  // Spine normally fades a concealed silhouette to 48%. In this trial that
  // nearly erases the neutral chest as well as the player standing beside it.
  // Apply after sight filtering. Never create or reveal a hidden view.
  swap('sk.color.a=previous*(inside?.48:1);',
    'const courtBrush=inside&&LAN.snapshot?.dukeChests234;sk.color.a=previous*(inside?(courtBrush?(model.theresisChestVisual?1:.88):.48):1);');
  swap('alpha:BRUSH9.at(MAP,{x:charX,z:charZ})?.48:1,restored:',
    'alpha:BRUSH9.at(MAP,{x:charX,z:charZ})?(LAN.snapshot?.dukeChests234 ? .88 : .48):1,restored:');
  const poolSource=readFileSync(path.join(dir234,'../visual-pool.js'),'utf8');
  swap('function spawnTower(team,def){',poolSource+'\nfunction spawnTower(team,def){');
  swap('v=spawnTower(u.team===me.team?"A":"E",{x:u.x,z:u.z,inner:', 'v=spawnTower(u.team===me.team?"A":"E",{x:u.x,z:u.z,dukePool234:u.dukePool234===true,inner:');
  swap('const m=makeTowerMesh(team,inner);m.g.position.set(x,0,z);', 'const isPool234=team==="E"&&def.dukePool234===true;const m=isPool234?bloodFont234():makeTowerMesh(team,inner);m.g.position.set(x,0,z);');
  swap('attachTowerRange(o);MAP_OBJS.push(o);','if(isPool234){o.dukePool234=true;o.type.name="血池防御塔";o.barY=o.type.barY=9.2;o.shotY=6.35;}attachTowerRange(o);MAP_OBJS.push(o);');
  swap('if(o.mesh)scene.remove(o.mesh);if(o.rangeVisual)', 'if(o.dukePool234&&o.mesh)disposeObj(o.mesh);if(o.mesh)scene.remove(o.mesh);if(o.rangeVisual)');
  swap('const shot={from,to,position:{...from},target:e.to,team:u?.team||caster.team,age:0', 'const pool234=e.dukePool234===true||u?.dukePool234===true;if(pool234){from.y=6.35;window.__DUKE234_VISUAL?.note("poolShot");} const shot={pool234,from,to,position:{...from},target:e.to,team:u?.team||caster.team,age:0');
  swap("TOWER_FX149N.flashes.push({kind:'muzzle',p:{...from}","TOWER_FX149N.flashes.push({pool234,kind:'muzzle',p:{...from}");
  swap("TOWER_FX149N.impacts++;TOWER_FX149N.flashes.push({kind:'hit',p:{...p.to}", "TOWER_FX149N.impacts++;if(p.pool234)window.__DUKE234_VISUAL?.note('poolHit');TOWER_FX149N.flashes.push({pool234:p.pool234,kind:'hit',p:{...p.to}");
  swap("stamp('trail_77',at,4.8,1.75,angle,.88,p.team,true);", "if(p.pool234){poolInk234(ctx,at,scale,'shot',p.age/p.life,angle);continue;}stamp('trail_77',at,4.8,1.75,angle,.88,p.team,true);");
  swap("if(f.kind==='muzzle')stamp('star_06',at", "if(f.pool234){poolInk234(ctx,at,scale,f.kind,t);continue;}if(f.kind==='muzzle')stamp('star_06',at");
  // The court sends its own synced projectile. Do not also dispatch the gold fallback orb.
  swap('function combatAttackVisual(caster,e){return nAttackRemote10(caster,e)}',"function combatAttackVisual(caster,e){if(e.hero==='duke234'){window.__DUKE234_VISUAL?.note('basicSuppressed');return;}return nAttackRemote10(caster,e)}");
  const aim='drawAim227();/* MINIONS194_BARS_RESET */';
  swap(aim,'window.__DUKE234_VISUAL?.paint();'+aim);
  return {runtime};
}
module.exports = {patchVisual,visuals234};
