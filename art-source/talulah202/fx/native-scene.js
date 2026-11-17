// Real native ordinary MeshRenderer objects. Transform IDs preserve duplicate
// sibling names; each Animator's relative CRC binding is resolved at compile.
function createTalulahNativeScene202({db,materials,foreground}){
 const geometries=new Map(),holders=new Set();let writes=0;
 function curve(c,t){if(c.kind==='constant')return c.value;if(c.kind==='dense-linear'){const a=c.values,x=Math.max(0,Math.min(a.length-1,(t-(c.beginTime||0))*(c.sampleRate||30))),i=Math.floor(x);return a[i]+(a[Math.min(i+1,a.length-1)]-a[i])*(x-i);}const keys=c.keys||[];if(!keys.length)return 0;let k=keys[0];for(const v of keys){if(v.time>t)break;k=v;}const d=Math.max(0,t-k.time),a=k.coeff;return a?((a[0]*d+a[1])*d+a[2])*d+a[3]:k.value;}
 function geometry(key){if(geometries.has(key))return geometries.get(key);const src=db.meshes[key],g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(src.v.flat(),3));g.setAttribute('uv',new THREE.Float32BufferAttribute(src.uv.flatMap(v=>v.slice(0,2)),2));g.setAttribute('nativeColorM194',new THREE.Float32BufferAttribute((src.color||src.v.map(()=>[1,1,1,1])).flat(),4));if(src.normal)g.setAttribute('normal',new THREE.Float32BufferAttribute(src.normal.flat(),3));g.setIndex(src.tri);g.computeBoundingBox();geometries.set(key,g);return g;}
 function attach(g,key,options){const source=db.effects[key];if(!source)return null;const holder={key,g,nodes:new Map(),rows:[],source,born:options.born,factor:options.factor,loop:g.phase==='loop',age:0,branch:new THREE.Group()};holder.branch.name='Native ordinary194 / '+source.effect;g.root.add(holder.branch);
  const todo=source.nodes.slice();while(todo.length){let made=0;for(let i=todo.length-1;i>=0;i--){const n=todo[i],parent=holder.nodes.get(n.parent);if(source.nodes.some(x=>x.id===n.parent)&&!parent)continue;const o=new THREE.Group();o.name=n.path;o.position.fromArray(n.trs.p);o.quaternion.fromArray(n.trs.r);o.scale.fromArray(n.trs.s);o.visible=!!n.active;(parent||holder.branch).add(o);holder.nodes.set(n.id,o);todo.splice(i,1);made++;}if(!made)throw Error('Original ordinary transform cycle '+key);}
  for(const r of source.renderers){const mesh=new THREE.Mesh(geometry(r.mesh),null);mesh.name=r.name;mesh.frustumCulled=false;mesh.renderOrder=r.sorting;mesh.visible=!!r.enabled;const row=materials.make(mesh,r.material,{hero:source.hero,effect:source.effect,path:r.path,mesh:r.mesh});if(!row)continue;holder.nodes.get(r.node).add(mesh);mesh.onBeforeRender=()=>materials.bind(mesh,row.props,NATIVE10.clock);holder.rows.push({mesh,source:r,...row});if(r.sorting>0&&db.materials[r.material].state.zTest===0)foreground()?.tag('melee-ordinary194',mesh);}
  holder.uvDrivers=[];for(const d of source.uvDrivers||[])for(const row of holder.rows.filter(r=>r.source.node===d.node))holder.uvDrivers.push({source:d,row,main:(row.props._MainTex_ST||[1,1,0,0]).slice(),second:(row.props[d.secondMapName+'_ST']||[1,1,0,0]).slice()});
  for(const d of source.rotations||[])for(const row of holder.rows.filter(r=>r.source.node===d.node)){row.props._HG_UV_ROTATION=1;for(let i=0;i<4;i++){const a=d.angles[i]*Math.PI/180;row.props[d.property+i]=[Math.cos(a),-Math.sin(a),Math.sin(a),Math.cos(a)];}}
  holders.add(holder);animate(holder,0);return holder;
 }
 function animate(h,wallAge){h.age=Math.max(0,wallAge);const nativeAge=h.age/h.factor;for(const a of h.source.animations){const t=a.loop&&a.stopTime>0?nativeAge%a.stopTime:Math.min(nativeAge,a.stopTime);for(const b of a.bindings){const n=h.nodes.get(b.node),v=b.channels.map(c=>curve(c,t));if(b.type===4){if(b.property==='m_LocalPosition')n.position.fromArray(v);else if(b.property==='m_LocalScale')n.scale.fromArray(v);else if(b.property==='m_LocalRotation')n.quaternion.fromArray(v);else if(b.property==='localEulerAnglesRaw')n.quaternion.setFromEuler(new THREE.Euler(...v.map(x=>x*Math.PI/180),'YXZ'));}else if(b.type===1&&b.property==='m_IsActive')n.visible=v[0]>.5;else if(b.type===23&&b.property.startsWith('material.')){const parts=b.property.slice(9).split('.');for(const row of h.rows.filter(r=>r.source.node===b.node)){if(parts.length===1)row.props[parts[0]]=v[0];else{const i='rgbaxyzw'.indexOf(parts[1])%4;if(i>=0&&Array.isArray(row.props[parts[0]]))row.props[parts[0]][i]=v[0];}}}writes++;}}
  // Native FxUVTweener updates per-instance material offsets, independently of
  // shader _Time. Protected samples use Repeat textures, so wrapping offsets
  // is equivalent modulo one and avoids long-loop floating-point drift.
  const offset=(x,protect)=>protect?((x%1)+1)%1:x;for(const d of h.uvDrivers){const v=d.source,p=d.row.props,t=v.advanced?(v.tweenRepeat?nativeAge%v.tweenAnmTime:Math.min(nativeAge,v.tweenAnmTime)):nativeAge;p._MainTex_ST=[d.main[0],d.main[1],offset(d.main[2]+t*v.xspeed,v.protectMainUV),offset(d.main[3]+t*v.yspeed,v.protectMainUV)];if(v.useSecondMap)p[v.secondMapName+'_ST']=[d.second[0],d.second[1],offset(d.second[2]+t*v.secondXSpeed,v.protectSecondUV),offset(d.second[3]+t*v.secondYSpeed,v.protectSecondUV)];}
  h.branch.updateMatrixWorld(true);
 }
 function release(h){if(!holders.has(h))return;for(const r of h.rows){foreground()?.release(r.mesh);materials.release(r.mesh);r.mesh.removeFromParent();}h.branch.removeFromParent();h.nodes.clear();h.rows.length=0;holders.delete(h);}
 function clear(){for(const h of [...holders])release(h);for(const g of geometries.values())g.dispose();geometries.clear();materials.clear();}
 return{attach,animate,release,clear,curve,status:()=>({holders:holders.size,geometryCount:geometries.size,writes,groups:[...holders].map(h=>({hero:h.source.hero,effect:h.source.effect,age:h.age,factor:h.factor,rows:h.rows.map(r=>({name:r.source.name,path:r.source.path,sorting:r.source.sorting,node:r.source.node,visible:r.mesh.visible,props:r.props,source:r.source.source}))}))})};
}

