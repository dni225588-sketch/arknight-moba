'use strict';
/* 锏客户端接入：只替换自己的有界块；先验证全部输入再写入。 */
const fs = require('node:fs'), path = require('node:path');
const ROOT = path.resolve(__dirname, '..');
const U = require('./jian186-patch-utils.cjs');
const CLIENT = '/* JIAN186_CLIENT */';
const MODEL = '/* JIAN186_MODELS */';

function replaceClient(source, block) {
  const at = source.indexOf(CLIENT);
  if (at < 0) {
    const anchor = source.indexOf('HEROES.chen=');
    if (anchor < 0) throw Error('anchor missing: HEROES.chen');
    const lineEnd = source.indexOf('\n', anchor);
    if (lineEnd < 0) throw Error('hero registration line end missing');
    return source.slice(0, lineEnd + 1) + block + source.slice(lineEnd + 1);
  }
  U.uniqueIndex(source, CLIENT);
  const eol = source.indexOf('\n', at);
  if (eol < 0) throw Error('client block line end missing');
  const old = source.slice(at + CLIENT.length, eol).trim();
  if (!old.startsWith('var ASSETS_JIAN186=') || !old.endsWith('AVATARS.jian=ASSETS_JIAN186.heroes.jian.avatar;')) throw Error('unrecognized legacy client block');
  let end = eol + 1;
  const endMarker = '/* JIAN186_CLIENT_END */';
  if (source.startsWith(endMarker, end)) {
    U.uniqueIndex(source, endMarker);
    end += endMarker.length;
    if (source.startsWith('\r\n', end)) end += 2;
    else if (source[end] === '\n') end++;
  } else if (source.includes(endMarker)) throw Error('misplaced client end marker');
  return source.slice(0, at) + block + source.slice(end);
}

function modelBlock() {
  // MODELS/HERO_UNITS exist here; declaration-hoisted loaders are wrapped before
  // the later established loader wrappers capture them. No shared model changes.
  return MODEL + `
MODELS.jian186=ASSETS_JIAN186.heroes.jian.models.jian186;
MODELS.jian186Walk=ASSETS_JIAN186.heroes.jian.models.jian186Walk;
function registerJianUi186(){
 const list=HEROES.jian.skills;
 LAN_SKILLS.jian=list.map(s=>s.desc);tacticalDescriptions.jian=LAN_SKILLS.jian;
 SKILL_VFX_DATA.jian=list.map(s=>({name:s.name,color:s.color,shape:s.shape,phases:{cast:[],hit:[],loop:[],end:[]}}));
}
function jianBodyBounds186(sk,prefix){
 const bounds={minX:Infinity,minY:Infinity,maxX:-Infinity,maxY:-Infinity},feet=[];let slots=0;
 for(const slot of sk.slots){
  const a=slot.attachment;if(!slot.data.name.startsWith(prefix)||!a||typeof a.computeWorldVertices!=='function'||slot.color.a<=.001||a.color?.a<=.001)continue;
  let vertices;if(a.computeWorldVertices.length>=6){vertices=new Float32Array(a.worldVerticesLength);a.computeWorldVertices(slot,0,a.worldVerticesLength,vertices,0,2);}else{vertices=new Float32Array(8);a.computeWorldVertices(slot.bone,vertices,0,2);}
  const box={minX:Infinity,minY:Infinity,maxX:-Infinity,maxY:-Infinity};
  for(let i=0;i<vertices.length;i+=2){box.minX=Math.min(box.minX,vertices[i]);box.maxX=Math.max(box.maxX,vertices[i]);box.minY=Math.min(box.minY,vertices[i+1]);box.maxY=Math.max(box.maxY,vertices[i+1]);}
  if(!Object.values(box).every(Number.isFinite))throw Error('锏原版身体附件坐标错误 '+slot.data.name);
  for(const key of ['minX','minY'])bounds[key]=Math.min(bounds[key],box[key]);for(const key of ['maxX','maxY'])bounds[key]=Math.max(bounds[key],box[key]);
  if(slot.data.name===prefix+'L_Foot'||slot.data.name===prefix+'R_Foot')feet.push({slot:slot.data.name,...box});slots++;
 }
 if(slots<20||feet.length!==2||!Object.values(bounds).every(Number.isFinite))throw Error('锏缺少完整原版身体/双脚附件 '+prefix);
 return{...bounds,feet,slots};
}
function calibrateJianModel186(m,role){
 const walk=role==='walk',prefix=walk?'F_':'B_',pose=walk?'Move':'Idle',sk=new spine.Skeleton(m.data),state=new spine.AnimationState(new spine.AnimationStateData(m.data));
 sk.setToSetupPose();state.setAnimation(0,pose,true);state.update(.2);state.apply(sk);sk.updateWorldTransform();
 const bounds=jianBodyBounds186(sk,prefix),bottom=Math.min(...bounds.feet.map(f=>f.minY)),height=bounds.maxY-bottom,chest=sk.findBone(prefix+'Chest');
 if(!(height>150)||!chest)throw Error('锏原版站姿身体标定失败 '+role);
 m.scale=TARGET_H/height;m.bottom=bottom;m.centerX=chest.worldX;
 m.jianCalibration186={role,prefix,pose,time:.2,bodyBounds:bounds,height,bottom,centerX:m.centerX,targetHeight:TARGET_H,scale:m.scale,method:'visible-body-attachments-and-two-foot-soles; native reference animation'};
 m.height153={height,scale:m.scale,bottom,centerX:m.centerX,source:'jian186 original '+pose+' body attachment bounds'};
 if(![m.scale,m.bottom,m.centerX].every(Number.isFinite)||!(m.scale>0))throw Error('锏原版模型体高校准失败 '+role);
}
async function loadJianModel186(){
 registerJianUi186();
 if(!models.jian186)models.jian186=await loadModel(MODELS.jian186);
 if(!models.jian186Walk)models.jian186Walk=await loadModel(MODELS.jian186Walk);
 const m=models.jian186,h=HEROES.jian,data=m.data;
 calibrateJianModel186(m,'battle');calibrateJianModel186(models.jian186Walk,'walk');
 if(!models.jian186Walk.data.findAnimation('Move'))throw Error('锏原版移动模型缺少Move动画');
 const names=data.animations.map(a=>a.name),pick=(...choices)=>choices.find(n=>names.includes(n));
 const attack=pick('Attack','Attack_1','Attack_A')||names.find(n=>/^Attack/i.test(n));
 if(!attack||!names.includes('Idle'))throw Error('锏缺少基础原版动画');
 h.atkAnim=attack;h.atkEnd=data.findAnimation(attack).duration;
 h.skills.forEach((s,i)=>{const n=i+1;s.animation=pick('Skill_'+n,'Skill_'+n+'_Begin','Skill_'+n+'_Start',attack,'Idle');s.anim=s.animation;s.animEnd=data.findAnimation(s.animation).duration;});
 const u=HERO_UNITS.hu_jian;if(u){u.modelKey='jian186';u.buildKey='jian186Walk';u.attack=attack;u.idle='Idle';u.move='Move';}
 return m;
}
const jianModelsBase186=loadModels23;
loadModels23=async function(){await jianModelsBase186.apply(this,arguments);if(!MOBILE_BOOT177||MOBILE177.current==='jian')await loadJianModel186();};
const jianMobileBase186=mobileLegacyHero177;
mobileLegacyHero177=async function(h){if(h==='jian')return loadJianModel186();return jianMobileBase186.apply(this,arguments);};
/* JIAN186_MODELS_END */
`;
}

