// The local +X axis is the only lane. Both rendering and survey markers use
// the game's actual world-space points. All collision stays with Match.
function duelPoint220(p){return [(p.x+p.z)*Math.SQRT1_2,(p.z-p.x)*Math.SQRT1_2]}
function duelActive220(){
  return MAP.id==='prts-duel149h' && !!MAP.duel149h && window.MAP_ART184?.active==='laterano216';
}
function duelCard220(m){
  if(m.id!=='prts-duel149h'||!m.duel149h)return false;
  if(MAP.id===m.id && window.MAP_ART184)return duelActive220();
  try{return (new URLSearchParams(location.search).get('mapArt184')||localStorage.getItem('ark-duel-art220'))!=='legacy183'}catch(_){return true}
}
function duelTitle220(m){return duelCard220(m)?'天律长廊 · 1V1':m.name}
function duelMini220(m){
  const dot=(p,r,f)=>'<circle cx="'+(50+duelPoint220(p)[0]*.414)+'" cy="50" r="'+r+'" fill="'+f+'" stroke="#ffedc3" stroke-width=".7"/>';
  return '<svg viewBox="0 0 100 100" aria-hidden="true"><rect x="4" y="4" width="92" height="92" fill="#324f57"/><g transform="rotate(-45 50 50)">'+
  '<path fill="#98b7ae" stroke="#edd49e" d="M-1 38H101V62H-1Z"/><path stroke="#f1e0bb" stroke-width="8" d="M-1 50H101"/><circle cx="50" cy="50" r="5" fill="#31757b" stroke="#ffdf96"/><path fill="#ffe3ac" d="M50 45l1 4 4 1-4 1-1 4-1-4-4-1 4-1Z"/>'+
  m.brushes.map(p=>'<ellipse cx="50" cy="'+(50+.414*duelPoint220(p)[1])+'" rx="3.55" ry="1.8" fill="#386146"/>').join('')+
  dot(m.allyBase,4,'#23848c')+dot(m.enemyBase,4,'#c45a41')+dot(m.towersA[0],2.6,'#18707e')+dot(m.towersE[0],2.6,'#a63e2b')+'</g></svg>';
}
function buildDuel220(){
  SOLIDS.length=0;SOLIDS.push(...MAP.solids23);solidGrid=null;CAMP_SITES.length=0;
  const root=new THREE.Group();
  root.rotation.y=-Math.PI/4;root.name='拉特兰 / 天律长廊';
  root.userData.arkOwned=true;mapDecor.add(root);
  const floor=duelPaving220(root);
  const gardens=duelGardens220(root);
  const city=duelSkycity220(root),chapels=duelChapels220(root);
  const sky=cloudSea216(root);
  if(typeof buildReed147==='function')buildReed147();else buildBrush9();
  solidRebuild();
  ARENA_DETAIL_STATS={style:'prts-duel149h',lanes:1,towers:2,camps:0,objectives:0,solids:SOLIDS.length,walls:MAP.walls23.length,grass:MAP.brushes.length,instancedParts:0};
  let triangles=0,batches=0;
  root.traverse(o=>{if(o.isMesh){batches++;triangles+=(o.geometry.index||o.geometry.attributes.position).count/3}});
  window.__DUEL220=root.userData.duel220={style:'拉特兰 · 天律长廊',art:window.mapArt184(),map:MAP.id,
    layoutChanged:false,floor,gardens,city,chapels,sky:sky.materials,triangles,batches,
    gameplay:{...ARENA_DETAIL_STATS},towers:[...MAP.towersA,...MAP.towersE].map(duelPoint220),
    brushes:MAP.brushes.map(duelPoint220),bases:[MAP.allyBase,MAP.enemyBase].map(duelPoint220)};
}
