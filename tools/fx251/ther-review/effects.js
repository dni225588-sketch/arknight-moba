// FX251-05 / Canvas study over matched in-game Attack poses.
// All screen-space values are at the native 480 x 288 capture resolution.
function paint251(ctx,variant,frame,data){
 const {frames,impact,origin,goal}=data,t=frame-impact;
 if(t< -9||t>34)return;
 const c=ctx,max=Math.max,min=Math.min,cos=Math.cos,sin=Math.sin,pow=Math.pow,PI=Math.PI;
 const clip=v=>max(0,min(1,v)),ease=v=>1-pow(1-clip(v),3),out=(a,b)=>1-clip((t-a)/(b-a));
 const sample=n=>frames[min(frames.length-1,max(0,n))];
 const rand=n=>Math.abs(Math.sin(57.133*n+variant*9.53)*32749.137)%1;
 const palettes=[
 ['#26091c','#840029','#ff183e','#ffae81','#fffee1'],
 ['#1f1221','#4e1b28','#e42119','#ff752d','#ffebbb'],
 ['#332118','#916334','#ffe277','#fff4c3','#fffffc'],
 ['#150926','#351259','#8651ed','#e0a9ff','#fff6ff'],
 ['#1e0813','#781c01','#ff4f09','#ffb638','#fff9d4']];
 const [ink,deep,edge,light,hot]=palettes[variant];
 const x=goal[0]-9,y=goal[1]-43;
 const pos=sample(frame),anchor=pos.hilt,tip=pos.tip;
 function fix(v){return Number(v.toFixed(3))}
 function path(points,close=false){
   c.beginPath();for(let i=0;i<points.length;i++)c[i?'lineTo':'moveTo'](points[i][0],points[i][1]);if(close)c.closePath();
 }
 function line(points,col,w=1,a=1){
  if(points.length<2||a<=0)return;path(points);c.globalAlpha=clip(a);c.lineWidth=w;c.strokeStyle=col;c.stroke();
 }
 function fill(points,col,a=1){
  if(points.length<3||a<=0)return;path(points,true);c.fillStyle=col;c.globalAlpha=clip(a);c.fill();
 }
 function glow(px,py,r,col,a=1,ys=1){
  if(r<=0||a<=0)return;c.save();c.translate(px,py);c.scale(1,ys);
  const g=c.createRadialGradient(0,0,0,0,0,r);g.addColorStop(0,col);g.addColorStop(.34,col+'9c');g.addColorStop(1,col+'00');
  c.globalAlpha=clip(a);c.fillStyle=g;c.fillRect(-r,-r,2*r,2*r);c.restore();
 }
 function ray(px,py,angle,len,width,col,a=1,cut=.24){
  const dx=cos(angle),dy=sin(angle),u=px+len*cut*dx,v=py+len*cut*dy;
  fill([[px,py],[u+dy*width,v-dx*width],[px+len*dx,py+len*dy],[u-dy*width,v+dx*width]],col,a);
 }
 function star(px,py,angle,r,col,a=1){
  for(let j=0;j<4;j++){
   const b=angle+j*PI/2,sz=r*(j%2?.57:1);
   ray(px,py,b,sz,sz*.094,col,a,.11);ray(px,py,b,sz*.91,sz*.045,hot,a,.09)
  }
  glow(px,py,r*.33,hot,.91*a);
 }
 function ribbon(p,width,col,a,start=0,end=1){
  if(end<=start||a<=0)return;
  const at=u=>{let v=1-u;return [0,1].map(j=>v*v*v*p[0][j]+3*u*v*v*p[1][j]+3*u*u*v*p[2][j]+u*u*u*p[3][j])};
  const L=[],R=[];for(let i=0;i<=56;i++){
    const s=i/56,u=start+(end-start)*s,[x,y]=at(u),A=at(u-.0001),B=at(u+.0001);
    const dx=B[0]-A[0],dy=B[1]-A[1],n=Math.hypot(dx,dy)||1;
    const w=width*pow(sin(PI*s),.71)*(.68+.58*s)*.5;
    L.push([x-dy*w/n,y+dx*w/n]);R.push([x+dy*w/n,y-dx*w/n]);
  }fill(L.concat(R.reverse()),col,a)
 }
 function sparks(count,spread,life,offset,dir=0,h=1){
   for(let j=0;j<count;j++){
    const phase=t-(j%5)*.35,d=phase/(life*(.6+rand(j+5)*.57));
    if(d<0||d>=1)continue;
    const a=dir+(rand(j+21)-.5)*spread,dist=offset+ease(d)*(21+rand(j+137)*72);
    const px=x+cos(a)*dist,py=y+sin(a)*dist*h+14*d*d;
    const len=(1-d)*(5+rand(j*53+61)*26),w=1+rand(j*7+43)*1.8;
    ray(px,py,a,len,w,ink,1-d,.32);ray(px,py,a,len*.85,w*.63,light,(1-d)*1.7,.3);
    if(j%3===0)glow(px,py,5,edge,(1-d)*.8);
   }
 }
 c.save();c.lineJoin='round';c.lineCap='round';
 // Keep the uncluttered HP/level readout in the actual game footage.
 c.beginPath();c.rect(0,93,480,195);c.clip();
 // The reflection runs along the actual F_Sword attachment from hilt to tip.
 if(t>=-9&&t<=6){
  const a=clip((t+9)/6)*out(0,6),mid=[anchor[0]+(tip[0]-anchor[0])*.4,anchor[1]+(tip[1]-anchor[1])*.4];
  line([anchor,tip],deep,5,a*.6);line([mid,tip],edge,3,a);line([mid,tip],hot,.9,a);
  for(let k=1;k<4;k++){
   const p=sample(frame-k);
   if(t>=-4)line([p.hilt,p.tip],edge,1.2,a*.29/k)
  }
  if(t<0)star(tip[0],tip[1],-.21+(t+4)*.21,15*a,light,a)
 }
 const u=clip((t+2)/5),go=clip((t+1)/3),tail=ease((t-3)/15),f=out(3,17),g=out(6,23);
 if(t>=-3&&variant===0){
  // Outer vermilion cut, a second interior edge and long return filaments.
  const a=clip((t+3)/3)*f,p=[[207,101],[368,111],[421,240],[128,247]];
  const k=clip(.16+.86*u);
  ribbon(p,41*f+1,ink,a*.95,tail*.9,k);
  ribbon([[208,101],[372,113],[427,247],[122,246]],30*f,deep,a,tail,k);
  ribbon([[208,100],[378,101],[443,242],[128,248]],13*f,edge,a,tail,k);
  ribbon([[204,99],[381,100],[446,243],[124,248]],3.4*f,hot,a,tail,k);
  ribbon([[256,136],[342,151],[369,229],[173,238]],4*f,edge,a,tail*.8,k);
  ribbon([[270,107],[402,130],[415,230],[228,253]],2*f,light,a*.92,tail*.8,k);
  if(t>=0){sparks(19,4.7,19,8,.32,.63);star(x,y,.19,55*out(2,12),light,f)}
 }
 if(t>=-2&&variant===1){
  // Straight weighted descending wedge; a ring travels over the pavement.
  const a=clip((t+2)/2)*out(3,12),p=ease((t+2)/5);
  const mx=234+142*p,my=113+119*p;
  fill([[231,112],[mx-14,my-36],[mx+13,my+6],[mx-30,my-1],[mx-25,my+11],[254,164]],ink,a);
  ray(232,113,.7,201*p,14*f,deep,a,.79);
  ray(238,116,.72,201*p,6*f,edge,a,.75);
  ray(232,113,.72,203*p,1.6*f,hot,a,.74);
  if(t>=0){
   const land=ease(t/9),b=out(10,27),cx=x+11,cy=y+39;
   glow(cx,cy,114*land,deep,.64*b,.28);
   for(let j=0;j<10;j++){
    let p=[[cx,cy]],a=j*PI/5;
    for(let k=1;k<5;k++)p.push([cx+cos(a)*k*24*land+rand(j*7+k)*16,cy+sin(a)*k*8*land+rand(j*9+k)*6]);
    line(p,ink,3*b,b);line(p,edge,b,.95*b);
   }
   for(let j=0;j<22;j++){
    const l=t/(15+rand(j)*10);if(l>=1)continue;
    const dx=(rand(j+11)-.47)*174,dy=-(12+rand(j*19)*69)*4*l*(1-l),v=2+rand(j+99)*9;
    const px=cx+dx*ease(l),py=cy+dy+13*l;
    fill([[px-v,py-1],[px+v*.4,py-v],[px+v,py+v*.39],[px,py+v*.76]],ink,1-l*l);
    fill([[px-v,py-1],[px+v*.4,py-v],[px+v*.16,py]],j%4===0?light:edge,1-l*l);
   }
   for(let j=0;j<8;j++){
    const d=-1.54+(j-4)*.32,r=(30+rand(j*31)*66)*out(4,18);
    ray(cx,cy,d,r,8*f,ink,f);ray(cx,cy,d,r*.78,4*f,edge,f);ray(cx,cy,d,r*.7,1.4*f,light,f);
   }
   star(x+4,y+10,.68,50*out(1,8),edge,a);sparks(14,2.4,24,4,-1.41);
  }
 }
 if(t>=-2&&variant===2){
  // A fine double gilded stroke, radiating feather fragments and bright cross.
  const a=clip((t+2)/2)*f,far=clip((t+2)/4);
  ribbon([[213,101],[305,134],[301,227],[208,241]],9*f,deep,a,tail,far);
  ribbon([[213,101],[310,136],[306,231],[208,241]],5.3*f,hot,a,tail,far);
  if(t>=0){
   const b=out(5,19),s=1+ease(t/8)*.22;
   glow(x,y,62,deep,b*.7);glow(x,y,50,edge,b*.85);
   for(const sign of [-1,1]){
    for(let j=0;j<4;j++){
     const u=(j+1)*.125+t*.007,dx=sign*(11+6*j)*s,dy=(j-1)*5;
     const p=[[x+dx,y+dy],[x+dx+sign*9,y+dy-5],[x+sign*(46+j*14)*s,y-11-j*9],[x+sign*(63+j*13)*s,y-49-j*6]];
     const sweep=clip((t+3-j*.4)/6);
     ribbon(p,(12-j*1.5)*b,ink,b,tail*.74,sweep);
     ribbon(p,(8-j*1.3)*b,edge,b,tail*.74,sweep);
     ribbon(p,2*b,hot,b,tail*.74,sweep);
    }
    ray(x,y,sign*PI/2+.19,84*s,10*f,deep,f);ray(x,y,sign*PI/2+.19,82*s,6*f,edge,f);ray(x,y,sign*PI/2+.19,82*s,2*f,hot,f);
   }
   star(x,y,-.17,87*out(3,15),edge,b);star(x,y,.64,41*out(3,15),light,b);
   sparks(19,PI*2,24,20,-.82,.79);
  }
 }
 if(t>=-3&&variant===3){
  // Offset three moving edges by one frame each. The parallel cuts have distinct tips.
  for(let j=0;j<3;j++){
   const d=t+3-j*1.35,p=clip(d/5),q=ease((d-7)/13),a=clip(d/1.4)*clip((20-d)/10);
   const curve=[[170+j*21,97+j*5],[259+j*22,103+j*4],[279+j*33,184],[220+j*43,259-j*6]];
   ribbon(curve,23-3*j,ink,.93*a,q,p);
   ribbon(curve,12-j,deep,a,q,p);
   const shifted=curve.map(([u,v],k)=>[u+((k===1||k===2)?11:3),v]);
   ribbon(shifted,8-j,edge,a,q,p);ribbon(shifted,2,hot,a,q,p);
  }
  if(t>=0){
   glow(x,y,31,edge,f*.68);
   for(let j=0;j<10;j++){
    const d=t/(16+j*.9);if(d>=1)continue;
    const px=x+(-43+rand(j+310)*123)*ease(d),py=y+30-(10+rand(j*38)*103)*ease(d);
    ray(px,py,-1.05,(1-d)*22,3.9,ink,1-d);ray(px,py,-1.05,(1-d)*18,1.76,light,1-d);
   }
   star(x,y,-.54,53*out(1,11),edge,f);
  }
 }
 if(t>=-2&&variant===4){
  // Expanding horizontal seal, black thorns and fading ember spray.
  const a=clip((t+2)/2)*out(6,22),p=clip((t+2)/5),b=out(7,26);
  ribbon([[224,135],[337,135],[386,212],[180,219]],17*f,ink,a,tail,p);
  ribbon([[224,132],[338,133],[391,213],[179,218]],6*f,edge,a,tail,p);
  if(t>=0){
   const s=ease((t+1)/7),r=16+56*s;
   glow(x,y+10,97*s,deep,.75*a,.59);
   for(let j=0;j<2;j++){
    const pts=[];
    for(let n=0;n<=64;n++){
     const h=PI*n/32+t*.13+j*PI;
     pts.push([x+cos(h)*(r+j*17),y+17+sin(h)*r*.27+cos(h)*(j?11:-9)])
    }
    line(pts,ink,4.3*b,b);line(pts,edge,2*b,b);line(pts,hot,.75*b,b);
   }
   for(let j=-2;j<=2;j++){
    const phase=ease((t+1-Math.abs(j)*.6)/6),h=(j===0?80:Math.abs(j)===2?72:51)*phase*(1-ease((t-8)/17)*.6);
    const dx=x+j*17*s,dy=y+21-Math.abs(j)*2,ang=-PI/2+j*.33;
    ray(dx,dy,ang,h,13*s,ink,b,.28);ray(dx,dy,ang,h*.97,8*s,edge,b,.3);ray(dx,dy,ang,h*.74,4*s,deep,b,.3);
    star(dx+cos(ang)*h,dy+sin(ang)*h,0,6*s,light,b);
   }
   for(let j=0;j<26;j++){
    const u=t/(20+rand(j)*13);if(u>=1)continue;
    const px=x+((rand(1.33*j)-.48)*116)*ease(u),py=y+15-(26+rand(39*j)*90)*ease(u);
    ray(px,py,-PI/2+.4*cos(j),5+rand(j*16)*9,2.1,j%2?ink:edge,1-u);
   }
   star(x,y+9,.14,51*out(3,13),light,f);
  }
 }
 c.restore();
}