function replaceModels(source, block) {
  const at = source.indexOf(MODEL);
  if (at < 0) {
    const anchor = U.uniqueIndex(source, 'const MODEL_HEIGHT153=', 'model registration anchor');
    if (source.indexOf('const MODELS=') < 0 || source.indexOf('const HERO_UNITS=') < 0 || source.indexOf('const HERO_UNITS=') > anchor) throw Error('model registration order changed');
    return source.slice(0, anchor) + block + source.slice(anchor);
  }
  U.uniqueIndex(source, MODEL);
  const endMarker = '/* JIAN186_MODELS_END */';
  const tail = U.uniqueIndex(source, endMarker);
  if (tail <= at) throw Error('model block end precedes start');
  let end = tail + endMarker.length;
  if (source.startsWith('\r\n', end)) end += 2;
  else if (source[end] === '\n') end++;
  return source.slice(0, at) + block + source.slice(end);
}

function buildRuntime(src, cfg, meta, installJian186) {
  if (!cfg || cfg.key !== 'jian' || !Array.isArray(cfg.skills)) throw Error('config: heroes.jian missing/invalid');
  const iconsM = src.match(/icons:(\[[^\]]*\])/);
  if (!iconsM) throw Error('existing three-skill icon source missing');
  const icons = iconsM[1];
  const iconList = JSON.parse(icons);
  if (!Array.isArray(iconList) || iconList.length < 3 || !iconList.every(x => typeof x === 'string')) throw Error('three skill icon URLs required by HUD');
  const desc = Array.isArray(cfg.desc) ? cfg.desc.map(String) : (cfg.desc == null ? [] : [String(cfg.desc)]);
  const clientCfg = JSON.stringify({
    key: 'jian', avatar: 'jian', name: cfg.name, title: cfg.title, role: cfg.role, range: cfg.range,
    atkAnim: 'Attack', atkEnd: 'ATTACK_ANIM_END', atkScale: 'ATTACK_TIME_SCALE',
    sizeMul: 1, barY: 8.2, battleModel: 'jian186', walkModel: 'jian186Walk',
    base: cfg.base, skills: cfg.skills, talents: cfg.talents, desc,
    disabled: cfg.disabled, previewOnly: cfg.previewOnly,
    excludeFromAIPool: cfg.excludeFromAIPool, unavailableReason: cfg.unavailableReason
  }).replace(/"ATTACK_ANIM_END"/g, 'ATTACK_ANIM_END')
    .replace(/"ATTACK_TIME_SCALE"/g, 'ATTACK_TIME_SCALE')
    .replace(/}$/, ',"icons":' + icons + '}');
  if (!meta.walk?.atlas || !meta.walk?.skel || !meta.walk?.png) throw Error('original jian walk metadata missing; run tools/add-jian186-walk.cjs first');
  const models = { jian186: {
    atlas: 'assets/' + meta.atlas.file, skel: 'assets/' + meta.skel.file, png: 'assets/' + meta.png.file
  }, jian186Walk: {
    atlas: 'assets/' + meta.walk.atlas.file, skel: 'assets/' + meta.walk.skel.file, png: 'assets/' + meta.walk.png.file
  } };
  const portrait = 'assets/' + meta.portrait.file;
  const heroEntry = '{config:' + clientCfg + ',models:' + JSON.stringify(models) + ',icons:' + icons +
    ',avatar:' + JSON.stringify(portrait) + ',portrait:' + JSON.stringify(portrait) +
    ',portraitMeta:{"w":180,"h":180,"eye":[90,72],"face":78,"nativeAvatar":true}}';
  const block = CLIENT + 'var ASSETS_JIAN186={"heroes":{"jian":' + heroEntry + '}};' +
    'HEROES.jian=ASSETS_JIAN186.heroes.jian.config;AVATARS.jian=ASSETS_JIAN186.heroes.jian.avatar;\n/* JIAN186_CLIENT_END */\n';
  let out = replaceClient(src, block);
  const coreEnd = 'return module.exports;})();';
  U.uniqueIndex(out, coreEnd, 'CORE23 end');
  const coreBlock = U.installerBlock('JIAN186_CORE', installJian186);
  const replaced = U.replaceInstaller(out, 'JIAN186_CORE', coreBlock);
  out = replaced === null ? out.replace(coreEnd, coreBlock + coreEnd) : replaced;
  out = replaceModels(out, modelBlock());
  U.syntax(out, 'jian186 runtime');
  return { out, models };
}

