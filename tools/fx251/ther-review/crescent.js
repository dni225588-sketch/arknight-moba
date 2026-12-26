// FX251-05 01 study. World swing follows the F_Sword attachment sampled from Match.attack.
// Primary palette sampled from blade250.paint. Secondary gradient stops from the local q-wave atlas.
function drawCrescent251(c,frame,scene){
 const t=frame-scene.impact;
 if(t< -8||t>25)return;
 const clamp=x=>Math.min(1,Math.max(0,x)),ease=x=>1-(1-clamp(x))**3;
 const fade=(p,q)=>1-clamp((t-p)/(q-p)),up=(p,q)=>clamp((t-p)/(q-p));
 const {cos,sin,PI}=Math,rnd=i=>(Math.sin(13.127*i+72.77)*4237.1311%1+1)%1;
 const mark=scene.frames[frame],h=mark.hilt,b=mark.tip,X=scene.goal[0]-9,Y=scene.goal[1]-43;
 const ink='#370a19',red='#ff254e',white='#fff3cf';
 const stroke=(p,color,w=1,a=1)=>{
  if(w<=0||a<=0)return;
  c.beginPath();p.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));
  c.lineWidth=w;c.strokeStyle=color;c.globalAlpha=clamp(a);c.stroke();
 };
 function polygon(p,color,a){
  if(a<=0)return;c.beginPath();p.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));
  c.closePath();c.fillStyle=color;c.globalAlpha=clamp(a);c.fill();
 }
 function aura(x,y,r,color,a,sy=1,angle=0){
  if(a<=0||r<=0)return;c.save();c.translate(x,y);c.rotate(angle);c.scale(1,sy);
  const g=c.createRadialGradient(0,0,0,0,0,r);
  g.addColorStop(0,color);g.addColorStop(.2,color+'a8');g.addColorStop(.55,color+'40');g.addColorStop(1,color+'00');
  c.globalAlpha=clamp(a);c.fillStyle=g;c.fillRect(-r,-r,2*r,2*r);c.restore();
 }
 function glint(x,y,r,angle,a){
  if(a<=0||r<=0)return;
  aura(x,y,r*.62,red,.84*a);aura(x,y,r*.86,'#ffe3ea',.75*a,.075,angle);
  for(let j=0;j<4;j++){
   const d=angle+j*PI/2,dx=cos(d),dy=sin(d),w=(j%2?.045:.071)*r,len=r*(j%2?.47:1);
   const tend=[[x-dy*w,y+dx*w],[x+dx*len,y+dy*len],[x+dy*w,y-dx*w]];
   polygon(tend,white,a*.96);
  }
  aura(x,y,r*.26,'#ffffff',a*1.7);
 }
 c.save();c.lineJoin='round';c.lineCap='round';c.beginPath();c.rect(0,95,480,193);c.clip();
 if(t<1){
  const a=up(-8,-3)*fade(-1,1);
  let tip=[b[0]-.075*(b[0]-h[0]),b[1]-.075*(b[1]-h[1])];
  const mid=[h[0]+(tip[0]-h[0])*.18,h[1]+(tip[1]-h[1])*.18];
  const g=c.createLinearGradient(...mid,...tip);
  g.addColorStop(0,'#7e002900');g.addColorStop(.37,red);g.addColorStop(1,'#ffffff');
  stroke([mid,tip],g,2.7,a*.7);stroke([mid,tip],g,.8,a);
  if(t<0)glint(tip[0],tip[1],14*a,-.25,a*.94);
 }
 // One continuous cutting edge. The broad interior falls off into a translucent veil.
 const early=clamp((t+3)/3),F=early*fade(4,16);
 const head=t<0?.105+early*.29:.46+.54*ease(t/4.25);
 const tail=ease((t-3)/16)*.92;
 const curve=(v)=>{
  const q=1-v;
  const x=207*q*q*q+3*383*v*q*q+3*451*v*v*q+120*v*v*v;
  const y=102*q*q*q+3*104*v*q*q+3*242*v*v*q+249*v*v*v;
  const dx=3*176*q*q+6*68*q*v-3*331*v*v;
  const dy=3*2*q*q+6*138*q*v+3*7*v*v;
  const inv=1/Math.hypot(dx,dy);
  return [x,y,-dy*inv,dx*inv];
 };
 function strip(offset,w,color,a,start=0,end=1,power=.8,swell=.0,seed=0){
  if(a<=0||start>=end||tail>=head||w<=0)return;
  const high=[],low=[];
  for(let i=0;i<=84;i++){
   const k=i/84,u=start+(end-start)*k,v=tail+(head-tail)*u;
   const [x,y,nx,ny]=curve(v);
   const taper=Math.pow(Math.max(0,sin(PI*u)),.71),local=Math.pow(Math.max(0,sin(PI*k)),power);
   const width=local*w*F*(.75+.3*cos((v-.46)*PI*2));
   const d=(offset+Math.sin(PI*k)*swell+seed*(sin(61*v+t*.5)+.5*sin(175*v-t*.4)))*taper*F;
   high.push([x+nx*(d+width),y+ny*(d+width)]);
   low.push([x+nx*d,y+ny*d]);
  }
  polygon(high.concat(low.reverse()),color,a*F);
 }
 if(t>=-3&&F>0){
  const body=c.createLinearGradient(200,96,255,244);
  body.addColorStop(0,'#4a0015');body.addColorStop(.32,ink);body.addColorStop(.65,'#760011');body.addColorStop(1,'#360111');
  // Dark, feathered trailing falloff. No solid outline on the inner boundary.
  for(let j=0;j<12;j++)strip(7,35-j*2.1,body,.049+.009*j,.01,.997,.82,0,.75);
  strip(6,15,'#7b000a',.52,.015,.992,.85);
  strip(2.4,13,'#b80009',.88);
  strip(1.4,9.5,'#ca002d',.9);
  strip(1,6.1,red,.93);
  strip(2.4,2.1,'#e80055',.97,.035,.971);
  strip(-1,6.5,'#ff89cc',.38);
  strip(-2.2,2.3,'#ff9bff',.72,.04,.91);
  strip(-1.2,2.8,white,.97);
  strip(-.64,1.4,'#ffffff',1,.014,.964,.5);
  strip(.86,.65,'#ffffff',.89,.2,.68,.42);
  // Quill marks and fine moving filaments on the inner face, not a second broad moon.
  for(let j=0;j<23;j++){
   const v=.025+.75*rnd(j+2)+t*.0018;
   strip(8+20*rnd(j+51),.31+rnd(j+33)*.83,j%3===0?ink:j%3===1?red:'#ffc3c6',.19+rnd(j)*.33,
      v,Math.min(.999,v+.04+.14*rnd(j+33)),.72,2.7*sin(j),.11);
  }
  strip(18,2.1,red,.79,.25,.975,.93,8);
  strip(18,.76,'#ffebe3',.82,.41,.955,.84,8);
  strip(20,1.23,'#a9001e',.89,.02,.33,.9,.83);
  strip(-5,.91,'#fff0ef',.82,.16,.76,.64,-1.1);
  // A short white edge glints over the actual contact and travels with the blade.
  const s=clamp(.25+.052*t);
  strip(-1.4,2.76,'#ffffff',1,s*.66,Math.min(1,s+.31),.86);
  if(t>=0){const [x,y]=curve(tail+(head-tail)*(.25+.58*ease(t/8)));
   aura(x,y,22,'#ff366a',F*.49);aura(x,y,9,'#fff2eb',.8*F);
  }
 }
 if(t>=0){
  const a=fade(2,13);
  aura(X,Y,47,'#bf0024',.54*a,.6,-.58);
  // Directional fragments follow the sword instead of a radial cartoon burst.
  for(let i=0;i<27;i++){
   const d=clamp((t-rnd(i+110)*2)/(10+13*rnd(i+7)));if(d===0||d===1)continue;
   const dir=(i%3===0?2.85:-.18)+(rnd(i+16)-.5)*2.24;
   const len=ease(d)*(22+61*rnd(i+35)),x=X+cos(dir)*len,y=Y+.71*sin(dir)*len+15*d*d;
   const long=(1-d)*(3+19*rnd(i+91)),dx=long*cos(dir),dy=long*sin(dir)*.7,w=.65+rnd(i)*1.05;
   const q=[[x+dx,y+dy],[x+dy*w/long,y-dx*w/long],[x-dx*.42,y-dy*.42],[x-dy*w/long,y+dx*w/long]];
   polygon(q,i%3?red:ink,1-d*d);stroke([[x-dx*.4,y-dy*.4],[x+dx*.84,y+dy*.84]],i%2?white:'#ffb3b9',.72,1-d);
   if(i%3===1)aura(x,y,4,red,.48*(1-d));
  }
  glint(X,Y,42*fade(1,12),-.54+.006*t,a);
 }
 c.restore();
}
