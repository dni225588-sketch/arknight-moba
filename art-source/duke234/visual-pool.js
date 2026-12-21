// BOSS-234-19. A polygonal font, articulated blades and a suspended blood lens.
// Only three opaque meshes per tower. All facets of each layer share one buffer.
function bloodFont234(){
 const g=new THREE.Group(),rotor=new THREE.Group(),tau=Math.PI*2;
 g.name='血池防御塔';g.userData.dukePool234=true;g.add(rotor);
 const vec=(r,y,a)=>[Math.cos(a)*r,y,Math.sin(a)*r];
 const add=(x,y)=>x.map((t,i)=>t+y[i]);
 const tint=new Map();let vertices=[],colors=[];
 function tri(a,b,c,k,shade=1){
  if(!tint.has(k)){
   // Decode the authored hex values once, independent of the renderer's CSS colour management.
   const rgb=parseInt(k.slice(1),16);
   tint.set(k,new THREE.Color(rgb>>16,(rgb>>8)&255,rgb&255).multiplyScalar(1/255).convertSRGBToLinear());
  }
  const col=tint.get(k);
  vertices.push(...a,...b,...c);
  for(let j=0;j<3;j++)colors.push(col.r*shade,col.g*shade,col.b*shade);
 }
 function quad(a,b,c,d,k,f=1){tri(a,b,c,k,f);tri(a,c,d,k,f)}
 function finish(parent,name){
  const geom=new THREE.BufferGeometry();
  geom.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
  geom.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  const mesh=new THREE.Mesh(geom,new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide,toneMapped:false}));
  mesh.name=name;mesh.receiveShadow=false;parent.add(mesh);vertices=[];colors=[];return mesh;
 }
 // A cross-section revolved in flat planes. The second row carries each band's finish.
 function turn(path,n,phase=0){
  for(let j=1;j<path.length;j++){
   const [r,y]=path[j-1],[R,Y,k]=path[j];
   for(let i=0;i<n;i++){
    const a=phase+i*tau/n,b=a+tau/n;
    const light=.76+.23*Math.cos(a+.8);
    quad(vec(r,y,a),vec(r,y,b),vec(R,Y,b),vec(R,Y,a),Array.isArray(k)?k[i%k.length]:k,light);
   }
  }
 }
 const gilt='#cc9867',pale='#ffe1a9',basalt='#1a1224',iron='#38283b',ox='#70091d',red='#f01b34';
 turn([[0,.11],[3.62,.12,'#120c1a'],[3.62,.35,basalt],[3.43,.49,gilt],
       [3.33,.52,iron],[3.27,.85,basalt],[3.12,.94,'#a47d72'],[3.04,.97,'#72525b'],
       [2.9,1.01,iron],[2.81,1.19,ox],[2.75,1.27,red],[2.62,1.32,basalt],
       [2.99,2.27,['#34203a','#4b2a39']],[3.13,2.35,gilt],[3.13,2.65,basalt],
       [3.01,2.79,'#99716b'],[2.82,2.84,gilt],[2.61,2.82,iron],[2.56,2.54,ox],
       [2.44,2.49,red],[0,2.49,'#5b0017']],12,Math.PI/12);
 // Four fluted prongs, secondary claws and lit, inlaid diamond seals.
 for(let i=0;i<8;i++){
  const a=tau*i/8+.1,long=i%2===0;
  const at=(r,y,z=0)=>add(vec(r,y,a),vec(z,0,a+Math.PI/2));
  const foot=at(3.42,.32),back=at(2.18,2.25),ridge=at(3.36,2.17);
  const tip=at(long?3.66:3.24,long?5.28:3.49),lip=at(2.91,3.05);
  for(const side of [-1,1]){
   const s=at(2.85,2.42,side*(long?.68:.43)),lo=at(3.1,.45,side*.38);
   quad(foot,lo,s,ridge,side<0?iron:basalt);tri(s,back,lo,basalt);
   tri(ridge,s,tip,side===1?'#291525':'#573342');tri(back,tip,s,'#361729');
   tri(ridge,at(3.24,2.2,.14*side),tip,side===1?gilt:'#91634d');
   tri(s,lip,tip,side<0?ox:'#ae1230');
   tri(at(3.49,1.21),at(3.48,1.76,side*.22),at(3.42,2.38),side<0?red:'#9d0026');
  }
  if(long)tri(at(3.46,2.45),at(3.44,2.69,.095),tip,pale);
 }
 finish(g,'八棘祭台');
 // Vortex rings have tapered tips and are projected in the same plane as the pool.
 turn([[0,2.7],[.98,2.65,'#230517'],[1.4,2.58,'#82001e'],[2.45,2.56,'#af071a']],32);
 for(let i=0;i<14;i++){
  const k=i*2.4,w=i%3===1?.21:.1,r=.7+i*.11;
  const edge=(f,sign)=>vec(r+.24*f+sign*w*Math.sin(f*Math.PI),2.71+.002*i,k+f*(i%2===1?1.86:2.3));
  for(let j=0;j<13;j++)quad(edge(j/13,0),edge(j/13,1),edge((j+1)/13,1),edge((j+1)/13,0),
    ['#ed2536','#ff7470','#47061d','#40000e'][i%4]);
 }
 finish(rotor,'回流');
 // Glowing spindle with a black inner facet and a pierced crown.
 turn([[0,3.2],[1.26,5.68,['#63021b','#c20c31','#ff3853','#7b041c']],
       [1.25,5.81,'#ffb585'],[.58,6.85,['#ec2140','#ff8293','#ee143a','#ff4758']],
       [0,7.28,'#fff0c6']],8);
 for(let i=0;i<4;i++){
  const a=tau*i/4;
  const L=vec(1.51,5.75,a-.16),R=vec(1.51,5.75,a+.16),mid=vec(1.74,5.8,a);
  for(const tip of [vec(.86,4.29,a),vec(.99,7.17,a)]){
   tri(L,mid,tip,'#2a101f');tri(R,mid,tip,gilt);
  }
 }
 const lens=finish(rotor,'血核');
 // The game's normal crystal tick rotates the assembly; no independent animation loop.
 const wobble=()=>{lens.position.y=.18*Math.sin(rotor.rotation.y*3.8)};
 lens.onBeforeRender=wobble;
 scene.add(g);
 return {g,crys:rotor,turret:null,icon:null};
}

