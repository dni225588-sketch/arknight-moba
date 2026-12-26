// COMBAT254-01. Default prefab contours are compiled once, not per event.
// Supply a local two-tone material only where the prefab referenced another bundle.
const paths254=Object.create(null);
for(const [key,part] of Object.entries(native254.parts)){
 const path=new Path2D();
 for(const loop of part.loops){
  path.moveTo(...loop[0]);
  for(let i=1;i<loop.length;i++)path.lineTo(...loop[i]);
  path.closePath();
 }
 paths254[key]=path;
}
function layer254(name,x,y,w,h,angle,fill,alpha=1){
 c.save();c.translate(x,y);c.rotate(angle);c.scale(w,h);c.globalAlpha*=alpha;
 c.fillStyle=fill;c.fill(paths254[name],'evenodd');c.restore();
}
// The original UVs faded into empty space at the ends of these meshes.
// Reconstruct that mask in normalised mesh coordinates, before the plane transform.
function ribbon254(name,x,y,w,h,angle,dark,light,alpha=1){
 const g=c.createLinearGradient(name==='stab'||name==='wind'?-1:0,0,1,0);
 g.addColorStop(0,dark+'00');g.addColorStop(.28,dark+'4c');
 g.addColorStop(.59,dark+'bb');g.addColorStop(.75,light);
 g.addColorStop(.94,light+'7c');g.addColorStop(1,light+'00');
 layer254(name,x,y,w,h,angle,g,alpha);
}
function flash254(a,t,theta,side){
 const h=a.hero,cue=native254.timing[h],u=(t*a.life-cue.delay)/cue.life;
 if(u<0||u>=1)return;
 const s=.62+u*.7;
 c.save();plane(a.x,a.z,3.05);c.rotate(theta);c.scale(s,s*side);c.globalAlpha*=1-u*u;
 if(h==='hellagur'){
  stamp251('helage_01',0,0,3.6,3.6,.48,.85);
  stamp251('helage_02',0,0,3.12,3.12,-.94,.98);
 }else if(h==='crownslayer'){
  stamp251('crosly_04',0,0,3.7,1.12,-.52,.98,[45,49,166,30]);
  stamp251('crosly_04',0,0,1.7,.62,.94,.88,[45,49,166,30]);
 }else if(h==='chongyue'){
  const spark=c.createRadialGradient(0,0,0,0,0,1.38);
  spark.addColorStop(0,'#fffce2');spark.addColorStop(.24,'#ffcd69ec');spark.addColorStop(1,'#d5680500');
  c.fillStyle=spark;c.beginPath();c.arc(0,0,1.4,0,Math.PI*2);c.fill();
  for(let i=0;i<5;i++){
   const angle=i*1.256+.26,dist=.62+u*1.03;
   stamp251('aglina_03',dist*Math.cos(angle),dist*Math.sin(angle),.92,.68,angle+u,.94);
  }
 }else{
  stamp251('star_02',0,0,3.8,3.8,.14,.98);
  layer254('close',1.6,0,3.2,.32,.12,'#fff0eb');
 }
 c.restore();inc(counts251,'contact254/'+h);
}
function arc254(part,r,half,v,shade,light){
 // Preserve the angular seam outside the visible portion of the swing.
 const turn=part==='knife'?2.36:0;
 c.save();c.rotate((v-.6)*.68);
 // Taper both ends to the outer edge instead of cutting a rectangular slice.
 const tipX=Math.cos(half)*r,tipY=Math.sin(half)*r;
 c.beginPath();c.arc(0,0,r,-half,half);
 c.bezierCurveTo(r*.83,tipY*.32,r*.53,-tipY*.36,tipX,-tipY);
 c.closePath();c.clip();
 const g=c.createLinearGradient(0,-r,0,r);
 g.addColorStop(0,shade+'00');g.addColorStop(.28,shade+'50');
 g.addColorStop(.61,light);g.addColorStop(.79,'#fff9ec');g.addColorStop(.91,light+'00');
 const fade=c.createRadialGradient(0,0,r*.48,0,0,r*1.01);
 fade.addColorStop(0,shade+'00');fade.addColorStop(.82,shade+'cf');fade.addColorStop(1,shade);
 layer254(part,0,0,r,r,turn,fade);
 c.save();c.scale(r,r);c.rotate(turn);c.clip(paths254[part],'evenodd');
 c.rotate(-turn);c.scale(1/r,1/r);
 c.beginPath();c.arc(0,0,r*.87,-half,half);stroke(r*.18,g);
 c.beginPath();c.arc(0,0,r*.953,-half*.72,half*.95);stroke(.095,'#fff7de');
 c.restore();c.restore();
}
function attack254(a,t,theta,len,side,v){
 const r=Math.min(Math.max(len,1.7),a.hero==='qiubai'?12:8);
 c.save();plane(a.ox,a.oz,3.12);c.rotate(theta);c.scale(1,side);
 if(a.hero==='hellagur'){
  arc254('edge',r,.87,v,'#612619',native254.parts.edge.tint);
  stamp251(side>0?'helage_01':'helage_02',r*.8,r*(v-.62)*.76,3.4,3.4,.36+v,.75);
 }else if(a.hero==='crownslayer'){
  const gold=native254.parts.knife.tint;
  if(side>0){
   arc254('knife',r,.69,v,'#45171a',gold);
  }else{
   const l=r*(.7+.3*v);
   c.save();c.rotate(-.065);
   ribbon254('stab',l*.54,0,l*.5,1.32,0,'#621719',gold,.88);
   stamp251('crosly_04',l*.55,0,l*1.12,1.45,0,.98,[45,49,166,30]);
   ribbon254('stab',l*.58,0,l*.44,.43,-.025,'#ff8157','#fff7cc');
   c.restore();
  }
  stamp251('crosly_10',r*.76,0,3.2,1.75,.45-v,.92,[0,70,121,58]);
 }else if(a.hero==='chongyue'){
  const l=r*(.53+.47*v),ink=native254.parts.ink.tint;
  ribbon254('wind',l*.51,0,l*.5,1.28,0,'#ad6408','#ffe6ab',.65);
  ribbon254('ink',0,.1,l,2.14,.036,ink,'#bc6c13');
  ribbon254('punch',0,.12,l,1.64,.036,'#ca7718','#fff3ce');
  c.save();c.scale(1,-1);
  ribbon254('ink',l*.08,.16,l*.92,2.2,.04,ink,ink,.77);
  ribbon254('punch',l*.12,.16,l*.86,1.3,.04,'#dc8623','#fff1c4',.96);
  c.restore();
  for(let i=0;i<4;i++)stamp251('aglina_03',l*(.53+.13*i),Math.sin(i*4+v)*1.12,.74,.53,v+i,.96);
 }else{
  const keys=native254.alpha;
  c.globalAlpha*=Math.min(1,t/keys[1][0],(1-t)/(1-keys[2][0]));
  if(len<=5){
   layer254('close',0,0,-r,r*.62,(t-.37)*.85,'#480e18');
   layer254('close',0,0,-r,r*.45,(t-.35)*.85,'#fff1e9');
  }else arc254('sword',r,.81,t,'#610a16','#ffe1da');
  stamp251('star_02',r*.9,r*(t-.48)*.76,1.86,1.86,t,.97);
 }
 c.restore();inc(counts251,'native254/'+a.hero);
}
