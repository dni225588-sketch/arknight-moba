'use strict';
const assert = require('node:assert/strict');
const vm = require('node:vm');
const data = require('./metadata.json');
const rigs = require('./rigs.json');
const fx = require('./fx.json');
const frames = {
  ray:      {eye:[.609,.351], companion:[.403,.456], bp:'55% 25%', deployZoom:1.6},
  magallan: {eye:[.500,.384], companion:[.661,.538], bp:'50% 27%', deployZoom:1.55},
  lee:      {eye:[.576,.276], companion:[.397,.193], bp:'53% 19%', deployZoom:1.6}
};

function installEarly(meta) {
  window.__TRIO209_ASSETS = meta;
  for (const [key, art] of Object.entries(meta.heroes)) {
    const h = HEROES[key];
    if (!h || h.skills.length !== 3) throw Error('Missing selectable trio operator ' + key);
    const rig = meta.rigs[h.battleModel];
    AVATARS[key] = art.avatar;
    h.avatar = key;
    h.icons = art.icons.slice();
    h.atkAnim = rig.attack;
    h.atkEnd = rig.duration;
    const animations = {
      ray:['Skill_1_Begin','Skill_2_Begin','Skill_3_Begin'],
      magallan:['Skill','Skill','Skill'],
      lee:['Skill_2_Start','Skill_2_Attack','Skill_3_Start']
    }[key];
    h.skills.forEach((s,i) => { s.anim = s.animation = animations[i]; });
  }
}

function installModels() {
  const meta = window.__TRIO209_ASSETS, inflight = new Map();
  Object.assign(MODELS, meta.models);
  async function loadNative(key) {
    if (!meta.models[key]) throw Error('Unknown trio model: ' + key);
    const calibrate = (base) => {
      if (base.trio209) return base;
      const r = meta.rigs[key], chen = MODEL_HEIGHT153.chen;
      if (!base.data.findAnimation(r.animation)) throw Error('Original missing animation ' + key + '/' + r.animation);
      const owner = key.startsWith('magallanDrone') ? 'magallan' : key.startsWith('raySand') ? 'ray' : null;
      const target = chen.height * chen.scale;
      // Native tokens share skeletal units with their operator. Leave the
      // floating drone's original ground offset intact.
      const scale = target / (owner ? meta.rigs[owner+'Trio209'].height : r.height);
      const bottom = owner ? 0 : r.bottom;
      const height = {height:r.height, scale, bottom, centerX:r.centerX, expansion1517:true, trio209:true};
      MODEL_HEIGHT153[key] = base.height153 = height;
      Object.assign(base, {scale, bottom, centerX:r.centerX, trio209:true});
      delete base.scaleCorrection149;
      return base;
    };
    if (models[key]) return calibrate(models[key]);
    if (!inflight.has(key)) {
      const task = loadModel(MODELS[key]).then(m => models[key] = calibrate(m));
      inflight.set(key, task);
      task.then(()=>inflight.delete(key),()=>inflight.delete(key));
    }
    return inflight.get(key);
  }
  const previous = mobileLegacyHero177;
  mobileLegacyHero177 = async function(key) {
    if (!meta.heroes[key]) return previous.apply(this, arguments);
    const h = HEROES[key];
    await Promise.all([loadNative(h.battleModel),loadNative(h.walkModel)]);
  };
  window.__TRIO209_PRESENTATION = Object.freeze({loadModel:loadNative});
}

function installDraft(focus) {
  const meta = window.__TRIO209_ASSETS, existing = window.__DEPLOYMENT_E2203;
  for (const [key, src] of Object.entries(meta.heroes)) {
    const f=focus[key], mobile=MOBILE_BOOT177;
    const bp = {portrait:mobile?src.mobile:src.pc, portraitPosition:mobile?'50% 25%':f.bp,
      portraitOpacity:.55, elite:2, eye:f.eye, anchor:f.companion};
    window.__DRAFT_PRESENTATION_RELEASE201.portraits[key] = bp;
    window.__DRAFT_PRESENTATION_RELEASE201.voices[key] = src.voice;
    DRAFT_PRESENTATION149V.heroes[key] = {...(DRAFT_PRESENTATION149V.heroes[key] || {}),
      portrait:bp.portrait, skin:'精英二', voice:src.voice};
    existing.definitions[key] = {elite:2, charId:src.charId, nativeCanvas:src.e2SourceSize,
      pc:src.pc, mobile:src.mobile, eye:f.eye, faceTarget:{pc:[.51,.28],mobile:[.51,.30]},
      focus:{pc:[50,50,f.deployZoom],mobile:[50,50,1.38]}};
    existing.bpDefinitions[key] = bp;
  }
}

