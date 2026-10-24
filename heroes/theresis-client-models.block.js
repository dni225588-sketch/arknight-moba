/* THERESIS_MODELS_20261023_BEGIN */
MODELS.theresis=THERESIS_CLIENT_ASSETS.model;
MODELS.theresisRarebox=THERESIS_CLIENT_ASSETS.chest;
MODELS.theresisShade=THERESIS_CLIENT_ASSETS.shade.model;
function registerTheresisUi(){
 const list=HEROES.theresis.skills;LAN_SKILLS.theresis=list.map(s=>s.desc);tacticalDescriptions.theresis=LAN_SKILLS.theresis;
 SKILL_VFX_DATA.theresis=list.map(s=>({name:s.name,color:s.color,shape:s.shape,phases:{cast:[],hit:[],loop:[],end:[]}}));
}
function theresisCalibrateModel(m,chest=false,modelKey='theresis'){
 const sk=new spine.Skeleton(m.data),st=new spine.AnimationState(new spine.AnimationStateData(m.data));sk.setToSetupPose();st.setAnimation(0,'Idle',true);st.update(.2);st.apply(sk);sk.updateWorldTransform();
 let top=-Infinity,bottom=Infinity,left=Infinity,right=-Infinity,foot=Infinity;
 for(const slot of sk.slots){const a=slot.attachment;if(!a||!a.color||slot.color.a*a.color.a<.001||(!chest&&/Sword|Light/.test(slot.data.name)))continue;let v;
  if(a instanceof spine.RegionAttachment){v=new Float32Array(8);a.computeWorldVertices(slot.bone,v,0,2);}else if(a instanceof spine.MeshAttachment){v=new Float32Array(a.worldVerticesLength);a.computeWorldVertices(slot,0,v.length,v,0,2);}else continue;
  for(let i=0;i<v.length;i+=2){left=Math.min(left,v[i]);right=Math.max(right,v[i]);bottom=Math.min(bottom,v[i+1]);top=Math.max(top,v[i+1]);if(/(?:L|R)_Foot$/.test(slot.data.name))foot=Math.min(foot,v[i+1]);}
 }
 if(!chest&&Number.isFinite(foot))bottom=foot;const height=top-bottom;if(!(height>1))throw Error('特雷西斯原模型身体标定失败');
 // Read the existing hero table after its one-time 1517 expansion; never apply that factor twice.
 const reference=chest?null:MODEL_HEIGHT153.chen,target=chest?3:reference.height*reference.scale;
 if(!(target>0))throw Error('Unified hero model height is unavailable');
 m.scale=target/height;m.bottom=bottom;m.centerX=chest?(left+right)/2:(sk.findBone('F_Chest')?.worldX||0);
 if(!chest){const row={height,scale:m.scale,bottom,centerX:m.centerX,expansion1517:true,theresisUniformReference:'chen'};MODEL_HEIGHT153[modelKey]=row;m.height153=row;delete m.scaleCorrection149;HEROES.theresis.sizeMul=1;if(HERO_UNITS.hu_theresis)HERO_UNITS.hu_theresis.sizeMul=1;}
 m.theresisCalibration={height,bottom,top,left,right,target,reference:chest?null:{table:'MODEL_HEIGHT153',key:'chen',height:reference.height,scale:reference.scale,expansion1517:!!reference.expansion1517},worldHeight:target*CHAR_SCALE,method:chest?'original Idle visible bounds; fixed chest display height':'original Idle visible body, excluding weapon/light, original foot soles; existing unified hero display height'};
}
let theresisHeroLoading=null;
async function loadTheresisModel(){
 registerTheresisUi();
 if(!models.theresis){if(!theresisHeroLoading)theresisHeroLoading=loadModel(MODELS.theresis).then(m=>{theresisCalibrateModel(m);models.theresis=m;return m;}).finally(()=>{theresisHeroLoading=null;});await theresisHeroLoading;}
 const h=HEROES.theresis;h.atkAnim='Attack';h.atkEnd=5.5;h.atkScale=8.4;h.skills[0].animation=h.skills[0].anim='Attack';for(let i=1;i<3;i++)h.skills[i].animation=h.skills[i].anim='Idle';
 const type=HERO_UNITS.hu_theresis;if(type){type.modelKey='theresis';type.buildKey=undefined;type.idle='Idle';type.move='Move';type.attack='Attack';type.die='Idle';}
 await loadTheresisShade();return models.theresis;
}
let theresisChestLoading=null;
async function loadTheresisChest(){if(models.theresisRarebox)return models.theresisRarebox;if(theresisChestLoading)return theresisChestLoading;theresisChestLoading=loadModel(MODELS.theresisRarebox).then(m=>{theresisCalibrateModel(m,true);models.theresisRarebox=m;return m;}).finally(()=>{theresisChestLoading=null;});return theresisChestLoading;}
let theresisShadeLoading=null;
async function loadTheresisShade(){if(models.theresisShade)return models.theresisShade;if(theresisShadeLoading)return theresisShadeLoading;theresisShadeLoading=loadModel(MODELS.theresisShade).then(m=>{for(const name of ['Idle','Start','Die','Skill_1_Begin','Skill_1_Loop','Skill_1_End'])if(!m.data.findAnimation(name))throw Error('Original trap761 animation missing: '+name);theresisCalibrateModel(m,false,'theresisShade');m.theresisSource='trap_761_skzthx';m.theresisMaterial=THERESIS_CLIENT_ASSETS.shade.material;m.theresisActions=THERESIS_CLIENT_ASSETS.shade.actions;models.theresisShade=m;return m;}).finally(()=>{theresisShadeLoading=null;});return theresisShadeLoading;}
HERO_UNITS.theresisRarebox={id:'theresisRarebox',name:'尖刺宝箱',color:'#d9af6b',modelKey:'theresisRarebox',hp:1,armor:0,mr:0,ad:0,speed:0,range:0,atkCd:1,sizeMul:1,barY:4.3,isHero:false,idle:'Idle',move:'Idle',attack:'Idle',die:'Die',gold:0};
HERO_UNITS.theresisShade={id:'theresisShade',name:'尊主的残影',color:'#78d7f2',modelKey:'theresisShade',hp:1,armor:0,mr:0,ad:0,speed:0,range:0,atkCd:1,sizeMul:1,barY:8.2,isHero:true,idle:'Idle',move:'Idle',attack:'Skill_1_End',die:'Die',gold:0};
const theresisModelsBase=loadModels23;
loadModels23=async function(){await theresisModelsBase.apply(this,arguments);if(!MOBILE_BOOT177||MOBILE177.current==='theresis')await loadTheresisModel();};
const theresisMobileModelBase=mobileLegacyHero177;
mobileLegacyHero177=async function(h){if(h==='theresis')return loadTheresisModel();return theresisMobileModelBase.apply(this,arguments);};
/* THERESIS_MODELS_20261023_END */
