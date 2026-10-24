// FOREST185_TERRAIN_BEGIN
const VERDANT185 = {
  ready:false, promise:null, error:null, stoneTexture:null, barkTexture:null,
  mossTexture:null, ruinTexture:null, backgroundTexture:null, textures:new Map(),
  assets:{stone:'__FOREST_STONE185__',moss:'__FOREST_MOSS185__',background:'__FOREST_CITY185__'}
};
function forestActive185(){return !!MAP.layout185&&MAP_ART184.isNew()&&VERDANT185.ready;}
function forestTexture185(image,name,size,background=false){
  const c=document.createElement('canvas');c.width=size;c.height=background?Math.round(size*image.height/image.width):size;
  c.getContext('2d').drawImage(image,0,0,c.width,c.height);
  const t=arenaTexture161(c);t.name='Forest185 / '+name;
  t.wrapS=t.wrapT=background?THREE.ClampToEdgeWrapping:THREE.MirroredRepeatWrapping;
  t.userData.artShared180=true;t.userData.heroShared179=true;
  VERDANT185.textures.set(name,t);return t;
}
function sanctuaryCourtyard185(size){
  const c=document.createElement('canvas');c.width=c.height=size;const x=c.getContext('2d'),k=size/1024;x.scale(k,k);
  x.fillStyle='#56636b';x.fillRect(0,0,1024,1024);
  const tones=['#a0a7aa','#969fa4','#a9adae','#9ba4a8','#a2aaad'];
  for(let row=0;row<8;row++)for(let col=-1;col<8;col++){
    const seed=((row+2)*7127+(col+3)*9137)>>>0,ox=col*128+(row%2)*64,oy=row*128;
    x.fillStyle=tones[seed%tones.length];x.fillRect(ox+1.2,oy+1.2,125.6,125.6);
    x.save();x.globalCompositeOperation='multiply';x.globalAlpha=.17;
    x.drawImage(SANCTUARY183.slab.image,((seed%3)*211)%600,((seed%4)*141)%600,320,320,ox+2,oy+2,124,124);x.restore();
    x.strokeStyle='#bac1c1';x.lineWidth=1.7;x.beginPath();x.moveTo(ox+3,oy+124);x.lineTo(ox+3,oy+3);x.lineTo(ox+124,oy+3);x.stroke();
    x.strokeStyle='#75838c';x.lineWidth=1.5;x.beginPath();x.moveTo(ox+124,oy+3);x.lineTo(ox+124,oy+124);x.lineTo(ox+3,oy+124);x.stroke();
    if(seed%7===0){x.strokeStyle='rgba(56,73,82,.25)';x.lineWidth=1.4;x.beginPath();x.moveTo(ox+24,oy+3);x.lineTo(ox+42,oy+24);x.lineTo(ox+36,oy+39);x.lineTo(ox+50,oy+57);x.stroke();}
    if(seed%5===0){x.fillStyle='rgba(76,94,65,.28)';x.fillRect(ox+2,oy+100,2,23);x.fillRect(ox+3,oy+123,29,2);}
  }
  return c;
}
const forestLoadBase185=loadMapArt15;
loadMapArt15=async function(){
  await forestLoadBase185.apply(this,arguments);
  if(!MAP.layout185||!MAP_ART184.isNew()||VERDANT185.ready)return;
  if(!VERDANT185.promise)VERDANT185.promise=(async()=>{
    const images=await Promise.all(Object.values(VERDANT185.assets).map(x=>loadImage(x)));
    const size=MOBILE_BOOT177?512:1024;
    VERDANT185.stoneTexture=forestTexture185(images[0],'cut blue-grey slate',size);
    VERDANT185.mossTexture=forestTexture185(images[1],'moss floor',size);
    VERDANT185.ruinTexture=forestTexture185(sanctuaryCourtyard185(size),'weathered sanctuary courtyard',size);
    VERDANT185.backgroundTexture=forestTexture185(images[2],'white city beyond the arena',MOBILE_BOOT177?1024:2048,true);
    VERDANT185.ready=true;
  })().catch(e=>{VERDANT185.error=String(e?.message||e);VERDANT185.promise=null;throw e;});
  await VERDANT185.promise;
};
const forestTileBase185=arenaTerrainTexture163;
arenaTerrainTexture163=function(i){
  if(forestActive185()){if(i===0)return VERDANT185.ruinTexture;if(i===1)return VERDANT185.stoneTexture;}
  return forestTileBase185.apply(this,arguments);
};
const FOREST_TURF_GLSL185=`
float arenaTurfZone179(vec2 p){return .5+.5*cos(p.x*.038+p.y*.019)*cos(p.y*.031-p.x*.015);}
vec3 arenaTurfTone179(vec3 turf,vec3 tint,float zone){
  float l=dot(turf,vec3(.2126,.7152,.0722));
  return mix(vec3(l),turf,.68)*vec3(.65,.70,.76)*tint*(.87+.06*zone);
}
vec3 arenaTurfColor179(sampler2D atlas,vec2 world,vec2 halfSize,vec3 tint){
  vec2 p=vec2(world.x,-world.y),phase=halfSize/31.0;
  vec2 a=p/32.0+phase;
  float zone=arenaTurfZone179(world);
  return arenaTurfTone179(texture2D(atlas,a).rgb,tint,zone);
}`;
function forestGround185(m){
  if(!m||m.userData.forestGround185)return;m.userData.forestGround185=true;
  const compile=m.onBeforeCompile,key=m.customProgramCacheKey();
  m.onBeforeCompile=function(s){
    compile.call(this,s);
    s.fragmentShader=s.fragmentShader.replaceAll(VERDANT_TURF_GLSL184,FOREST_TURF_GLSL185).replaceAll(ARENA_TURF_GLSL179,FOREST_TURF_GLSL185);
    for(const name of ['edgeGrass180','bankGrass179'])if(s.uniforms[name])s.uniforms[name].value=VERDANT185.ruinTexture;
  };
  m.customProgramCacheKey=()=>key+'/forest185-calm-moss-v1';m.needsUpdate=true;
}

