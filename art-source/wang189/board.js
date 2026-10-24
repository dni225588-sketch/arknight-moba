// Persistent field graphics use the authoritative board, never the particle bounds.
const WANG_BOARD189={active:new Map(),warnings:new Map(),ending:[],metrics:{created:0,disposed:0,geometriesCreated:0,geometriesDisposed:0,materialsCreated:0,materialsDisposed:0},lastSnapshot:null};
const wangBoardVertex189=`varying vec2 vBoard189;void main(){vBoard189=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}`;
const wangBoardFragment189=`
 varying vec2 vBoard189;
 uniform float half189,time189,warning189,ending189,fade189;
 uniform vec3 gold189;
 float ink189(float d,float w,float aa){return 1.0-smoothstep(w,w+aa,d);}
 void main(){
  vec2 p=(vBoard189*2.0-1.0)*half189;
  float aa=max(.018,min(.12,length(fwidth(p))));
  float edge=half189-max(abs(p.x),abs(p.y));
  float step189=half189/6.0;
  vec2 nearest=abs(mod(p+step189*.5,step189)-step189*.5);
  float d=min(nearest.x,nearest.y);
  float border=ink189(edge,.075,aa),borderShadow=ink189(edge,.16,aa);
  float grid=ink189(d,.023,aa),gridShadow=ink189(d,.065,aa);
  float dash=step(.36,fract((p.x+p.y)*.42+time189*.24));
  border*=mix(1.0,.35+.65*dash,warning189);
  float nodeStep=half189*2.0/3.0;
  vec2 node=clamp(floor(p/nodeStep+.5),vec2(-1.0),vec2(1.0))*nodeStep;
  vec2 q=p-node;float radius=length(q);
  float ring=ink189(abs(radius-.28),.025,aa);
  float star=max(ink189(abs(q.x),.018,aa)*ink189(abs(q.y),.56,aa),ink189(abs(q.y),.018,aa)*ink189(abs(q.x),.56,aa));
  float center=ink189(radius,.085,aa);
  float halo=exp(-radius*radius/0.28)*.13;
  float pulse=.88+.12*sin(time189*2.4);
  float marks=max(ring,max(star,center))*pulse;
  float shadow=max(borderShadow*.72,gridShadow*mix(.27,.14,warning189));
  float gold=max(border*.95,max(grid*mix(.55,.15,warning189),marks*mix(.9,.45,warning189)));
  // Once the gameplay field ends, its boundary vanishes immediately. Only
  // the small intersection marks contract and fade for .22 seconds.
  shadow*=1.0-ending189;
  gold=mix(gold,marks*.38,ending189);
  float fill=mix(.055,.015,warning189)*(1.0-ending189);
  float alpha=max(fill,max(shadow,max(gold,halo)))*fade189;
  vec3 color=mix(vec3(.12,.085,.025),gold189,clamp(gold/max(.001,max(shadow,gold)),0.0,1.0));
  gl_FragColor=vec4(color,alpha);
  #include <encodings_fragment>
 }
`;
function wangBoardCreate189(b,warning=false){
 const half=Number(b.half)||13,group=new THREE.Group(),geometry=new THREE.PlaneGeometry(half*2,half*2);
 const hostile=!!LAN.me&&b.team!==LAN.me.team,gold=new THREE.Color(hostile?0xe4a268:0xe9be5d);
 const material=new THREE.ShaderMaterial({vertexShader:wangBoardVertex189,fragmentShader:wangBoardFragment189,
  uniforms:{half189:{value:half},time189:{value:0},warning189:{value:warning?1:0},ending189:{value:0},fade189:{value:1},gold189:{value:gold}},
  extensions:{derivatives:true},transparent:true,depthWrite:false,depthTest:true,side:THREE.DoubleSide,toneMapped:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});
 const plane=new THREE.Mesh(geometry,material);plane.rotation.x=-Math.PI/2;plane.position.y=.19;plane.frustumCulled=false;group.add(plane);
 let posts=null;
 if(!warning){
  const points=[];for(const x of [-half,half])for(const z of [-half,half])points.push(new THREE.Vector3(x,.24,z),new THREE.Vector3(x,1.02,z));
  posts=new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(points),new THREE.LineBasicMaterial({color:gold,transparent:true,opacity:.68,depthWrite:false}));group.add(posts);
 }
 group.name=warning?'Wang189 / casting warning':'Wang189 / golden board';group.position.set(b.x,0,b.z);
 const state={id:b.id,owner:b.owner,b:{...b},group,plane,posts,material,createdAt:NATIVE10.clock,warning,nativePlayed:false,disposed:false};
 group.userData.wangBoard189={id:b.id,half,warning,state};scene.add(group);
 const m=WANG_BOARD189.metrics;m.created++;m.geometriesCreated+=group.children.length;m.materialsCreated+=group.children.length;
 return state;
}
function wangBoardDispose189(s){
 if(!s||s.disposed)return;s.disposed=true;s.group.removeFromParent();
 for(const child of s.group.children){child.geometry.dispose();child.material.dispose();WANG_BOARD189.metrics.geometriesDisposed++;WANG_BOARD189.metrics.materialsDisposed++;}
 WANG_BOARD189.metrics.disposed++;
}
function wangWarningDrop189(owner){const s=WANG_BOARD189.warnings.get(owner);if(s){wangBoardDispose189(s);WANG_BOARD189.warnings.delete(owner);}}
function wangBoardRetire189(id){
 const s=WANG_BOARD189.active.get(id);if(!s)return;WANG_BOARD189.active.delete(id);opBoards167.delete(id);
 s.material.uniforms.ending189.value=1;if(s.posts)s.posts.visible=false;s.retireAt=NATIVE10.clock;WANG_BOARD189.ending.push(s);
}
const wangBoardFactoryBase189=opBoard167;
opBoard167=function(b){const s=wangBoardCreate189(b);WANG_BOARD189.active.set(b.id,s);return s.group;};
const wangBoardSyncBase189=opSyncBoards167;
opSyncBoards167=function(snap){
 const wanted=new Set((snap.boards167||[]).map(b=>b.id));
 for(const id of [...WANG_BOARD189.active.keys()])if(!wanted.has(id))wangBoardRetire189(id);
 const result=wangBoardSyncBase189(snap);WANG_BOARD189.lastSnapshot=snap;
 for(const b of snap.boards167||[]){
  const s=WANG_BOARD189.active.get(b.id);if(!s)continue;s.b={...b};s.group.position.set(b.x,0,b.z);wangWarningDrop189(b.owner);
  if(!s.nativePlayed){s.nativePlayed=true;const age=Math.max(0,(snap.time||0)-b.start);if(age<2.5){const p=(snap.units||[]).find(u=>u.id===b.owner)||{id:b.owner,hero:'wang',team:b.team,x:b.x,z:b.z,alive:true};wangNative189(p,b,{time:b.start},snap);}}
 }
 return result;
};
// The generic hit path deduplicates original layers and caps them at fourteen.
// Only this R uses the dedicated native field path; other Wang effects retain
// their existing implementation and budget.
const wangBoardFxBase189=opWangFx167;
opWangFx167=function(p,slot,phase,...args){if(slot===2&&phase==='cast')return null;return wangBoardFxBase189(p,slot,phase,...args);};
const wangBoardLanSyncBase189=lanSync;
lanSync=function(snap){
 const events=(snap.events||[]).filter(e=>e.id>LAN.lastEvent&&e.hero==='wang'&&e.type==='operator167');
 const out=wangBoardLanSyncBase189(snap);
 for(const e of events){
  if(e.action==='boardWarning'){
   wangWarningDrop189(e.from);const end=(Number(e.time)||snap.time)+(Number(e.duration)||1);
   const p=(snap.units||[]).find(u=>u.id===e.from);
   if(end>snap.time&&p?.alive){const b={id:'warning189:'+e.from,owner:e.from,team:e.team,x:e.x,z:e.z,half:e.half||13,start:e.time,end};WANG_BOARD189.warnings.set(e.from,wangBoardCreate189(b,true));}
  }else if(e.action==='boardBorn'||e.action==='boardCancel')wangWarningDrop189(e.from);
 }
 return out;
};
function wangBoardTick189(){
 const snap=WANG_BOARD189.lastSnapshot||LAN.snapshot,now=Number(snap?.time)||0;
 for(const s of WANG_BOARD189.active.values()){s.material.uniforms.time189.value=NATIVE10.clock;s.material.uniforms.fade189.value=1;}
 for(const [id,s]of WANG_BOARD189.warnings){const p=snap?.units?.find(u=>u.id===s.owner);if(!p?.alive||now>=s.b.end){wangWarningDrop189(id);continue;}s.material.uniforms.time189.value=NATIVE10.clock;}
 for(let i=WANG_BOARD189.ending.length-1;i>=0;i--){const s=WANG_BOARD189.ending[i],age=NATIVE10.clock-s.retireAt;
  if(age>=.22){wangBoardDispose189(s);WANG_BOARD189.ending.splice(i,1);}else{s.material.uniforms.fade189.value=Math.max(0,1-age/.22);s.material.uniforms.time189.value=NATIVE10.clock;}
 }
}
const wangBoardTickBase189=nTick10;
nTick10=function(dt){const out=wangBoardTickBase189(dt);wangNativeTick189(LAN.snapshot);wangBoardTick189();return out;};
function wangBoardClear189(){
 for(const [id,s]of WANG_BOARD189.active){opBoards167.delete(id);wangBoardDispose189(s);}WANG_BOARD189.active.clear();
 for(const s of WANG_BOARD189.warnings.values())wangBoardDispose189(s);WANG_BOARD189.warnings.clear();
 for(const s of WANG_BOARD189.ending)wangBoardDispose189(s);WANG_BOARD189.ending.length=0;WANG_BOARD189.lastSnapshot=null;wangNativeClear189();
}
const wangBoardClearBase189=nClear10;
nClear10=function(...a){wangBoardClear189();return wangBoardClearBase189.apply(this,a);};
function wangBoardState189(){
 const row=s=>({id:s.id,owner:s.owner,center:{x:s.b.x,z:s.b.z},half:s.b.half,remaining:Math.max(0,s.b.end-(WANG_BOARD189.lastSnapshot?.time||0)),nativePlayed:s.nativePlayed,
  bounds:{min:[s.b.x-s.b.half,.19,s.b.z-s.b.half],max:[s.b.x+s.b.half,1.02,s.b.z+s.b.half]},children:s.group.children.length,disposed:s.disposed});
 const boards=[...WANG_BOARD189.active.values()].map(row),warnings=[...WANG_BOARD189.warnings.values()].map(row),ending=WANG_BOARD189.ending.map(row);
 return {revision:189,boards,warnings,ending,activeCount:boards.length,warningCount:warnings.length,endingCount:ending.length,metrics:{...WANG_BOARD189.metrics},native:wangNativeState189()};
}
window.__WANG_BOARD189={state:wangBoardState189};