function prepare(root = ROOT) {
  const game = path.join(root, 'game'), assets = path.join(game, 'assets');
  const htmlPath = path.join(game, 'moba_single.html'), manifestPath = path.join(game, 'assets-manifest.json');
  const html = fs.readFileSync(htmlPath, 'utf8'), runtimeName = U.linkedRuntime(html);
  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  if (!manifest[runtimeName]) throw Error('linked runtime missing from manifest: ' + runtimeName);
  const meta = JSON.parse(fs.readFileSync(path.join(root, 'heroes', 'jian186-assets.json'), 'utf8'));
  U.validateAssets(root, meta, manifest);
  const cfg = JSON.parse(fs.readFileSync(path.join(game, 'lan-config.json'), 'utf8')).heroes.jian;
  const mod = path.join(root, 'heroes', 'jian186.cjs');
  delete require.cache[require.resolve(mod)];
  const { installJian186 } = require(mod);
  const src = fs.readFileSync(path.join(assets, runtimeName), 'utf8');
  const { out, models } = buildRuntime(src, cfg, meta, installJian186);
  const sha = U.sha256(out), newName = 'runtime-05-' + sha.slice(0, 20) + '.js';
  const newPath = path.join(assets, newName), oldPath = path.join(assets, runtimeName);
  const nextHtml = html.replaceAll(runtimeName, newName);
  if (U.linkedRuntime(nextHtml) !== newName) throw Error('new HTML runtime validation failed');
  const oldEntry = manifest[runtimeName];
  delete manifest[runtimeName];
  manifest[newName] = { ...oldEntry, mime: 'text/javascript', bytes: Buffer.byteLength(out) };
  const reportPath = path.join(root, 'heroes', 'jian186-client.json');
  let previous = null;
  if (fs.existsSync(reportPath)) { try { previous = JSON.parse(fs.readFileSync(reportPath, 'utf8')); } catch (_) {} }
  const report = { runtime: newName, bytes: Buffer.byteLength(out), sha256: sha, models, hero: 'jian',
    at: previous?.sha256 === sha ? previous.at : new Date().toISOString() };
  const changes = [[newPath, out], [manifestPath, JSON.stringify(manifest) + '\n'], [htmlPath, nextHtml], [reportPath, JSON.stringify(report, null, 2)]];
  return { changes, removals: newName === runtimeName ? [] : [oldPath], runtimeName, newName, bytes: report.bytes };
}
function main() {
  const plan = prepare();
  const changed = U.commitFiles(plan.changes, plan.removals);
  console.log('jian client:', plan.runtimeName, '->', plan.newName, '| UTF-8 bytes', plan.bytes, '| changed files', changed);
}
if (require.main === module) main();
module.exports = { buildRuntime, replaceClient, replaceModels, modelBlock, prepare };