function frameDraft(artwork, original, panel, bounds, center, footer) {
  if (!window.__TRIO209_ASSETS.heroes[artwork.dataset.hero]) return;
  const upper=panel.querySelector('.draftTeam149s').getBoundingClientRect().top-bounds.top;
  const pool=panel.querySelector('.draftPoolHeader149s')?.getBoundingClientRect();
  const lower=pool && pool.top>bounds.top+upper+32 ? pool.top-bounds.top : footer.top-bounds.top;
  const span=Math.max(64,lower-upper);
  const narrow=MOBILE_BOOT177 || matchMedia('(pointer:coarse)').matches || bounds.width<960;
  const size=narrow ? Math.min(bounds.width*.72,Math.max(160,span*4.1)) : Math.min(bounds.width*.88,bounds.height*1.45);
  // Keep the illustrated face to the right of the independently animated chibi,
  // between the real top banner and the roster. Preserve the full E2 canvas.
  const targetX=narrow ? bounds.width*.65 : center.left-bounds.left+center.width*.67;
  const targetY=upper+span*(narrow?.45:.38);
  Object.assign(artwork.style,{inset:'auto',right:'auto',bottom:'auto',
    left:(targetX-original.eye[0]*size)+'px',top:(targetY-original.eye[1]*size)+'px',
    width:size+'px',height:size+'px'});
  artwork.style.setProperty('object-fit','contain','important');
  artwork.style.setProperty('object-position','50% 50%','important');
}

const blocks = {
  ART: {anchor:'const MAP_CATALOG17=', code:'('+installEarly.toString()+')('+
    JSON.stringify({...data, rigs, fx})+');'},
  RIGS: {anchor:'const MODEL_HEIGHT153=', code:'('+installModels.toString()+')();'},
  AVATARS: {anchor:'Object.assign(AVATARS,OFFICIAL_AVATARS1511);', code:
    'for(const [k,row] of Object.entries(window.__TRIO209_ASSETS.heroes)) OFFICIAL_AVATARS1511[k]=row.avatar;'},
  DRAFT: {anchor:'window.__EXPANSION.ready=true;scoreInit();',
    code:'('+installDraft.toString()+')('+JSON.stringify(frames)+');'}
};
function patchRuntime(source) {
  const framingAnchor="width:'100%',height:height+'px'});}}else Object.assign(layer.style,{left:(left-bounds.left)";
  const framingPatch="width:'100%',height:height+'px'});}/* TRIO209_FRAME_BP */("+frameDraft.toString()+")(artwork,original,panel,bounds,center,footer);}else Object.assign(layer.style,{left:(left-bounds.left)";
  if (!source.includes('/* TRIO209_FRAME_BP */')) {
    assert.equal(source.split(framingAnchor).length,2,'Unique native E2 framing section');
    source=source.replace(framingAnchor,()=>framingPatch);
  }
  for (const [id, {anchor,code}] of Object.entries(blocks)) {
    const marker = '/* TRIO209_PRESENTATION_'+id+' */';
    const block='\n'+marker+'\n'+code+'\n';
    if(source.includes(marker)) {
      assert(source.includes(block), 'Incompatible trio presentation layer '+id);
      continue;
    }
    assert.equal(source.split(anchor).length,2,'Unique presentation anchor '+id);
    const i = source.indexOf(anchor);
    source=source.slice(0,i)+block+source.slice(i);
  }
  new vm.Script(source);
  return source;
}
module.exports={patchRuntime};
