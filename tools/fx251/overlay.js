// Default costume emitters. Local X points toward the target. The effect clock
// follows the battle, and control, collision, sound and damage remain independent.
const pending251=new Set(),missing251=new Set(),fog251=new Set();
let counts251={},masked251=null;
const shapes251=Object.fromEntries(Object.entries(fxBank251.geometry).map(([name,loops])=>{
 const path=new Path2D();
 for(const loop of loops){
  path.moveTo(...loop[0]);for(let i=1;i<loop.length;i++)path.lineTo(...loop[i]);path.closePath();
 }
 return [name,path];
}));
function rate251(k,t){
 const v=fxBank251.curves[k],n=Math.min(1,Math.max(0,t))*(v.length-1),i=Math.min(v.length-2,Math.floor(n));
 return Math.min(1,Math.max(0,v[i]+(v[i+1]-v[i])*(n-i)));
}
function fogTile251(b){
 if(masked251)return masked251;
 const d=document.createElement('canvas');d.width=d.height=192;
 const g=d.getContext('2d'),m=g.createRadialGradient(96,96,0,96,96,96);
 m.addColorStop(0,'#fff');m.addColorStop(.55,'#ffffffa0');m.addColorStop(1,'#ffffff00');
 g.drawImage(b,0,0,192,192);g.globalCompositeOperation='multiply';g.fillStyle='#5b192e';g.fillRect(0,0,192,192);
 g.globalCompositeOperation='destination-in';g.fillStyle=m;g.fillRect(0,0,192,192);
 return masked251=d;
}
function stamp251(k,x,y,w,h,a=0,opacity=1,uv){
 let b=images.get(k);if(!b?.complete||!b.naturalWidth||w<=0||h<=0||opacity<=0)return;
 if(k==='crosly_09')b=fogTile251(b);
 c.save();c.translate(x,y);c.rotate(a);c.globalAlpha*=opacity;
 if(uv)c.drawImage(b,...uv,-w/2,-h/2,w,h);
 else c.drawImage(b,-w/2,-h/2,w,h);
 c.restore();inc(counts251,k);
}
function shape251(name,x,y,rx,ry,ang,fill,opacity=1){
 c.save();c.translate(x,y);c.rotate(ang);c.scale(rx,ry);c.globalAlpha*=opacity;
 c.fillStyle=fill;c.fill(shapes251[name],'evenodd');c.restore();
}
// Clip the actual mesh silhouette to the moving weapon sector. The narrow inset
// band gives the cutting edge a pale reflection without obscuring the operator.
function sweep251(name,r,half,phase,p,side=1){
 c.save();c.scale(1,side);c.rotate((phase-.62)*half*.84);
 c.beginPath();c.moveTo(0,0);c.arc(0,0,r+1,-half,half);c.closePath();c.clip();
 const g=c.createLinearGradient(0,-r,0,r);
 g.addColorStop(0,p[0]+'00');g.addColorStop(.32,p[0]+'65');g.addColorStop(.63,p[1]+'dc');g.addColorStop(.94,p[2]);g.addColorStop(1,p[1]+'11');
 c.beginPath();c.arc(0,0,r*.944,-half*.93,half*.98);stroke(.27,p[0]+'a6');
 shape251(name,0,0,r,r,PI/2,g);
 c.beginPath();c.arc(0,0,r*.976,-half*.8,half*.94);stroke(.11,p[2]);
 c.beginPath();c.arc(0,0,r*1.017,-half*.5,half*.96);stroke(.046,p[1]);
 c.restore();
}
function frost251(l,w,p){
 if(l<.01)return;
 stamp251('dilie_46',l*.5,0,l,w*1.65,0,.9,[0,80,512,98]);
 lance(l,w*.28,p);
 stamp251('dilie_46',l*.5,0,l,w,0,.88,[0,326,512,112]);
}
function debris251(r,v,n=5){
 for(let j=0;j<n;j++){
  const angle=j*2.4+.25,s=.46+.32*(j%3),d=r*(.32+.68*v)*(.78+.17*Math.cos(j*33));
  const x=Math.cos(angle)*d,y=Math.sin(angle)*d-3.5*v*(1-v);
  stamp251('chyue_05',x,y,s,s,angle+v*4,1-v*.45,[64*(j%2),64*((j>>1)%2),64,64]);
  stamp251('aglina_03',x*.64,y*.81,s*.85,s*.85,angle-v*5,.94);
 }
}
function smoke(r){
 if(!r||!onScreen(r.x,r.z))return;
 const key=r.x+','+r.z;if(fog251.has(key))return;fog251.add(key);
 const radius=r.r||12,spin=clock*.27;
 c.save();plane(r.x,r.z,.16);c.beginPath();c.arc(0,0,radius,0,TAU);c.clip();
 const g=c.createRadialGradient(0,0,0,0,0,radius);g.addColorStop(0,'#190e202e');g.addColorStop(.83,'#180c215d');g.addColorStop(1,'#39091822');
 c.fillStyle=g;c.fill();
 stamp251('crosly_09',0,0,radius*2,radius*2,-spin,.26);
 stamp251('crosly_06',0,0,radius*2,radius*2,spin,.48);
 for(let i=0;i<4;i++){
  const a=spin*1.8+i*PI/2;
  stamp251('crosly_11',radius*.68*Math.cos(a),radius*.68*Math.sin(a),radius*.9,radius*.65,a,.32);
  ring(radius-.12,styles.crownslayer,.165,a);
 }
 c.restore();
}
function knife251(l,a,v){
 stamp251('crosly_04',l*.5,0,l,2.6,0,.96,[0,128,256,128]);
 stamp251('crosly_07',l*.5,0,l,2.3,0,.94,[0,((a.id||0)%4)*64,256,64]);
 stamp251('crosly_04',l*.56,0,l*.92,1.9,0,.98,[0,0,256,128]);
 stamp251('crosly_10',l-.3,0,3.7,1.95,.35-v,.92,[0,70,121,58]);
}
function draw(a,t){
 const {x,z,ox,oz,action,key,hero:h}=a,p=styles[h];
 if(!onScreen(x,z)&&!onScreen(ox,oz))return;
 const theta=Math.atan2(z-oz,x-ox),len=Math.hypot(x-ox,z-oz),side=(a.index??a.id)%2?1:-1;
 const qb=h==='qiubai',hg=h==='hellagur',cy=h==='chongyue';
 const v=rate251(qb?'draw':hg?'edge':cy?'punch':'knife',t);
 inc(draws,key);c.save();c.globalAlpha=Math.min(1,(1-t)*2);
 if(action==='hit'){
  plane(x,z,3.12);c.rotate(theta-.46*side);burst(1.8,p,v,5);
  if(qb)stamp251('star_02',0,0,2.26,2.26,v,.78);
  else if(hg)stamp251(side>0?'helage_01':'helage_02',0,0,3.4,3.4,side*.36,.94);
  else if(cy){stamp251('char_chyue_huan',0,0,2.8,2.8,v*3);debris251(2,v,3)}
  else{c.translate(-1.55,0);knife251(3,a,v)}
 }else if(action==='attack'){
  const r=Math.max(1.6,Math.min(len,7.6));
  plane(ox,oz,3.1);c.rotate(theta);
  if(qb){
   sweep251('arc',r,.82,v,p,side);
   stamp251('star_02',r*Math.cos(v-.63),side*r*Math.sin(v-.63),1.8,1.8,v,.94);
  }else if(hg){
   sweep251('moon',r,.82,v,p,side);
   stamp251('helage_03',r*.59,0,r*1.36,3.2,side*(v-.77),.85);
   stamp251(side>0?'helage_02':'helage_01',r*.78,0,4.6,4.6,.68+side*(v-.61),.94);
  }else if(cy){
   const reach=r*(.5+.5*v);
   c.save();c.translate(reach*.54,0);shape251('shards',0,0,reach*.53,1.25,.015,p[0],.84);
   shape251('shards',.13,0,reach*.51,1.23,.015,p[3],.98);c.restore();
   c.translate(reach,0);shape251('shards',0,0,2.1,1.8,v*.35,p[3],.93);
   stamp251('char_chyue_huan',0,0,4,4,v*2,.98);debris251(2.6,v,4);
  }else{
   sweep251('cut',r,.66,v,p,side);c.rotate(side*(v-.74)*.42);knife251(r+.45,a,v);
  }
 }else if(qb){
  if(action==='sheath'){
   for(const [i,b] of a.slashes.entries()){
    blade(b,p,.5);const n=a.slashes[(i+1)%a.slashes.length];
    if(a.slashes.length>1&&Math.hypot(n.x-b.ex,n.z-b.ez)>.08)blade({x:b.ex,z:b.ez,ex:n.x,ez:n.z},p,.32);
   }
   plane(x,z,.26);burst(4,p,v);stamp251('star_02',0,0,4,4,v);
  }else if(a.slot===2){
   plane(x,z,.24);const r=action==='snow'?9:4,d=r*(.31+.69*v);
   burst(r,p,v,12);ring(d,p);
   for(let i=0;i<3;i++){
    c.rotate(TAU/3);c.save();c.rotate(v*1.75);sweep251('arc',d,1,v,p);
    stamp251('star_02',d,0,2.7,2.7,v,.94);c.restore();
   }
  }else{
   if(a.slot===1)projection('qiubai_01',ox,oz,8.5,.67,x<ox);
   plane(ox,oz,a.slot===0?1.4:.7);c.rotate(theta);
   const l=len*rate251('thrust',.16+t*2.5);
   frost251(l,2.36,p);stamp251('star_02',l,0,3.1,3.1,v);
  }
 }else if(hg){
  plane(ox,oz,a.slot===1?.58:1.61);c.rotate(theta);
  if(a.slot===1){
   const f=rate251('parry',t);ring(3*f,p);c.rotate(rate251('guard',t)*2.6);
   for(const k of ['helage_01','helage_02']){
    c.rotate(PI);stamp251(k,2.35,0,4.5,4.5,2.1,.94);sweep251('moon',3.15,.94,f,p);
   }
   if(action==='block')burst(5,p,f,11);
  }else if(a.slot===2&&action==='cast'){
   const f=rate251('full',t);stamp251('helage_03',len/2,0,len,2,0,.92);
   stamp251('helage_01',1+f,0,5,5,.68+1.1*(1-f),.91);ring(2.6*(1-f)+.3,p);
  }else{
   const dash=a.slot===0,progress=dash?Math.min(1,t*a.life/Math.max(.1,a.duration||.47)):Math.min(1,3*v);
   const l=Math.max(.2,len*progress);
   stamp251('helage_03',l*.5,0,l,4,0,.96);
   c.translate(Math.max(0,l-2.35),0);
   sweep251('moon',Math.min(l,2.35),1.04,v,p,side);
   stamp251(side>0?'helage_02':'helage_01',1.36,0,6,6,.68+side*(v-.61),.98);
  }
 }else if(cy){
  const hit=action==='drop'||action==='slam',end=action==='finish',fist=a.slot===0;
  if(!hit)projection(['chyue_01','chyue_02','chyue_03','chyue_03'][a.slot],ox,oz,a.slot===2?10:8,.58,x<ox);
  if(hit){
   const f=rate251('slam',t);plane(x,z,.24);ring(4*f,p);
   shape251('shards',0,0,5*f,5*f,.4,p[3],.9);debris251(5.4,f,8);
   stamp251('char_chyue_huan',0,0,8*f,8*f,f*2,.96);
  }else{
   plane(ox,oz,2.38);c.rotate(fist?Math.atan2(a.dz,a.dx):theta);
   if(fist||a.slot===2){
    const w=fist?3:len,f=rate251('power',t);
    if(fist)c.translate(len,0);
    lance(w,.55,p);c.translate(w*f,0);debris251(2.65,f);
    stamp251('char_chyue_huan',0,0,4.9,4.9,3*f,.94);
   }else if(a.slot===1||end){
    const r=end?8:a.r||7,arc=end?PI/4:PI*55/180,f=rate251('lift',t);
    c.beginPath();c.moveTo(0,0);c.arc(0,0,r,-arc,arc);c.closePath();c.clip();
    const rad=r*(.32+.68*f);
    c.beginPath();c.arc(0,0,rad-.1,-arc,arc);stroke(.47,'#51240acc');stroke(.23,'#ffa934');stroke(.098,'#fff7d8');
    shape251('shards',0,0,r*f,r*f,.23,p[3],.92);debris251(r,f,9);
    stamp251('char_chyue_huan',0,0,2*r*f,2*r*f,f*1.5,.95);
    ring(rad*.89,p,arc/PI,-arc);
   }else{
    const f=rate251('charge',t);shape251('seal',0,0,2.65,2.65,PI*.25+f,p[3],.96);
    stamp251('char_chyue_huan',0,0,7,7,f*3,.98);
   }
  }
 }else{
  if(action==='smoke'||action==='land'||action==='explode'||a.slot===2){
   const land=action==='land',out=action==='explode',r=land?4.5:12,f=rate251(out?'detonate':'veil',t),d=r*(.24+.76*(out?1-f:v));
   plane(x,z,.15);
   stamp251('crosly_09',0,0,d*2,d*2,-f,land?.55:.13);
   shape251('ring',0,0,d,d,f,p[1],.22);ring(d-.06,p);
   stamp251('crosly_06',0,0,d*2,d*2, -f*1.4,land?.82:out?.48:.22);
   if(out||land)for(let i=0;i<(land?4:8);i++){
    c.rotate(land?PI/2:PI/4);stamp251('crosly_05',d*.77,0,1.8,4,PI/2,.91);
   }
  }else if(a.slot===0&&action==='cast'){
   projection('crosly_01',ox,oz,8,.65,false);
   plane(ox,oz,.25);stamp251('crosly_11',0,0,8,6,t*1.2,.94);ring(2.8*v,p);
  }else{
   const f=rate251('blades',t);
   projection(a.slot===1?'crosly_02':'crosly_03',ox,oz,8,.58,x<ox);
   plane(ox,oz,1.6);c.rotate(theta);knife251(len,a,v);
   if(a.slot===1)stamp251('crosly_05',len*v,0,2,4,-PI*.5,.98);
   else stamp251('crosly_11',len*f,0,3.7,5.5,PI/2,.65);
  }
 }
 c.restore();
}
