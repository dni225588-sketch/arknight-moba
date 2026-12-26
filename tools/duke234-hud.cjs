'use strict';
// BOSS-234-03. Keep the registration and mobile-aim edits reversible. This
// module is run on the candidate only. No changes to the inherited CORE23.
const fs = require('node:fs'), path = require('node:path'), assert = require('node:assert/strict'), crypto=require('node:crypto');
const read = f => fs.readFileSync(path.join(__dirname, '../art-source/duke234/',f),'utf8');
const block = (id,s) => '/* DUKE_HUD234_'+id+'_BEGIN */'+s+'/* DUKE_HUD234_'+id+'_END */';
function stripHud(runtime) {
  return runtime.replace(/\/\* DUKE_HUD234_(\w+)_BEGIN \*\/[\s\S]*?\/\* DUKE_HUD234_\1_END \*\//g,'');
}
function patchHud({runtime,config,game}) {
  const source = stripHud(runtime);
  runtime=source;
  function before(anchor,key,code) {
    const p=runtime.indexOf(anchor);
    assert(p>=0&&runtime.lastIndexOf(anchor)===p, 'Expected unique Duke HUD anchor '+key);
    runtime=runtime.slice(0,p)+block(key,code)+runtime.slice(p);
  }
  const hero=config.heroes.duke234;
  assert(hero?.skills?.length===3 && hero.skills.every(s=>s.blood?.length), 'Missing Duke hero definition');
  const art=require('./duke234-visual.cjs').visuals234(game);
  assert(art.avatar && art.portrait && art.model, 'Missing Duke artwork');
  const icons=['q','e','r'].map(key=>{
    const svg=read('hud-'+key+'.svg');
    const name='assets/'+crypto.createHash('sha256').update(svg).digest('hex')+'.svg';
    const dest=path.join(game,name);
    if(fs.existsSync(dest))assert.equal(fs.readFileSync(dest,'utf8'),svg);
    else fs.writeFileSync(dest,svg,{flag:'wx'});
    return name;
  });
  before('const MAP_CATALOG17=','REGISTER','\nconst DUKE_SPEC234='+JSON.stringify(hero)+',DUKE_ART234='+JSON.stringify({...art,icons})+';\n'+read('hud-register.js'));
  before('Object.assign(AVATARS,OFFICIAL_AVATARS1511);','AVATARS','OFFICIAL_AVATARS1511.duke234=DUKE_ART234.avatar;');
  before('const previewRoles149x=', 'FILTER',"heroRoles.duke234=['mage'];");
  before('/* TRIO209_FRAME_BP */','FRAME',read('hud-frame.js'));
  before('function scorePortrait164(', 'DEPLOY','DEPLOY_FOCAL164.duke234=[48,0,1.58];');
  before('uctx.fillStyle="#0d1b3a";roundRect(left,bottom+2,barW,mh,2);','TRACK','const blood234=level>0&&((status&&status.duke234)||(!status&&hero.key==="duke234"));if(blood234)uctx.fillStyle="#410f23";else ');
  before('uctx.fillStyle="#3d7ae0";roundRect(left,bottom+2,Math.max(1,barW*mfrac),mh,2);','FILL','if(blood234)uctx.fillStyle="#fc365c";else ');
  before('stun:e.stun||0,ignite:e.ignite&&e.ignite.t>0?e.ignite.t:0,exhaust:e.exhaust&&e.exhaust.t>0?e.exhaust.t:0},e.net?.kind===','TRACK_REMOTE','duke234:e.net?.hero==="duke234",');
  // The base circle adds one unit to the area. Match the server's unpadded
  // radius instead, and show only the first legal body along the ultimate.
  before('if(ther233&&shape==="line")t=theresisEnd233(t,range);','AIM',
    'const dukeAim234=LAN.active&&hero.key==="duke234";if(dukeAim234){if(i===2)t=theresisEnd233(t,range);else if(shape==="selfCircle"){t={x:charX,z:charZ};r=sk.range;}else r=sk.aoe;}');
  before('ther233?theresisMarks233(i,t,sk):enemies.concat(', 'MARKS','dukeAim234?dukeMarks234(i,t,sk):');
  before('if(ther233)hit=true;else if(shape==="cone")','HIT','if(dukeAim234)hit=true;else ');
  before("if(a.dir233)a.p=theresisPoint233(a);", 'MOBILE_POINT','if(a.duke234)a.p=dukePoint234(a);else ');
  before('if(a.dir233&&!canceled){','UP',
    "if(a.duke234&&!canceled){if(hero.key!=='duke234'||LAN.me?.duke234?.possessed)canceled=true;else if(Number.isFinite(e.clientX)&&Number.isFinite(e.clientY))mobileAimMove149o(e);}");
  // Mobile pointer handlers capture the release function during boot, so
  // initial and release logic run through the same in-place dispatch.
  before('if(!me)return;LAN.me=me;champXp=me.xp||0;', 'SWAP',
    'dukeSwap234(me);');
  before('if(u.id===LAN.id)continue;let v=LAN.views.get(u.id);','SWAP_REMOTE',
    'if(u.duke234&&u.id!==LAN.id)dukeSwapRemote234(u);');
  before('(async function boot(){mobileStage177(', 'LINKS',read('hud-links.js'));
  before('window.__EXPANSION.ready=true;scoreInit();','CLIENT','\n'+read('hud-client.js'));
  assert.equal(stripHud(runtime),source,'Duke HUD not reversible');
  return {runtime,config};
}
module.exports={patchHud,stripHud};