// The nine active Obsidian shader families, derived from the retained native
// D3D11 VS/PS programs. No RGB-to-alpha substitution or standard white proxy.
function createTalulahNativeBaseMaterials202({db,texture}){
 const owned=new Set(),stats={creates:0,binds:0};
 let uvTweenDefaultWhite=null;function defaultUVTweenDissolve(){if(!uvTweenDefaultWhite){uvTweenDefaultWhite=new THREE.DataTexture(new Uint8Array([255,255,255,255]),1,1);uvTweenDefaultWhite.name='Mudrock native UVTween default white dissolve';uvTweenDefaultWhite.needsUpdate=true;}return uvTweenDefaultWhite;}
 // UnityEngine.Rendering.BlendMode values0..10, including6=OneMinusSrcColor.
 function blendFactor(value){const table=[THREE.ZeroFactor,THREE.OneFactor,THREE.DstColorFactor,THREE.SrcColorFactor,THREE.OneMinusDstColorFactor,THREE.SrcAlphaFactor,THREE.OneMinusSrcColorFactor,THREE.DstAlphaFactor,THREE.OneMinusDstAlphaFactor,THREE.SrcAlphaSaturateFactor,THREE.OneMinusSrcAlphaFactor];if(!Number.isInteger(value)||value<0||value>=table.length)throw Error('Unsupported native Unity BlendMode '+value);return table[value];}
 const fs=`uniform sampler2D mainM194,maskM194,mask2M194,disturbM194,disturb2M194,weightM194;
uniform vec4 mainSTM194,maskSTM194,mask2STM194,disturbSTM194,disturb2STM194,weightSTM194,tintM194,tweenM194,anchorM194,anchor2M194;
uniform float kindM194,amountM194,borderM194,amount2M194,border2M194,clockM194,channelM194,premulM194,disturb2OnM194,dissolveOnM194,weightOnM194,alphaCtrlM194;
varying vec2 uvM194;varying vec4 colorM194;
float roundEvenM194(float x){float f=floor(x),d=x-f;return d<.5?f:d>.5?f+1.:mod(f,2.)<.5?f:f+1.;}
float dissolveM194(float v,float a,float b){return clamp((v-a+b*(1.-roundEvenM194(a+.5)))/max(.00001,b),0.,1.);}
void main(){
 vec2 uv=uvM194,mainUV=uv*mainSTM194.xy+mainSTM194.zw,maskUV=uv*maskSTM194.xy+maskSTM194.zw;
 if(kindM194>4.5){vec2 w=weightOnM194>.5?texture2D(weightM194,uv*weightSTM194.xy+weightSTM194.zw).rg:vec2(1.);float d=texture2D(disturbM194,uv*disturbSTM194.xy+disturbSTM194.zw+fract(tweenM194.zw*clockM194)).r;uv+=(vec2(d)-anchorM194.xy)*anchorM194.zw*w;if(disturb2OnM194>.5){float d2=texture2D(disturb2M194,uvM194*disturb2STM194.xy+disturb2STM194.zw).r;uv+=(vec2(d2)-anchor2M194.xy)*anchor2M194.zw*w;}mainUV=uv*mainSTM194.xy+mainSTM194.zw+fract(tweenM194.xy*clockM194);maskUV=uv*maskSTM194.xy+maskSTM194.zw;}
 else if(kindM194>2.5&&kindM194<3.5){mainUV=fract(mainUV+tweenM194.xy*clockM194);maskUV=fract(maskUV+tweenM194.zw*clockM194);}
 vec4 t=texture2D(mainM194,mainUV);if(kindM194<.5&&channelM194>.5){float v=channelM194<1.5?t.r:channelM194<2.5?t.g:channelM194<3.5?t.b:t.a;t=vec4(v);}
 vec4 c=2.*t*colorM194*tintM194;
 if(kindM194>1.5&&kindM194<2.5){float alpha=colorM194.a;float d=clamp((texture2D(maskM194,maskUV).r-(1.-alpha)+alpha*borderM194)/max(.00001,borderM194),0.,1.);c.rgb=2.*t.rgb*colorM194.rgb;c.a=d*t.a*tintM194.a;}
 else if(kindM194>.5&&kindM194<4.5){float d=dissolveM194(texture2D(maskM194,maskUV).r,amountM194,borderM194);if(kindM194>3.5)d*=dissolveM194(texture2D(mask2M194,uvM194*mask2STM194.xy+mask2STM194.zw).r,amount2M194,border2M194);c.a*=d;}
 else if(kindM194>4.5){c*=alphaCtrlM194;if(dissolveOnM194>.5)c.a*=dissolveM194(texture2D(maskM194,maskUV).r,amountM194,borderM194);}
 c.a=clamp(c.a,0.,1.);if(premulM194>.5)c.rgb*=c.a*2.;if(c.a<.003)discard;gl_FragColor=c;
}`;
 const v4=a=>new THREE.Vector4(...a),st=(m,k)=>{const s=m.texenv_st[k]||{s:[1,1],o:[0,0]};return[...s.s,...s.o];};
 function kind(m){const s=m.shader;return s.includes('Disturb Anchor')?5:s.includes('Double')?4:s.includes('UVTween')?3:s.includes('VertexColor Major')?2:s.includes('/Dissolve/')?1:0;}
 function properties(key){const m=db.materials[key],p={...m.mflt};for(const[k,v]of Object.entries(m.mcol))p[k]=v.slice();for(const[k,v]of Object.entries(m.texenv_st))p[k+'_ST']=[...v.s,...v.o];return p;}
 function bind(mat,key,p,age){const m=db.materials[key],u=mat.uniforms,k=kind(m),mask=k===4?'_DissolveTex_01':'_DissolveTex';
  for(const[name,prop]of [['mainSTM194','_MainTex_ST'],['maskSTM194',mask+'_ST'],['mask2STM194','_DissolveTex_02_ST'],['disturbSTM194','_DisturTex_ST'],['disturb2STM194','_DisturTex_02_ST'],['weightSTM194','_WeightTex_ST']])u[name].value.fromArray(p[prop]||st(m,prop.slice(0,-3)));
  u.tintM194.value.fromArray(p[k===5?'_MainColor':'_TintColor']||p._Color||[1,1,1,1]);u.tweenM194.value.fromArray(p._UVTween||[0,0,0,0]);u.anchorM194.value.set(p._AnchorU??.5,p._AnchorV??.5,p._IntensityU||0,p._IntensityV||0);u.anchor2M194.value.set(p._AnchorU_02??.5,p._AnchorV_02??.5,p._IntensityU_02||0,p._IntensityV_02||0);
  u.amountM194.value=p[k===4?'_Amount_01':'_Amount']??0;u.borderM194.value=p[k===4?'_BorderWidth_01':'_BorderWidth']??.1;u.amount2M194.value=p._Amount_02??0;u.border2M194.value=p._BorderWidth_02??.1;u.clockM194.value=Math.max(0,age);u.channelM194.value=p._MainTexChannel||0;u.premulM194.value=m.shader.endsWith('/AlphaBlend')&&(p._PremultiplyAlpha??5)<1.5?1:0;u.disturb2OnM194.value=p._ToggleUseDisturb2||0;u.dissolveOnM194.value=p._ToggleUseDissolve||0;u.alphaCtrlM194.value=1+(p._MainColorACtrl??1)*((p._MainColor?.[3]??1)-1);mat.uniformsNeedUpdate=true;stats.binds++;
 }
 function make(key,particle=false,tiles=[1,1]){const m=db.materials[key],k=kind(m),main=texture(m.texenv._MainTex);if(!main)throw Error('Original main texture not ready: '+key);const sampler=t=>{if(!m.texenv[t])return k===3&&t==='_DissolveTex'?defaultUVTweenDissolve():main;const out=texture(m.texenv[t]);if(!out)throw Error('Original texture channel not ready: '+key+'/'+t);return out;};
  const vertexShader=(particle?'attribute vec4 tint10;attribute float frame10;uniform vec2 tilesM194;':'')+`attribute vec4 nativeColorM194;varying vec2 uvM194;varying vec4 colorM194;void main(){`+(particle?'vec2 cell=vec2(mod(frame10,tilesM194.x),tilesM194.y-1.-floor(frame10/tilesM194.x));uvM194=(uv+cell)/tilesM194;colorM194=nativeColorM194*tint10;':'uvM194=uv;colorM194=nativeColorM194;')+'gl_Position=projectionMatrix*modelViewMatrix*'+(particle?'instanceMatrix*':'')+'vec4(position,1.);}';
  const mat=new THREE.ShaderMaterial({vertexShader,fragmentShader:fs,transparent:true,depthWrite:false,depthTest:m.shaderState.zTest!==0,side:m.shaderState.cull===2?THREE.FrontSide:m.shaderState.cull===1?THREE.BackSide:THREE.DoubleSide,blending:THREE.CustomBlending,blendSrc:blendFactor(m.shaderState.srcBlend),blendDst:blendFactor(m.shaderState.dstBlend),uniforms:{mainM194:{value:main},maskM194:{value:sampler(k===4?'_DissolveTex_01':'_DissolveTex')},mask2M194:{value:sampler('_DissolveTex_02')},disturbM194:{value:sampler('_DisturTex')},disturb2M194:{value:sampler('_DisturTex_02')},weightM194:{value:sampler('_WeightTex')},mainSTM194:{value:v4(st(m,'_MainTex'))},maskSTM194:{value:v4(st(m,k===4?'_DissolveTex_01':'_DissolveTex'))},mask2STM194:{value:v4(st(m,'_DissolveTex_02'))},disturbSTM194:{value:v4(st(m,'_DisturTex'))},disturb2STM194:{value:v4(st(m,'_DisturTex_02'))},weightSTM194:{value:v4(st(m,'_WeightTex'))},tintM194:{value:v4([1,1,1,1])},tweenM194:{value:v4([0,0,0,0])},anchorM194:{value:v4([.5,.5,0,0])},anchor2M194:{value:v4([.5,.5,0,0])},kindM194:{value:k},amountM194:{value:0},borderM194:{value:.1},amount2M194:{value:0},border2M194:{value:.1},clockM194:{value:0},channelM194:{value:0},premulM194:{value:0},disturb2OnM194:{value:0},dissolveOnM194:{value:0},weightOnM194:{value:(m.validKeywords||[]).includes('_WEIGHT_ON')?1:0},alphaCtrlM194:{value:1},tilesM194:{value:new THREE.Vector2(...tiles)}}});
  // Generic simulation still writes this historical clock; authored shader
  // time is rebound from global Unity-style wall time in clockM194.
  mat.uniforms.clock10={value:0};mat.userData.mudrock194Material=key;owned.add(mat);stats.creates++;bind(mat,key,properties(key),0);return mat;
 }
 function clear(){for(const m of owned)m.dispose();owned.clear();if(uvTweenDefaultWhite){uvTweenDefaultWhite.dispose();uvTweenDefaultWhite=null;}}
 return{make,bind,properties,kind,clear,forget:m=>owned.delete(m),state:()=>({...stats,live:owned.size,ownedDefaults:uvTweenDefaultWhite?1:0}),fragmentShader:fs};
}

createTalulahNativeScene202.createBaseMaterials=createTalulahNativeBaseMaterials202;
module.exports={createTalulahNativeScene202};
