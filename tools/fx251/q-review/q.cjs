'use strict';
// FX251-08. Work on the live atlas only. Reuse every source frame, its anchor,
// facing and the existing visibility/lifetime guards. Never alter either core.
const assert=require('node:assert/strict');
const shader=[
 'precision highp float;',
 'uniform sampler2D uTex; uniform float uOpacity; uniform float uFrameMix;',
 'varying vec2 vUv; varying vec2 vNextUv;',
 'vec4 sampleEdge(vec2 uv){',
 '  vec4 s=texture2D(uTex,uv);',
 '  vec2 offset=vec2(Q_STEP,0.);',
 '  vec4 l=texture2D(uTex,uv-offset), r=texture2D(uTex,uv+offset);',
 '  float border=max(l.a,r.a);',
 '  float diff=max(0.,s.a-min(l.a,r.a));',
 '  float edge=smoothstep(.04,.30,diff);',
 '  float alpha=smoothstep(.04,.82,s.a);',
 '  alpha=mix(s.a,alpha,.63);',
 '  vec3 col=clamp((s.rgb-.42)*1.16+.42,0.,1.);',
 '  float light=smoothstep(.38,.86,s.r+.16*s.b);',
 '  col=mix(col,vec3(1.,.953,.813),light*edge*.84);',
 '  float narrow=max(0.,border-s.a)*.98;',
 '  float rim=narrow*(1.-alpha);',
 '  return vec4(col*alpha+vec3(.176,.014,.066)*rim,alpha+rim);',
 '}',
 'void main(){',
 '  float t=smoothstep(.0,1.,uFrameMix);',
 '  vec4 p=sampleEdge(vUv);',
 '  if(t>.0001)p=mix(p,sampleEdge(vNextUv),t);',
 '  gl_FragColor=vec4(p.rgb/max(.0001,p.a),p.a*uOpacity);',
 '}'
].join('\n');
const visual=String.raw`
     const r=s*row.range,w=size*(row.halfWidth||1.6);
     const g=c.createLinearGradient(0,0,r,0);
     g.addColorStop(0,ink+'00');g.addColorStop(.24,ink+'74');g.addColorStop(.84,edge+'50');g.addColorStop(1,edge+'08');
     c.beginPath();c.rect(s,-w,r-s,2*w);fill(g,.85);
     for(const sign of [-1,1]){
      const y=sign*w;line(s*1.35,y,r,y);stroke(ink,.24*size,.84);stroke(edge,.105*size);
      const p=s*1.35+(r-s*1.35)*Math.min(1,t*1.32);
      line(Math.max(s*1.35,p-s*4.5),y,p,y);stroke(core,.1*size,.93);
      line(r,y,r-s*.92,y*.52);stroke(ink,size*.3);stroke(core,size*.115);
     }
    }else if(wave){
     // Keep the upright atlas as the only main blade. The low ground trail
     // traces the width of the hit path, without a second white projectile.
     const r=Math.min(6.8,travel)*s,b=size*(row.halfWidth||1.6);
     if(r>.1){
      const g=c.createLinearGradient(-r,0,0,0);
      g.addColorStop(0,ink+'00');g.addColorStop(.68,ink+'96');g.addColorStop(1,edge+'67');
      for(const sign of [-1,1]){
       c.beginPath();c.moveTo(-r,sign*b*.85);c.quadraticCurveTo(-.24*r,sign*b*.88,0,sign*b*.3);
       c.lineTo(-r*.2,sign*b*.8);c.closePath();fill(g);
       line(-r*.81,b*sign*.91,0,b*sign*.73);stroke(ink,.14*size,.78);
       line(-r*.65,b*sign*.87,0,b*sign*.73);stroke(edge,.088*size,.96);
       line(-r*.31,b*sign*.795,0,b*sign*.73);stroke(core,.066*size,.95);
      }
     }
    }else if(kind==='qHit'){
     const k=1-(1-t)*(1-t),l=size*(1.25+k*2.18);
     c.rotate(-.33);c.scale(1,.88);
     for(let j=0;j<4;j++){
      c.rotate(Math.PI/2);
      const d=l*(j%2?.98:.68),u=size*(.24-.17*t);
      c.beginPath();c.moveTo(d*k*.43,0);c.lineTo(d*.52,u);c.lineTo(d,0);c.lineTo(d*.48,-u);c.closePath();
      fill(ink,.92);stroke(ink,size*.105,.85);fill(edge);line(.4*d*k,0,d*.94,0);stroke(core,.1*size,.96);
     }
`;
function patch(raw){
 const start=raw.indexOf('const THERESIS_VISUAL=(()=>{'),end=raw.indexOf('registerTheresisUi();',start);
 assert(start>0&&end>start);let body=raw.slice(start,end);
 function change(from,to){assert.equal(body.split(from).length,2,from.slice(0,52));body=body.replace(from,()=>to);}
 change('function material(texture,additive){','function material(texture,additive,key){const crisp=key==="q-wave"||key==="q-release";');
 change('fragmentShader:fragment,','fragmentShader:!crisp?fragment:additive?fragment.replaceAll("*uOpacity","*uOpacity*.64"):('+JSON.stringify(shader)+').replace("Q_STEP",(1.44/texture.image.width).toFixed(9)),');
 change('alphaMaterial:material(a,false),additiveMaterial:material(b,true)','alphaMaterial:material(a,false,key),additiveMaterial:material(b,true,key)');
 change('qScale191()*2.5;','qScale191()*2.18;');
 change('speed:e.speed||36,cast:e.castId','speed:e.speed||36,halfWidth:(e.width||3.2)*.5,cast:e.castId');
 const i=body.indexOf('const r=s*row.range,w=size*1.6;'),j=body.indexOf('}else{',body.indexOf('}else if(wave){',i));
 assert(j>i);change(body.slice(i,j),visual);
 return raw.slice(0,start)+body+raw.slice(end);
}
module.exports={patch};
