// MAP-216 · Basilica above the two spring terraces. All masonry sits beyond
// the playable stone deck. The inlaid rings by the cores are flush with it.
function lateranoSanctum216(root) {
  if (root.userData.lateranoSanctum216) return root.userData.lateranoSanctum216;
  const batch=arenaBatch161(),palette=new Map(),tau=Math.PI*2;
  const report={basilicas:0,arcades:0,cupolas:0,halos:0,triangles:0,drawCalls:0,decorativeOnly:true};
  const milk='#c5c3b6',white='#d7d1bc',cool='#929fa3',steel='#667783',shale='#454f62';
  const lead='#344454',shadow='#253445',gold='#bf944f',brass='#81623f',gilt='#e6c583';
  const azure='#427380',verdigris='#528794',dome='#31586b',glass='#638b98';
  const {sin,cos,sqrt}=Math;
  function rgb(c) {
    if(!palette.has(c))palette.set(c,arenaColor161(c));
    return palette.get(c);
  }
  let P;
  const tri=(a,b,c,paint)=>batch.tri(a,b,c,rgb(paint));
  const quad=(a,b,c,d,paint)=>{tri(a,b,c,paint);tri(a,c,d,paint);};
  function block(x,z,width,depth,base,top,color,lid=color) {
    const l=x-width/2,r=x+width/2,f=z+depth/2,b=z-depth/2;
    const corners=y=>[P(l,y,b),P(l,y,f),P(r,y,f),P(r,y,b)];
    const a=corners(base),t=corners(top);
    quad(...t,lid);
    for(let i=0;i<4;i++){const j=(i+1)%4;quad(a[i],a[j],t[j],t[i],color);}
  }
  function spin(x,z,profile,n=12,phase=Math.PI/n) {
    const ring=(y,r)=>Array.from({length:n},(_,i)=>P(x+cos(phase+i*tau/n)*r,y,z+sin(phase+i*tau/n)*r));
    let low=ring(profile[0][0],profile[0][1]);
    for(let j=1;j<profile.length;j++){
      const [y,r,c]=profile[j],high=ring(y,r);
      for(let i=0;i<n;i++){
        const k=(i+1)%n;
        const paint=Array.isArray(c)?c[i%c.length]:c;
        if(!r)tri(low[i],low[k],high[i],paint);
        else quad(low[i],low[k],high[k],high[i],paint);
      }
      low=high;
    }
  }
  function medallion(x,z,y,r,inside,paint,n=40) {
    const at=(i,d)=>P(x+sin(i*tau/n)*d,y,z+cos(i*tau/n)*d);
    for(let i=0;i<n;i++)quad(at(i,inside),at(i,r),at(i+1,r),at(i+1,inside),paint);
  }
  function aperture(x,z,y,r,h,paint,frame,depth) {
    // Slender pointed arch, inset above a narrow sill.
    const back=z-depth;
    for(const dir of [-1,1]){
      const at=(q,l,d)=>P(x+dir*r*q,y+h*l,d);
      const edge=[[1,0],[1,.62],[.89,.75],[.61,.87],[0,1]];
      for(let j=0;j<4;j++){
        const [a,b]=edge[j],[c,d]=edge[j+1];
        const u=at(a,b,z),v=at(c,d,z);
        quad(u,v,at(c,d,back),at(a,b,back),frame);
        quad(u,v,at(c*.79,d*.92,z+.023),at(a*.79,b*.92,z+.023),frame);
        quad(at(a*.79,b*.92,z+.023),at(c*.79,d*.92,z+.023),at(0,d*.92,z+.023),at(0,b*.92,z+.023),paint);
      }
    }
    block(x,z+.055,.07,.05,y,y+.793*h,brass);
  }
  function arcade(x,z,width,h,accent){
    const hw=width/2,rad=hw-.52,spring=h-rad-.68;
    const v=(a,r,d)=>P(x+cos(a)*r,spring+sin(a)*r,z+d);
    for(let i=0;i<10;i++) {
      const a=i*Math.PI/10,b=(i+1)*Math.PI/10;
      for(const d of [-.41,.41]) {
        quad(v(a,rad,d),v(b,rad,d),v(b,rad+.38,d),v(a,rad+.38,d),i%2?milk:white);
        quad(v(a,rad+.38,d),v(b,rad+.38,d),P(x+cos(b)*(rad+.38),h,z+d),
          P(x+cos(a)*(rad+.38),h,z+d),cool);
      }
      quad(v(a,rad,-.41),v(a,rad,.41),v(b,rad,.41),v(b,rad,-.41),steel);
    }
    for(const d of [-1,1]){
      const side=x+d*(rad+.21);
      block(side,z,.49,.84,.22,spring+.14,milk);
      block(side,z,.64,.985,spring-.17,spring+.06,white);
      block(side,z,.61,.92,.29,.75,cool);
    }
    block(x,z,width,.98,h-.03,h+.22,milk);
    block(x,z+.501,width,.06,h-.08,h,brass);
    block(x,z+.06,.40,.96,h-.89,h+.14,accent);
    report.arcades++;
  }
  function lantern(x,z,y,size,accent){
    const tiers=[[0,.95],[.16,1,brass],[.32,.84,white],[.49,.73,steel],
      [1.77,.70,[milk,accent]],[1.96,.86,gold],[2.12,.88,white],[2.21,.67,lead],
      [2.83,.48,verdigris],[3.78,.125,gold],[4.08,.013,gilt]];
    spin(x,z,tiers.map(([h,r,c])=>[y+h*size,r*size,c]),8);
  }
  function cupola(x,z,y,r,accent,hero=false){
    const n=hero?24:12;
    const shell=[[0,1],[.07,1.025,cool],[.12,1.04,white],[.15,.935,brass],
      [.49,.935,[milk,cool]],[.51,.985,gold],[.55,1,milk],[.595,.945,steel],
      [.63,.956,gold],[.68,.934,lead],[.87,.904,[dome,azure]],[1.10,.812,[azure,verdigris]],
      [1.32,.645,[azure,verdigris]],[1.49,.424,[verdigris,azure]],[1.55,.19,[azure,dome]],
      [1.60,.176,gold],[1.61,0,brass]];
    const s=(i,dr=0,dy=0)=>[y+r*(shell[i][0]+dy),r*(shell[i][1]+dr)];
    spin(x,z,shell.map(([h,w,c])=>[y+r*h,r*w,c]),n,0);
    for(let j=0;j<n;j++){
      const a=(j+.5)*tau/n,at=(angle,w,h)=>P(x+cos(angle)*r*w,y+h*r,z+sin(angle)*r*w);
      const arc=(lo,hi,c,off,span)=>quad(at(a-span,off,lo),at(a+span,off,lo),at(a+span,off,hi),at(a-span,off,hi),c);
      arc(.197,.407,shadow,.938,.176*tau/n);
      arc(.22,.392,j%4===0?accent:glass,.942,.114*tau/n);
      tri(at(a-.176*tau/n,.938,.407),at(a+.176*tau/n,.938,.407),at(a,.94,.461),shadow);
      if(j%2===0||!hero){
        const rib=(k,side)=>{
          const [h,w]=s(k,.007,.004);
          const t=j*tau/n;
          return P(x+cos(t)*w+side*r*.010*sin(t),h,z+sin(t)*w-side*r*.010*cos(t));
        };
        for(let k=9;k<14;k++)quad(rib(k,-1),rib(k+1,-1),rib(k+1,1),rib(k,1),k<11?brass:gold);
      }
    }
    lantern(x,z,y+r*1.60,r*.171,accent);report.cupolas++;
    if(hero){
      const h=y+2.00*r;
      spin(x,z,[[h-.105,r*.545],[h+.10,r*.545,brass],[h+.115,r*.502,gilt],[h-.105,r*.502,gold]],48);
      medallion(x,z,h+.008,r*.625,r*.612,gold,48);
      for(let i=0;i<8;i++){
        const a=i*tau/8,pt=(d,b)=>P(x+r*(d*cos(a)-b*sin(a)),h+.14,z+r*(d*sin(a)+b*cos(a)));
        quad(pt(.474,0),pt(.534,.03),pt(i%2?.603:.69,0),pt(.534,-.03),gilt);
      }
      report.halos++;
    }
  }
  function basilica(sign,accent,light) {
    const c=153.5,d=Math.SQRT1_2;
    // u runs along the facade and v points diagonally toward the nexus.
    P=(u,h,v)=>[sign*(c+(u-v)*d),h,sign*(c-(u+v)*d)];
    spin(0,0,[[-28,10.15],[.23,10.15,shale],[1.08,10.54,steel],[1.43,10.55,white],[1.47,0,milk]],12);
    block(0,5.4,27.4,11.8,-27,1.21,steel,cool);
    block(0,6.9,27.9,9.52,1.21,1.62,milk);
    block(0,6.9,27.4,9.16,1.62,1.81,white);
    block(0,1.9,20.55,11.21,1.8,8.15,cool,milk);
    block(0,1.9,21,11.45,8.15,8.54,white);
    block(0,1.9,20.5,11.18,8.54,8.68,brass);
    block(0,1.9,20.76,11.32,8.68,9.0,milk);
    // Short stepped forecourt, cropped at the back of the playable terrace.
    for(let i=0;i<6;i++)block(0,11.8+.58*i,16.3-.16*i,1.1,-4,1.55-.25*i,stoneForStep(i),milk);
    function stoneForStep(i){return i%2?steel:cool;}
    for(let i=-2;i<=2;i++){
      const x=i*4.03;
      aperture(x,7.59,1.80,i===0?1.71:1.38,i===0?6.22:5.24, i===0?accent:glass,milk,.30);
      arcade(x,10.42,4.03,7.37,i===0?gold:brass);
      const colX=x-2.015;
      spin(colX,10.85,[[1.51,.61],[1.97,.56,cool],[2.18,.48,milk],[5.09,.3,white],[5.3,.49,brass],[5.53,.54,milk]],8);
    }
    block(0,9.08,20.62,3.85,7.57,7.95,white,gold);
    block(0,9.08,20.35,3.38,7.95,8.11,steel,dome);
    for(let i=-4;i<=4;i++)block(i*2.12,9.08,.11,3.35,8.09,8.20,gold);
    for(const side of [-1,1]){
      const x=side*10.98,z=7.60;
      spin(x,z,[[.84,3.09],[2.26,3.03,milk],[2.60,2.74,cool],
        [7.87,2.67,[cool,milk]],[8.18,2.91,white],[8.46,2.85,brass],[8.66,2.81,white],
        [10.34,2.42,[milk,glass]],[10.56,2.71,gold],[10.68,2.69,white],[10.69,0,cool]],8);
      cupola(x,z,10.69,2.37,light);
      for(let i=0;i<3;i++)lantern(side*(5.71+2.04*i),4.6-i*2.52,8.95,.525,light);
      block(side*9.87,11.56,1.64,1.41,.13,3.04,steel,white);
      lantern(side*9.87,11.56,3.04,.55,light);
    }
    cupola(0,-.06,8.92,7.94,light,true);
    report.basilicas++;
  }
  function gallery(sign,swap,accent,light){
    // The thin outer colonnades sit beyond the lane boundary. Stepping them
    // down toward the side gates keeps the oblique game view clear.
    P=(u,h,v)=>swap?[sign*(147.05-v),h,sign*u]:[sign*u,h,sign*(147.05-v)];
    block(112.8,-.65,65,8.12,-27,.32,shale,cool);
    block(112.8,.08,65.46,7.6,.32,.74,milk,white);
    block(112.8,-2.27,64.58,1.12,.74,5.50,cool,white);
    for(let i=0;i<12;i++){
      const x=83.1+5.40*i;
      arcade(x,2.59,5.40,5.50,brass);
      aperture(x,-1.62,1.06,1.56,3.94,i%4===1?accent:glass,milk,.19);
    }
    block(112.8,.08,65.42,6.62,5.65,5.91,milk);
    block(112.8,.08,65.28,6.43,5.91,6.0,brass);
    block(112.8,.08,65,6.22,6.0,6.21,white);
    block(112.8,.08,64.61,4.79,6.21,6.31,steel,azure);
    for(let i=0;i<12;i++){
      const x=80.42+5.4*i;
      block(x,.08,.24,5.57,6.31,6.45,gold);
      block(x,3.15,.88,.51,.75,5.56,milk);
      block(x,3.13,1.11,.75,.73,1.55,cool);
      block(x,3.13,1.09,.75,4.87,5.33,white);
      if(i%3===1)lantern(x,2.90,6.28,.438,light);
    }
    for(const [u,size] of [[81.1,3.13],[107.42,3.6],[134.42,3.86]]){
      const z=-.57;
      spin(u,z,[[-6,size],[1.2,size,steel],[1.47,size*1.06,milk],[1.85,size,cool],
        [5.41,size*.93,[milk,cool]],[5.73,size,white],[6.15,size,brass],
        [6.51,size*1.04,milk],[6.67,size*1.03,white],[6.68,0,steel]],8);
      cupola(u,z,6.67,size*.86,light);
    }
  }
  for(const sign of [-1,1]){
    const blue=sign<0,accent=blue?'#235370':'#77303d',light=blue?'#83c7ce':'#e7a27c';
    basilica(sign,accent,light);
    gallery(sign,false,accent,light);gallery(sign,true,accent,light);
    const nexus=blue?MAP.allyBase:MAP.enemyBase;
    // Only paving survives a destroyed core. No static object is put on its socket.
    P=(u,h,v)=>[nexus.x+u,h,nexus.z+v];
    medallion(0,0,.105,8.53,8.26,brass,64);
    medallion(0,0,.105,8.24,7.82,accent,64);
    medallion(0,0,.109,7.80,7.66,gilt,64);
    for(let i=0;i<16;i++){
      const a=i*tau/16,at=(u,v)=>P(cos(a)*u-sin(a)*v,.126,sin(a)*u+cos(a)*v);
      quad(at(7.58,0),at(8.06,.288),at(i%4?8.74:9.28,0),at(8.06,-.288),i%4?gold:gilt);
    }
  }
  const material=new THREE.MeshStandardMaterial({vertexColors:true,side:THREE.DoubleSide,roughness:.78,metalness:.085});
  material.name='拉特兰 / 石灰岩与铜绿穹顶';
  const mesh=batch.mesh(root,material,'拉特兰 / 双圣堂与泉水回廊');
  // Let the cloud bank obscure the foundations at the same elevation
  // as the adjacent viaduct. The roof remains above the fog.
  material.userData.cliff216=true;
  mesh.receiveShadow=true;mesh.castShadow=true;mesh.raycast=()=>{};
  mesh.userData.providesConcealment=false;
  report.triangles=batch.p.length/9;report.drawCalls=1;
  root.userData.lateranoSanctum216=report;
  return report;
}
