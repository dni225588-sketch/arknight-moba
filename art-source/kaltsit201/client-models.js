MODELS.kaltsit201=ASSETS_KALTSIT201.models.battle;
MODELS.kaltsitWalk201=ASSETS_KALTSIT201.models.walk;
MODELS.kaltsitMon3tr201=ASSETS_KALTSIT201.models.petBattle;
let kaltsitModelPending201=null;
function calibrateKaltsit201(model,role){
 const c=ASSETS_KALTSIT201.calibration,b=role==='walk'?c.doctorMove:role==='petBattle'?c.petIdle:c.doctorIdle;
 const ref=MODEL_HEIGHT153.chen,target=ref.height*ref.scale,doctorScale=target/c.doctorIdle.height;
 if(!(b?.height>100&&target>0))throw Error('Kaltsit native body calibration missing');
 model.scale=role==='walk'?target/b.height:doctorScale;model.bottom=b.minY;model.centerX=(b.minX+b.maxX)/2;
 model.kaltsitCalibration201={role,scale:model.scale,bottom:model.bottom,centerX:model.centerX,height:b.height,worldHeight:b.height*model.scale*CHAR_SCALE,reference:'chen visible body',nativePetRatio:c.petToDoctorIdleHeight};
 model.height153={height:b.height,scale:model.scale,bottom:model.bottom,centerX:model.centerX,expansion1517:true,kaltsit201:true};MODEL_HEIGHT153[role==='walk'?'kaltsitWalk201':role==='petBattle'?'kaltsitMon3tr201':'kaltsit201']=model.height153;delete model.scaleCorrection149;
}
async function loadKaltsitModels201(){
 if(['kaltsit201','kaltsitWalk201','kaltsitMon3tr201'].every(k=>models[k]?.kaltsitCalibration201))return models.kaltsit201;
 if(kaltsitModelPending201)return kaltsitModelPending201;
 kaltsitModelPending201=(async()=>{
  // PC may already have populated MODELS through its regular loader. Calibrate
  // that same cached model, without fetching or allocating another rig.
  for(const [key,role]of[['kaltsit201','battle'],['kaltsitWalk201','walk'],['kaltsitMon3tr201','petBattle']]){const m=models[key]||await loadModel(MODELS[key]);if(!m.kaltsitCalibration201)calibrateKaltsit201(m,role);models[key]=m;}
  for(const [key,names]of[['kaltsit201',['Idle','Attack','Die']],['kaltsitWalk201',['Move']],['kaltsitMon3tr201',['Idle','Attack','Skill','Skill_2','Die','Start']]])for(const name of names)if(!models[key].data.findAnimation(name))throw Error('Kaltsit original animation missing: '+key+'/'+name);
  const h=HEROES.kaltsit;h.atkAnim='Attack';h.atkEnd=.6;h.atkScale=ASSETS_KALTSIT201.attackContact.doctor/SPEC_KALTSIT201.doctor.windup;
  const u=HERO_UNITS.hu_kaltsit;if(u){u.modelKey='kaltsit201';u.buildKey='kaltsitWalk201';u.attack='Attack';u.idle='Idle';u.move='Move';u.die='Die';}
  return models.kaltsit201;
 })().finally(()=>kaltsitModelPending201=null);return kaltsitModelPending201;
}
const kaltsitLegacyLoader201=mobileLegacyHero177;
mobileLegacyHero177=async function(h){if(h==='kaltsit')return loadKaltsitModels201();return kaltsitLegacyLoader201.apply(this,arguments);};
