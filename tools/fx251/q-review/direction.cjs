'use strict';
// FX251-10. The wave travels along the exact launch vector. Rotate the flying
// crescent about its blade, not the bottom-left corner of its painted trail.
// Cast/sword, release, ground, impact and directional shade atlases keep their
// own origins. Project onto the camera, including the foreshortened Z axis.
const assert=require('node:assert/strict');
function bladeOrientation251(mat,e,d,w,h,scale){
 const dir=e.options.dir;
 const facing=qWaveDirection191(dir);
 const angle=rotation(dir)-(facing<0?Math.PI:0);
 const cos=Math.cos(angle),sin=Math.sin(angle),pitch=Math.abs(sin);
 // Atlas pixels at 384x240. Centre the arc around its cut; reduce the long
 // upright tail in overhead views and keep a fixed elevation after rotation.
 const width=w*scale*(1-.29*pitch),height=h*scale*(1-.32*pitch);
 const anchorX=.5+(.92-d.center[0])/w,anchorY=.5+(.67-d.center[1])/h;
 const lift=.67*scale*(1-.36*pitch);
 mat.uniforms.uFlipX.value=facing;
 mat.uniforms.uRotation.value=angle;
 mat.uniforms.uSize.value.set(width,height);
 mat.uniforms.uPivot.value.set(anchorX-facing*sin*lift/width,anchorY-cos*lift/height);
}
function patch(raw){
 const heading='function qWaveDirection191(dir){';
 const prev=raw.indexOf('// Keep the native upright crescent facing the camera.');
 const stop=raw.indexOf(heading,prev);
 assert(prev>0&&stop>prev&&stop-prev<480);
 const next=raw.slice(0,prev)+bladeOrientation251.toString()+'\n '+raw.slice(stop);
 const anchor='mat.uniforms.uRotation.value=e.options.upright?0:e.options.angle?.()??rotation(e.options.dir);';
 assert.equal(next.split(anchor).length,2);
 return next.replace(anchor,()=>anchor+"if(e.key==='q-wave'&&e.options.dir)bladeOrientation251(mat,e,d,w,h,scale);");
}
module.exports={patch};
