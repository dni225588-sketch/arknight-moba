'use strict';
// OP250-03. Insert only into the isolated runtime. The battle configuration and
// native metadata remain separate authoritative inputs to this reversible layer.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const read = name => fs.readFileSync(path.join(__dirname, 'client-'+name+'.js'), 'utf8').replace(/\r\n/g,'\n');
const ids = ['qiubai','hellagur','chongyue','crownslayer'];
const anchors = {
  REG:'const MAP_CATALOG17=',
  RIG:'const MODEL_HEIGHT153=',
  AVATAR:'Object.assign(AVATARS,OFFICIAL_AVATARS1511);',
  ART:'/* TRIO209_FRAME_BP */',
  BP_ICONS:'(h.icons||[]).map((icon,index)=>',
  BP_END:"+'</div>'):'<div class=\"draftSelectionEmpty149s\">",
  AIM:'const ther233=LAN.active&&hero.key==="theresis";',
  TARGET:'/* DUKE_HUD234_MARKS_BEGIN */',
  HIT:'/* DUKE_HUD234_HIT_BEGIN */',
  RANGE:'const a=Math.atan2(nz,nx);for(let j=0;j<24;j++)',
  CARD:'card.innerHTML=\'<span class="prtsIndex">OP / \'',
  KEY:'if(!enabled||e.isComposing||editableFeedback201(e.target))return;',
  HUD:"document.documentElement.classList.toggle('talulah-preview-active',enabled);renderHud();",
  HUD_END:'draw();drawFx(scope);if(scope&&LAN.active)audioFrame(LAN.snapshot);',
  INSTALL:'window.__EXPANSION.ready=true;scoreInit();'
};
function bounds(id) {
  return ['\n/* OP250_CLIENT_'+id+'_BEGIN */\n','\n/* OP250_CLIENT_'+id+'_END */\n'];
}
function strip(source) {
  for (const id of Object.keys(anchors).reverse()) {
    const [begin,end] = bounds(id);
    const start = source.indexOf(begin), stop = source.indexOf(end);
    if (start < 0 && stop < 0) continue;
    assert(start>=0 && stop>start && start===source.lastIndexOf(begin) && stop===source.lastIndexOf(end),'OP250 '+id+' boundaries');
    source=source.slice(0,start)+source.slice(stop+end.length);
  }
  return source;
}
function patch(rt,cfg,metadata) {
  const clean = strip(rt), specs={};
  for (const key of ids) {
    const h=cfg.heroes[key], art=metadata.heroes[key];
    assert(h?.skills?.length===3 && h.talents.length && art?.avatar && art.pc && art.mobile && art.voice, key+' inputs');
    assert.equal(art.icons.length,h.extraSkill202?4:3);
    assert.equal(art.motions.length,art.icons.length);
    for (const model of [key+'250',key+'Walk250']) {
      const rig=metadata.rigs[model];
      assert(metadata.models[model]?.skel && rig?.height>0 && rig.animations.includes(rig.animation),model+' rig');
    }
    const rig=metadata.rigs[key+'250'];
    for (const a of [rig.attack,...art.motions]) assert(rig.animations.includes(a),key+' missing '+a);
    specs[key]=h;
  }
  const parts={
    REG:'const OP250_SPEC='+JSON.stringify(specs)+', OP250_ART=window.__OP250_ASSETS='+JSON.stringify(metadata)+', OP250_CLIENT={};\n'+read('register'),
    RIG:read('rigs'),
    AVATAR:'for(const key of Object.keys(OP250_SPEC))OFFICIAL_AVATARS1511[key]=OP250_ART.heroes[key].avatar;',
    ART:read('frame'),
    BP_ICONS:`(OP250_SPEC[h.key]?.extraSkill202 ? OP250_ART.heroes[h.key].icons.map((icon,i)=>'<span><img src="'+icon+'" alt=""><b>'+['Q',SET21.scheme==='lol'?'W':'空格','E','R'][i]+'</b></span>').join('') :`,
    BP_END:')',
    AIM:"const opAim250=!!(LAN.active&&OP250_SPEC[hero.key]);if(opAim250){if(sk.self)t={x:charX,z:charZ};r=sk.self?sk.range:sk.radius||1.45;}",
    TARGET:'opAim250?OP250_CLIENT.targets(i,t,sk):',
    HIT:'if(opAim250)hit=true;else',
    RANGE:'if(opAim250&&hero.key==="chongyue"&&i===0){const x=t.x+nx*3,z=t.z+nz*3;edge(t.x+px,t.z+pz,x+px,z+pz);edge(t.x-px,t.z-pz,x-px,z-pz);edge(x+px,z+pz,x-px,z-pz);edge(t.x+px,t.z+pz,t.x-px,t.z-pz);}',
    CARD:'if(OP250_SPEC[k]?.extraSkill202) sk="<span>Q</span><span>空格</span><span>E</span><span>R</span>";',
    KEY:'if(OP250_CLIENT.key?.(e))return;',
    HUD:"if(OP250_CLIENT.paint?.(field,combatStage003)){lastScheme='';}else{",
    HUD_END:'}',
    INSTALL:'(function installClient250(){\n'+['presentation','input','hud','animation'].map(read).join('\n')+'\n})();'
  };
  let out=clean;
  for (const [id,anchor] of Object.entries(anchors)) {
    const start=out.indexOf(anchor);
    assert(start>=0&&start===out.lastIndexOf(anchor),'OP250 anchor '+id);
    const [begin,end]=bounds(id);
    out=out.slice(0,start)+begin+parts[id]+end+out.slice(start);
  }
  assert.equal(strip(out),clean,'OP250 round trip');
  return out;
}
module.exports={patch,strip,ids};
