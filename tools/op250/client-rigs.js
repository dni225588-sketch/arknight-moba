(function installRigs250(){
  const loading=new Map(),data=OP250_ART;
  Object.assign(MODELS,data.models);
  function calibrate(key,m) {
    if(m.op250)return m;
    const r=data.rigs[key], ref=MODEL_HEIGHT153.chen, scale=ref.height*ref.scale/r.height;
    if(!m.data.findAnimation(r.animation))throw Error('干员动作缺失 '+key+' '+r.animation);
    MODEL_HEIGHT153[key]=m.height153={height:r.height,scale,bottom:r.bottom,centerX:r.centerX,expansion1517:true,op250:true};
    Object.assign(m,{scale,bottom:r.bottom,centerX:r.centerX,op250:true});
    delete m.scaleCorrection149;
    return m;
  }
  async function prepare(key) {
    if(models[key])return calibrate(key,models[key]);
    if(!loading.has(key))loading.set(key,loadModel(MODELS[key]).then(m=>models[key]=calibrate(key,m)).finally(()=>loading.delete(key)));
    return loading.get(key);
  }
  const legacy=mobileLegacyHero177;
  mobileLegacyHero177=async function(key) {
    if(!OP250_SPEC[key])return legacy.apply(this,arguments);
    const h=HEROES[key];
    await Promise.all([prepare(h.battleModel),prepare(h.walkModel)]);
  };
})();