// The authored highground atlas retains its original scale. Only its world
// origin moves with the rigidly translated bases; it is never stretched.
const forestPaintBase185=sanctuaryPaint183;
sanctuaryPaint183=function(map){
  if(!map.layout185)return forestPaintBase185.apply(this,arguments);
  const back=(p,team)=>({...p,x:p.x-map.layout185.baseTranslations[team].x,z:p.z-map.layout185.baseTranslations[team].z});
  const neutral={...map,
    surfaces28:map.surfaces28.filter(s=>s.kind==='base').map(s=>{const team=s.points.reduce((a,p)=>a+p.x+p.z,0)<0?'A':'E';return {...s,points:s.points.map(p=>back(p,team))};}),
    allyBase:back(map.allyBase,'A'),enemyBase:back(map.enemyBase,'E'),
    towersA:map.towersA.map(p=>back(p,'A')),towersE:map.towersE.map(p=>back(p,'E'))};
  return forestPaintBase185(neutral);
};
const forestMiniBase185=arenaFloorCanvas160;
arenaFloorCanvas160=function(map,size=1024){
  const c=forestMiniBase185.apply(this,arguments);if(!map.layout185||!SANCTUARY183.ready)return c;
  const ctx=c.getContext('2d'),k=size/(2*map.halfX),side=SANCTUARY183.atlasSide;
  ctx.save();ctx.translate(map.halfX*k,map.halfZ*k);ctx.scale(k,k);
  for(let team=0;team<2;team++){ctx.save();if(team)ctx.scale(-1,-1);
    const surfaces=map.surfaces28.filter(s=>s.kind==='base'&&s.points.reduce((n,p)=>n+p.x+p.z,0)*(team?-1:1)<0);
    ctx.beginPath();for(const s of surfaces)s.points.forEach((p,i)=>{const sign=team?-1:1;i?ctx.lineTo(p.x*sign,p.z*sign):ctx.moveTo(p.x*sign,p.z*sign);});ctx.closePath();ctx.clip();
    ctx.drawImage(SANCTUARY183.canvas,team*side,0,side,side,-151.2,-151.2,100,100);ctx.restore();
  }ctx.restore();return c;
};
const forestBuildBase185=buildArena160;
function sanctuaryBoardEdge185(root){
  const h=MAP.halfX,points=[[-h,-h],[h,-h],[h,h],[-h,h]],batch=arenaBatch161();
  for(let i=0;i<4;i++){
    const a=points[i],b=points[(i+1)%4];
    for(const [top,bottom,color]of [[.012,-.20,[.56,.63,.68]],[-.20,-.43,[.24,.31,.38]],[-.43,-2.2,[.36,.43,.51]],[-2.2,-2.42,[.19,.25,.32]]]){
      const A=[a[0],top,a[1]],B=[b[0],top,b[1]],C=[b[0],bottom,b[1]],D=[a[0],bottom,a[1]];
      batch.tri(A,B,C,color);batch.tri(A,C,D,color);
    }
  }
  const material=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.96,metalness:.05,side:THREE.DoubleSide});
  const mesh=batch.mesh(root,material,'Sanctuary185 / dressed platform fascia');mesh.userData.arkOwned=true;mesh.castShadow=false;mesh.receiveShadow=true;
}
buildArena160=function(){
  const result=forestBuildBase185.apply(this,arguments);if(!forestActive185())return result;
  const root=mapDecor.getObjectByName('卡西米尔竞技场 / stadium');if(!root)return result;
  root.traverse(o=>{if(!o.isMesh)return;for(const m of Array.isArray(o.material)?o.material:[o.material]){
    if(m?.map===VERDANT185.ruinTexture||/bank|shore/i.test(o.name)||o.name==='Arena / sparse turf and soil transition')forestGround185(m);
    if(o.name==='Arena / outer terrain'||m?.userData.artExterior180||o.userData.artExterior180)o.visible=false;
  }});
  const floor=root.getObjectByName('Arena / hand-painted ground');if(floor)floor.material.color.setRGB(.98,1,1);
  // This board spans a larger shadow domain than the original arena. A small
  // world-space depth offset prevents diagonal self-shadow stripes on slabs.
  sun.shadow.bias=-.00045;sun.shadow.normalBias=.10;sun.shadow.needsUpdate=true;renderer.shadowMap.needsUpdate=true;
  scene.background=VERDANT185.backgroundTexture;
  sanctuaryBoardEdge185(root);
  root.userData.terrain185={mapId:MAP.id,half:MAP.halfX,style:'weathered sanctuary ruins',background:'white-city',textureCount:VERDANT185.textures.size,terrainWidth:MAP.halfX*2,oldMapSeparate:true};
  if(root.userData.forest185)Object.assign(root.userData.forest185,root.userData.terrain185);
  buildArena160.mini=null;if(typeof TACTICAL163!=='undefined')TACTICAL163.base=null;
  return result;
};
Object.assign(buildArena160,forestBuildBase185);
// FOREST185_TERRAIN_END
