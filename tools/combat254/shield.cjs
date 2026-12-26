'use strict';
const assert=require('node:assert/strict');
// Only the native shield's alpha pass needs a dark edge on bright terrain.
// Stay inside the 2px gutter of each frame of the 40-frame atlas.
const shield=`
precision highp float;
uniform sampler2D uTex;
uniform float uOpacity;
varying vec2 vUv;
void main(){
 vec2 dx=vec2(XSTEP,0.),dy=vec2(0.,YSTEP);
 vec4 s=texture2D(uTex,vUv);
 float neighbor=max(max(texture2D(uTex,vUv-dx).a,texture2D(uTex,vUv+dx).a),
                    max(texture2D(uTex,vUv-dy).a,texture2D(uTex,vUv+dy).a));
 float edge=clamp((neighbor-s.a)*3.4,0.,.88);
 float body=1.-pow(1.-s.a,2.85);
 float a=body+edge*(1.-body);
 vec3 ink=vec3(.27,.01,.055);
 vec3 tint=mix(s.rgb,vec3(.72,.045,.125),.42*(1.-s.a));
 gl_FragColor=vec4(mix(ink,tint,body/max(a,.0001)),a*uOpacity);
}`;
function client(s){
 function one(a,b){
  assert.equal(s.split(a).length,2,a);s=s.replace(a,()=>b);
 }
 one('vertexShader:vertex,fragmentShader:!crisp?fragment:',
     'vertexShader:vertex,fragmentShader:key==="e-shield"?(additive?fragment:'+JSON.stringify(shield)+'.replace("XSTEP",(1.36/texture.image.width).toFixed(10)).replace("YSTEP",(1.36/texture.image.height).toFixed(10))):!crisp?fragment:');
 one("addFx(id,'e-shield',{at:shield.until-8,loop:true,life:8,anchor:()=>{const p=position(unit(u.id));return p?{x:p.x,y:0,z:p.z}:null;}});",
     "addFx(id,'e-shield',{at:shield.until-8,loop:true,life:8,scale:.8,anchor:()=>{const p=position(unit(u.id));return p?{x:p.x,y:.2*nativeScale(),z:p.z}:null;}});");
 return s;
}
module.exports={client};
