'use strict';
// OP250-09. Keep Theresis' pose and authored atlas layers; own only visibility,
// camera-relative heading and the high-contrast cut, path and contact accents.
const fs=require('node:fs'),path=require('node:path');
function patch(rt){
 function edit(needle,replacement){
  if(rt.split(needle).length!==2)throw Error('Theresis client anchor: '+needle);
  rt=rt.replace(needle,()=>replacement);
 }
 const start='const THERESIS_VISUAL=(()=>{';
 const pos=rt.indexOf(start),stop=rt.indexOf('registerTheresisUi();',pos);
 if(pos<0||stop<pos)throw Error('Theresis runtime unavailable');
 let source=rt;rt=source.slice(pos,stop);
 edit('function paintPose(sk){',fs.readFileSync(path.join(__dirname,'ther-visual.js'),'utf8')+'\n function paintPose(sk){');
 edit('if(!u)return;const color=isShade(u)?THERESIS_CLIENT_ASSETS.shade.material.color:[1,1,1,1];sk.color.set(...color);',
      'if(!u)return;u=unit(u.id);if(!u||!u.alive)return false;blade250.pose(sk,u);');
 edit('paintPose(sk);if(sk.data===','if(paintPose(sk)===false)return;if(sk.data===');
 edit("'q-ground',{at:e.time+.3/3.233333*.45","'q-ground',{upright:true,dir:e.theresisAim250||u.theresisAim250||{x:0,z:u.face||1},at:e.time+.3/3.233333*.45");
 edit('function clear(release=true){S.generation++;','function clear(release=true){blade250.reset();S.generation++;');
 edit('sign=(u.face||1),dx=(bone.worldX-model.centerX)','sign=blade250.side(u,u.face||1),dx=(bone.worldX-model.centerX)');
 edit('return(b?.getWorldRotationX?.()||0)*Math.PI/180;','const r=(b?.getWorldRotationX?.()||0)*Math.PI/180;return blade250.side(unit(e.from),1)<0?Math.PI-r:r;');
 edit('const placeholder={id,key,meshes:[],options};','const placeholder={id,key,meshes:[],options,owner250:blade250.source};');
 edit('S.units=new Map(snap.units.map(u=>[u.id,u]));ensureSpecialViews(snap);','S.units=new Map(snap.units.map(u=>[u.id,u]));blade250.sync();ensureSpecialViews(snap);');
 edit('S.lastEvent=Math.max(S.lastEvent,e.id);onEvent(e);','S.lastEvent=Math.max(S.lastEvent,e.id);if(!blade250.event(e))continue;try{onEvent(e);}finally{blade250.source=null;}');
 edit("if(v.theresisCloneVisual&&(unit(id)?.alive===false||","if(v.theresisCloneVisual&&unit(id)&&(unit(id)?.alive===false||");
 rt=source.slice(0,pos)+rt+source.slice(stop);
 edit('window.__DUKE234_VISUAL?.paint();','window.__DUKE234_VISUAL?.paint();window.__THERESIS250?.paint();');
 return rt;
}
module.exports={patch};
