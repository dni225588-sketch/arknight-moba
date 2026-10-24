'use strict';
// Pure, bounded client-only transform. Root applies after combining pose fixes.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const START='/* THERESIS_Q191_BEGIN */',END='/* THERESIS_Q191_END */';
function once(s,a,b){const i=s.indexOf(a);if(i<0||s.indexOf(a,i+1)>=0)throw Error('Q191 missing/duplicate anchor: '+a.slice(0,85));return s.slice(0,i)+b+s.slice(i+a.length);}
function between(s,a,b,replacement){const i=s.indexOf(a),j=s.indexOf(b,i);if(i<0||j<0||s.indexOf(a,i+1)>=0)throw Error('Q191 bounded section missing: '+a);return s.slice(0,i)+replacement+s.slice(j);}
const helpers=String.raw`/* THERESIS_Q191_BEGIN */
 // Keep the native upright crescent facing the camera. Rolling the full sprite
 // through the screen-space travel angle makes a vertical slash lie on its side;
 // a dir×up world plane additionally collapses when moving toward the camera.
 // Mirror the authored +X crescent instead; its root still follows server motion.
 function qWaveDirection191(dir){const m=typeof camera!=="undefined"?camera.matrixWorldInverse?.elements:null;if(m)return dir.x*m[0]+dir.z*m[8]<-.001?-1:1;const a=worldToScreen(dir.x,0,dir.z),b=worldToScreen(0,0,0);return a.x-b.x<-.001?-1:1;}
 function qScale191(){return Math.min(3.2,Math.max(1.8,(models.theresis?.theresisCalibration?.worldHeight||8.8749)*.28));}
 function qFrame191(d,v,phase,loop){const f=Math.max(0,phase*d.fps),current=loop?Math.floor(f)%d.frameCount:Math.min(d.frameCount-1,Math.floor(f)),next=loop?(current+1)%d.frameCount:Math.min(d.frameCount-1,current+1);const rect=n=>{const px=(n%v.columns)*v.tileWidth+v.padding,py=Math.floor(n/v.columns)*v.tileHeight+v.padding;return[px/v.atlasWidth,1-(py+v.height)/v.atlasHeight,v.width/v.atlasWidth,v.height/v.atlasHeight];};return{current,next,mix:d.interpolate?f-Math.floor(f):0,rect:rect(current),nextRect:rect(next)};}
 function endQ191(id,time){const e=S.effects.get(id);if(!e)return;e.options.fadeAt=time;e.options.fadeDuration=.09;e.options.life=Math.min(e.options.life??2,Math.max(0,time-(e.options.at??time))+.09);}
 function qDiagnostics191(){return[...S.effects.values()].filter(e=>e.key.startsWith('q-')).map(e=>({id:e.id,key:e.key,age:Math.max(0,now()-(e.options.at??now())),life:e.options.life,meshes:e.meshes.length,position:e.meshes[0]?{x:e.meshes[0].position.x,y:e.meshes[0].position.y,z:e.meshes[0].position.z}:null,scale:e.options.nativeScale??nativeScale()*(e.options.scale||1),upright:!!e.options.upright,frame:e.cache?qFrame191(e.cache.data,e.cache.variant,Math.max(0,now()-(e.options.at??now()))*(e.options.speed||1),!!e.options.loop):null}));}
/* THERESIS_Q191_END */
`;
const vertex="uniform vec2 uSize;uniform vec2 uPivot;uniform float uRotation;uniform float uFlipX;uniform vec4 uRect;uniform vec4 uNextRect;varying vec2 vUv;varying vec2 vNextUv;void main(){vUv=uRect.xy+uv*uRect.zw;vNextUv=uNextRect.xy+uv*uNextRect.zw;vec2 p=(uv-uPivot)*uSize;p.x*=uFlipX;float c=cos(uRotation),s=sin(uRotation);p=mat2(c,s,-s,c)*p;vec4 mv=modelViewMatrix*vec4(0.,0.,0.,1.);mv.xy+=p;gl_Position=projectionMatrix*mv;}";
// Interpolate premultiplied samples, then return straight alpha for the original
// NormalBlending path. Empty neighboring pixels cannot produce a black fringe.
const fragment="precision mediump float;uniform sampler2D uTex;uniform float uOpacity;uniform float uFrameMix;varying vec2 vUv;varying vec2 vNextUv;void main(){vec4 a=texture2D(uTex,vUv);if(uFrameMix<.00001){gl_FragColor=vec4(a.rgb,a.a*uOpacity);return;}vec4 b=texture2D(uTex,vNextUv);vec4 c=mix(vec4(a.rgb*a.a,a.a),vec4(b.rgb*b.a,b.a),uFrameMix);gl_FragColor=vec4(c.a>.00001?c.rgb/c.a:vec3(0.),c.a*uOpacity);}";
const addFx=String.raw` function addFx(id,key,options={}){
  if(S.effects.has(id))return;const generation=S.generation;
  const placeholder={id,key,meshes:[],options};S.effects.set(id,placeholder);
  loadFx(key).then(c=>{if(!c||generation!==S.generation||S.effects.get(id)!==placeholder)return;if(now()-(options.at??now())>(options.life??2)&&!options.loop){S.effects.delete(id);return;}
   placeholder.cache=c;placeholder.meshes=[c.alphaMaterial,c.additiveMaterial].map((mat,index)=>{const mesh=new THREE.Mesh(geometry,mat);mesh.frustumCulled=false;mesh.renderOrder=220+index;mesh.onBeforeRender=()=>{const e=placeholder,d=c.data,v=c.variant,age=Math.max(0,now()-(e.options.at??now())),phase=age*(e.options.speed||1),sample=Math.max(0,phase*d.fps),frame=e.options.loop?Math.floor(sample)%d.frameCount:Math.min(d.frameCount-1,Math.floor(sample)),next=e.options.loop?(frame+1)%d.frameCount:Math.min(d.frameCount-1,frame+1),px=(frame%v.columns)*v.tileWidth+v.padding,py=Math.floor(frame/v.columns)*v.tileHeight+v.padding,nx=(next%v.columns)*v.tileWidth+v.padding,ny=Math.floor(next/v.columns)*v.tileHeight+v.padding;
    mat.uniforms.uRect.value.set(px/v.atlasWidth,1-(py+v.height)/v.atlasHeight,v.width/v.atlasWidth,v.height/v.atlasHeight);mat.uniforms.uNextRect.value.set(nx/v.atlasWidth,1-(ny+v.height)/v.atlasHeight,v.width/v.atlasWidth,v.height/v.atlasHeight);mat.uniforms.uFrameMix.value=d.interpolate?sample-Math.floor(sample):0;const h=d.orthoSize*2,w=h*d.width/d.height,scale=e.options.nativeScale??nativeScale()*(e.options.scale||1);mat.uniforms.uSize.value.set(w*scale,h*scale);mat.uniforms.uPivot.value.set(.5-d.center[0]/w,.5-d.center[1]/h);mat.uniforms.uFlipX.value=e.options.upright?qWaveDirection191(e.options.dir):1;mat.uniforms.uRotation.value=e.options.upright?0:e.options.angle?.()??rotation(e.options.dir);let opacity=e.options.opacity??1;if(Number.isFinite(e.options.fadeAt))opacity*=Math.max(0,1-(now()-e.options.fadeAt)/(e.options.fadeDuration||.09));mat.uniforms.uOpacity.value=now()<(e.options.at??-Infinity)?0:opacity;mat.uniformsNeedUpdate=true;};scene.add(mesh);return mesh;});
  });
 }
`;
function transformVisuals(source){
 if(source.includes(START)){
  if(source.indexOf(START)!==source.lastIndexOf(START)||!source.includes(END))throw Error('Incomplete/duplicate Q191 block');
  const normalized=source.replace(/\r\n/g,'\n');
  for(const[name,text]of [['helpers',helpers.trim()],['addFx',addFx.trim()],['vertex','const vertex='+JSON.stringify(vertex)+';'],['fragment','const fragment='+JSON.stringify(fragment)+';']])if(!normalized.includes(text.replace(/\r\n/g,'\n')))throw Error('Q191 '+name+' differs from current authored implementation; refusing stale marker');
  if(!source.includes('qVisual191:qDiagnostics191()')||!source.includes("else if(e.phase==='end')endQ191(id,e.time);"))throw Error('Q191 event/diagnostic adapter incomplete');
  return source;
 }
 let out=source.replace(/const vertex='[^']*';/,"const vertex="+JSON.stringify(vertex)+';').replace(/const fragment='[^']*';/,"const fragment="+JSON.stringify(fragment)+';');
 if(out===source)throw Error('Q191 shader anchors absent');
 out=once(out,'uRotation:{value:0},uRect:', 'uRotation:{value:0},uFlipX:{value:1},uNextRect:{value:new THREE.Vector4(0,0,1,1)},uFrameMix:{value:0},uRect:');
 out=between(out,' function addFx(id,key,options={}){',' function attackPoseTime(',helpers+addFx);
 // Only the body-Q event block is replaced; original shade/E paths remain intact.
 out=between(out,"  if(e.type==='theresisQ'){","  if(e.type==='theresisE'){",String.raw`  if(e.type==='theresisQ'){
   const id='q:'+e.from+':'+e.castId;if(e.phase==='cast'){S.casts.set(e.from,{...e,startedAt:e.time});for(const key of ['q-wave','q-release','q-hit'])loadFx(key);addFx('cast:'+id,'q-cast',{at:e.time,life:.45,anchor:()=>swordAnchor(e.from),angle:()=>{const p=rawPose(unit(e.from)),b=p?.sk.findBone('F_Sword');return(b?.getWorldRotationX?.()||0)*Math.PI/180;},opacity:1});const p=point(e.fromPoint)||position(u);if(p){const a={x:p.x,y:0,z:p.z};addFx('ground:'+id,'q-ground',{at:e.time+.3/3.233333*.45,life:.55,anchor:()=>a,nativeScale:qScale191(),opacity:.85});}}
   else if(e.phase==='launch'){const a=point(e.fromPoint)||position(u),b=point(e.toPoint)||point(e.point);if(!a||!b)return;const dx=b.x-a.x,dz=b.z-a.z,len=Math.hypot(dx,dz)||1,dir={x:dx/len,z:dz/len},speed=e.speed||36,distance=Math.min(e.range||18,len);endQ191('cast:'+id,e.time);addFx('release:'+id,'q-release',{at:e.time+.0023,life:.35,dir,upright:true,nativeScale:qScale191(),opacity:1,anchor:()=>({x:a.x,y:1.35,z:a.z})});addFx(id,'q-wave',{at:e.time,life:distance/speed+.09,dir,upright:true,nativeScale:qScale191(),opacity:1,anchor:()=>{const d=Math.min(distance,Math.max(0,now()-e.time)*speed);return{x:a.x+dir.x*d,y:1.35,z:a.z+dir.z*d};}});}
   else if(e.phase==='hit'){const p=point(e)||(position(unit(e.to)))||point(e.point);if(p)addFx('qhit:'+e.id,'q-hit',{at:e.time,life:.65,anchor:()=>({...p,y:2.2}),nativeScale:qScale191()*.8});}
   else if(e.phase==='end')endQ191(id,e.time);
  }
`);
 out=once(out,'effects:S.effects.size,effectMeshes:','qVisual191:qDiagnostics191(),effects:S.effects.size,effectMeshes:');
 // Warm precisely the local body's Q assets while its selected model is loaded.
 // Switching away uses the existing generation-bound cache disposal.
 out=once(out,'return{clear,loadFx,debug:',"return{clear,loadFx,debug:");
 return out;
}
function installMetadata(source){
 const prefix='const THERESIS_CLIENT_ASSETS=',a=source.indexOf(prefix),b=source.indexOf(';\nHEROES.theresis=',a);if(a<0||b<0)throw Error('Theresis asset registration missing');
 const assets=JSON.parse(source.slice(a+prefix.length,b)),q=JSON.parse(fs.readFileSync(path.join(__dirname,'q-wave.json'),'utf8'));
 delete q.provenance;for(const v of Object.values(q.variants)){v.alpha=v.alpha.url;v.additive=v.additive.url;}
 assets.fx['q-wave']=q;return source.slice(0,a+prefix.length)+JSON.stringify(assets)+source.slice(b);
}
function buildRuntime(source){const start='/* THERESIS_VISUALS_20261023_BEGIN */',end='/* THERESIS_VISUALS_20261023_END */',a=source.indexOf(start),b=source.indexOf(end,a);if(a<0||b<0)throw Error('Theresis visual block missing');let out=source.slice(0,a)+transformVisuals(source.slice(a,b))+source.slice(b);out=installMetadata(out);new vm.Script(out,{filename:'theresis-q191-candidate.js'});return out;}
function assets(){
 const q=JSON.parse(fs.readFileSync(path.join(__dirname,'q-wave.json'),'utf8'));
 return Object.values(q.variants).flatMap(v=>[v.alpha,v.additive]).map(a=>{
  // source is relative to this authored module, so checkout and dist work alike.
  // The original workstation path remains in originalSource for provenance.
  if(path.isAbsolute(a.source)||path.win32.isAbsolute(a.source))throw Error('Q191 atlas source must be relative: '+a.file);
  const source=path.resolve(__dirname,a.source),relative=path.relative(__dirname,source);
  if(relative==='..'||relative.startsWith('..'+path.sep)||path.isAbsolute(relative))throw Error('Q191 atlas source escapes authored directory: '+a.file);
  return{...a,source};
 });
}
module.exports={buildRuntime,transformVisuals,installMetadata,assets,qFrameSource:helpers,START,END};
