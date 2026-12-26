// Isolated art profile. All battle state, spawns, brush rendering and collision are inherited.
function sanguineActive231(){
  return MAP.id==='prts-duel149h' && !!MAP.duel149h && window.MAP_ART184?.active==='sanguine231';
}
function sanguineCard231(m){
  if(m.id!=='prts-duel149h'||!m.duel149h)return false;
  if(MAP.id===m.id && window.MAP_ART184)return sanguineActive231();
  try{
    const q=new URLSearchParams(location.search);
    const a=[q.get('mapArt184')||q.get('mapArt'),localStorage.getItem('ark-duel-art220')].find(k=>['sanguine231','laterano216','legacy183'].includes(k));
    return !a||a==='sanguine231';
  }catch(_){return true}
}
function sanguineMini231(m){
  return duelMini220(m).replace('#324f57','#251822').replace('#98b7ae','#523444').replace('#f1e0bb','#bba394').replace('#31757b','#a31c31').replace('#ffdf96','#ecc281');
}
function buildSanguine231(){
  SOLIDS.length=0;SOLIDS.push(...MAP.solids23);solidGrid=null;CAMP_SITES.length=0;
  const root=new THREE.Group();
  root.rotation.y=-Math.PI/4;root.name='血魔王庭 / 猩红长廊';
  root.userData.arkOwned=true;mapDecor.add(root);
  const floor=paving231(root),court=court231(root),reliquaries=reliquaries231(root);
  if(typeof buildReed147==='function')buildReed147();else buildBrush9();
  solidRebuild();
  ARENA_DETAIL_STATS={style:'prts-duel149h',lanes:1,towers:2,camps:0,objectives:0,solids:SOLIDS.length,walls:MAP.walls23.length,grass:MAP.brushes.length,instancedParts:0};
  let triangles=0,batches=0;
  root.traverse(o=>{if(o.isMesh){batches++;triangles+=(o.geometry.index||o.geometry.attributes.position).count/3}});
  window.__DUEL231=root.userData.duel231={style:'血魔大君 · 猩红长廊',art:window.mapArt184(),map:MAP.id,
    layoutChanged:false,floor,court,reliquaries,triangles,batches,gameplay:{...ARENA_DETAIL_STATS},
    towers:[...MAP.towersA,...MAP.towersE].map(duelPoint220),brushes:MAP.brushes.map(duelPoint220),
    bases:[MAP.allyBase,MAP.enemyBase].map(duelPoint220)};
}