// All three stages use the standard tower projectile lifetime and cancellation path.
function poolInk234(ctx,at,scale,stage,t,angle=0){
 const r=scale*(stage==='shot'?.55:stage==='hit'?1.45:.96);
 if(!(r>0))return;
 ctx.save();ctx.translate(at.x,at.y);ctx.rotate(angle);ctx.scale(r,r);
 const grad=ctx.createRadialGradient(0,0,0,0,0,2.6);
 grad.addColorStop(0,'#ff6c52');grad.addColorStop(.41,'#eb182fc0');grad.addColorStop(1,'#50001700');
 ctx.globalAlpha=stage==='shot'?1:1-t;
 ctx.fillStyle=grad;ctx.fillRect(-2.6,-2.6,5.2,5.2);
 if(stage==='shot'){
   for(let j=0;j<5;j++){
    const k=(j-2)*.47,tail=2.4+(j*2.27)%3.6;
    ctx.beginPath();ctx.moveTo(.2,0);ctx.bezierCurveTo(-1.4,k*1.3,-2,-k,-tail,k);
    ctx.quadraticCurveTo(-1.7,0,0,k*.72);ctx.closePath();
    ctx.fillStyle=['#890a22','#ff5141','#4d0013','#e80022','#57071e'][j];ctx.fill();
   }
   ctx.beginPath();ctx.arc(0,0,1,0,2*Math.PI);ctx.fillStyle='#180512';ctx.fill();
   ctx.strokeStyle='#ff4a40';ctx.lineWidth=.115;ctx.stroke();
   ctx.beginPath();ctx.arc(.02,0,.77,-1.33,1.2);ctx.strokeStyle='#a30018';ctx.stroke();
 }else{
   for(let i=0;i<11;i++){
    ctx.rotate(2.4);const len=(.54+((i*7)%11)*.092)*(1+t);
    ctx.fillStyle=['#410012','#ff4948','#72041c','#260012'][i%4];
    ctx.beginPath();ctx.moveTo(0,-.19);ctx.lineTo(len,-.16);ctx.lineTo(.32,.16);ctx.fill();
   }
   ctx.fillStyle='#ffe2c2';ctx.beginPath();ctx.moveTo(-1,0);ctx.lineTo(.1,-.15);ctx.lineTo(.85,0);ctx.lineTo(0,.12);ctx.fill();
 }
 ctx.restore();
}
