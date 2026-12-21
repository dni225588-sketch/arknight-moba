// An opt-in art profile for the existing sanctuary map.
function lateranoActive216(){return MAP_ART184.active==='laterano216'}
function lateranoScene216(root){
  if(root.userData.laterano216)return root.userData.laterano216;
  const turf=root.getObjectByName('Arena / sparse turf and soil transition');
  if(turf)turf.visible=false;
  const skyline=lateranoSkyline216(root);
  const gardens=lateranoGardens216(root),sanctum=lateranoSanctum216(root);
  const pits=lateranoPits216(root,gardens.objectives);
  const sky=cloudSea216(root),shrines=shrines216(root),highland=highland216(root);
  gardenReeds216(root);
  const thresholds=CITY_SURFACES187.crownThresholds216;
  const info={style:'拉特兰 · 圣城之巅',skyline,gardens,sanctum,pits,highland,thresholds,shrines,layoutChanged:false};
  root.userData.laterano216={...info,sky};
  window.__LATERANO216={...info,active:true,profile:MAP_ART184.active,map:MAP.id,city:!!root.userData.city187,sky:sky.materials};
  return root.userData.laterano216;
}
