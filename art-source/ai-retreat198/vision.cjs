'use strict';
// Remove the retired player-controlled whole-battlefield camera entry points.
// Team vision, fog, minimap controls, death spectator camera and opt-in author
// inspection hooks are deliberately untouched.
const assert=require('node:assert/strict'),vm=require('node:vm');
const BEGIN='/* PLAYER_OVERVIEW_REMOVAL198_BEGIN */',END='/* PLAYER_OVERVIEW_REMOVAL198_END */';
const edits=[
 ['mapView:"KeyV",','/* VIEW198_DEFAULT_KEY_REMOVED */'],
 ['{k:"mapView",n:"全图视角"},','/* VIEW198_KEY_SETTING_REMOVED */'],
 ['if(e.code===actionKey21("mapView")){mapView=!mapView;if(mapView){follow=false;camZoom=Math.min(camZoom,.56)}else{follow=true;camZoom=2.2}resize()}','/* VIEW198_KEY_HANDLER_REMOVED */'],
 ['<button data-tool="map">全图<kbd>V</kbd></button>','<!-- VIEW198_PC_MENU_REMOVED -->'],
 ['map:"战场全图",','/* VIEW198_PC_LABEL_REMOVED */'],
 ['b.innerHTML=label+(tool==="map"?"<kbd>V</kbd>":"");','b.innerHTML=label;/* VIEW198_PC_SHORTCUT_REMOVED */'],
 ['else if(k==="map"){mapView=!mapView;follow=!mapView;camZoom=mapView?.45:2.2;resize()}','else if(k==="map"){return;/* VIEW198_PC_ACTION_REMOVED */}'],
 [",['Camera','视角',()=>{mapView=!mapView;follow=!mapView;camZoom=mapView?.45:2.2;resize()}]",'/* VIEW198_MOBILE_MENU_REMOVED */'],
 ["mini.setAttribute('aria-label','切换全图视角');mini.onclick=()=>document.getElementById('mobileCamera149o').click();","mini.setAttribute('aria-label','小地图');mini.onclick=()=>{};/* VIEW198_MINIMAP_OVERVIEW_REMOVED */"],
 ['uctx.fillText("按 T 重置 · 按 V 切换全图视角",cssW/2,cssH*.56);','uctx.fillText("按 T 重置",cssW/2,cssH*.56);/* VIEW198_END_HINT_REMOVED */'],
 ["uctx.fillText('共享视野 / V',l.x+5,l.y+11);","uctx.fillText('共享视野',l.x+5,l.y+11);/* VIEW198_MINIMAP_HINT_REMOVED */"]
];
const stamp='\n'+BEGIN+'\n// V and terminal/mobile whole-map camera removed; legitimate team vision and camera controls retained.\n'+END+'\n';
function replaceOne(source,from,to){const at=source.indexOf(from);assert(at>=0&&source.indexOf(from,at+from.length)<0,'Expected exactly one overview anchor: '+from.slice(0,100));return source.slice(0,at)+to+source.slice(at+from.length);}
function stripRuntime(source){
 if(!source.includes(BEGIN)){assert(!source.includes('VIEW198_'),'Partial overview patch');return source;}
 assert.equal(source.split(BEGIN).length,2);assert.equal(source.split(END).length,2);source=replaceOne(source,stamp,'');
 for(const [before,after]of [...edits].reverse())source=replaceOne(source,after,before);
 assert(!source.includes('VIEW198_'));return source;
}
function patchRuntime(source){
 if(source.includes(BEGIN)){const plain=stripRuntime(source);assert.equal(patchRuntime(plain),source,'Inconsistent overview removal');return source;}
 assert(!source.includes(END)&&!source.includes('VIEW198_'),'Partial overview patch');
 const original=source;for(const [before,after]of edits)source=replaceOne(source,before,after);source+=stamp;
 new vm.Script(source,{filename:'player-overview-removal198.js'});assert.equal(stripRuntime(source),original);return source;
}
module.exports={BEGIN,END,edits,patchRuntime,stripRuntime};
