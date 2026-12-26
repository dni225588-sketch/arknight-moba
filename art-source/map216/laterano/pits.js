// Laterano · twin riverside sanctuaries. Coordinates in this file describe
// scenery on top of the two existing walls. None enter the collision grid.
function lateranoPitPlan216(w,roof){
  const blue=w.id==='sr-wall-025',id=blue?'baron':'dragon';
  const o=MAP.objectives.find(q=>q.epic163===id);
  if(!o||(!blue&&w.id!=='sr-wall-038'))return null;
  const angle=(blue?35.4:216.1)*Math.PI/180,r=blue?11.2:12;
  const ends=[-1,1].map((s,i)=>{
    const t=angle+s*(i?94:92)*Math.PI/180,d=i?(blue?12.12:13.4):13.45;
    return {x:o.x+Math.cos(t)*d,z:o.z+Math.sin(t)*d};
  });
  return {id,wall:w.id,blue,x:o.x,z:o.z,angle,r,roof,ends};
}
function lateranoReserved216(p,x,z,r){
  const u=x-p.x,v=z-p.z,d=Math.hypot(u,v),cosine=(u*Math.cos(p.angle)+v*Math.sin(p.angle))/(d||1);
  return (cosine>-.14&&Math.abs(d-p.r)<1.06+r)||p.ends.some(q=>Math.hypot(q.x-x,q.z-z)<r+2.32);
}
function lateranoPits216(root,plans){
  if(root.userData.lateranoPits216)return root.userData.lateranoPits216;
  const b=arenaBatch161(),tau=Math.PI*2,{cos,sin,PI,hypot}=Math;
  const stat={courts:[],arches:0,bells:0,domes:0,halos:0,triangles:0,drawCalls:1,decorativeOnly:true,collisionChanged:false};
  const cache=new Map(),rgb=c=>{if(!cache.has(c))cache.set(c,arenaColor161('#'+c));return cache.get(c)};
  const tri=(a,d,e,c)=>b.tri(a,d,e,rgb(c)),quad=(a,d,e,f,c)=>{tri(a,d,e,c);tri(a,e,f,c)};
  const ivory='d9d3be',chalk='e5ddc6',ash='a6a795',cool='758b8d',slate='384f5c',ink='193349';
  const brass='906634',gold='d2a253',glint='f3d78e',bronze='79532c';
  // Profiles are [height, radius, finish of the band below].
  function turn(X,Z,rows,n=12,rot=0){
    let prev;
    for(const [y,r,col] of rows){
      const q=Array.from({length:n},(_,i)=>[X+cos(rot+i*tau/n)*r,y,Z+sin(rot+i*tau/n)*r]);
      if(prev)for(let i=0;i<n;i++){
        const j=(i+1)%n,c=Array.isArray(col)?col[i%col.length]:col;
        if(!r)tri(prev[i],q[i],prev[j],c);else quad(prev[i],q[i],q[j],prev[j],c);
      }
      prev=q;
    }
  }
  function bell(x,z,y,scale){
    const profile=[[.04,.01],[.06,.67,bronze],[.13,.73,gold],[.2,.72,glint],[.26,.61,brass],[.4,.52,gold],
      [.97,.39,'b47d31'],[1.08,.38,glint],[1.2,.32,gold],[1.26,.18,brass],[1.41,.15,bronze],[1.43,0,gold]];
    turn(x,z,profile.map(([h,r,c])=>[y+scale*h,r*scale,c]),16);
    turn(x,z,[[y-.12*scale,.04*scale],[y-.03*scale,.14*scale,brass],[y+.09*scale,.12*scale,gold]],10);
    stat.bells++;
  }
  function halo(x,z,y,r,rot,tilt,n=44){
    const pt=(a,w,l)=>{
      const u=cos(a)*w,v=sin(a)*w,depth=v*cos(tilt)-l*sin(tilt);
      return [x-sin(rot)*u+cos(rot)*depth,y+v*sin(tilt)+l*cos(tilt),z+cos(rot)*u+sin(rot)*depth];
    };
    for(let i=0;i<n;i++){
      const a=i*tau/n,t=(i+1)*tau/n;
      for(const [u,v,c] of [[.86,.9,brass],[.9,.97,glint],[.97,1,gold],[1.14,1.169,glint]]){
        quad(pt(a,u*r,0),pt(a,v*r,0),pt(t,v*r,0),pt(t,u*r,0),c);
      }
      quad(pt(a,r,0),pt(a,r,-.086),pt(t,r,-.086),pt(t,r,0),brass);
    }
    for(let i=0;i<8;i++){
      const a=i*tau/8;
      quad(pt(a,r*.8,0),pt(a-.073,r*1.1,0),pt(a,r*(i%2?1.24:1.4),0),pt(a+.073,r*1.1,0),gold);
    }
    stat.halos++;
  }
  for(const p of plans){
    const {x,z,angle:A,r:R,roof:Y,blue}=p,start=b.p.length;
    const glass=blue?'214877':'963e29',light=blue?'78cfe2':'ffd279',jewel=blue?'3696ac':'de7938',
      roof=blue?'246179':'973f2e',cap=blue?'418ba1':'d27642',dark=blue?'213d62':'693127';
    const at=(t,r,h)=>[x+cos(t)*r,h,z+sin(t)*r];
    // Top surface of the original causeway, including the scalloped marble lip.
    // This entire band is below the hero's ankles. The water entrance stays flat.
    const floorRadius=blue?9.03:9.36,wall=MAP.walls23.find(w=>w.id===p.wall);
    // Fit the low limestone apron to the irregular wall. Keep the circular
    // edge on open water, with no wedge of water between the floor and wall.
    const reach=a=>{
      let hit=Infinity;
      const dx=cos(a),dz=sin(a);
      for(let i=0;i<wall.points.length;i++){
        const q=wall.points[i],e=wall.points[(i+1)%wall.points.length];
        const ex=e.x-q.x,ez=e.z-q.z,det=ex*dz-ez*dx;
        if(Math.abs(det)<1e-8)continue;
        const u=((q.z-z)*dx-(q.x-x)*dz)/det;
        if(u<0||u>1)continue;
        const r=(q.x-x+ex*u)*dx+(q.z-z+ez*u)*dz;
        if(r>0)hit=Math.min(hit,r);
      }
      return hit<14?Math.max(floorRadius,hit+.56):floorRadius;
    };
    for(let i=0;i<192;i++){
      const a=i*tau/192,t=(i+1)*tau/192,r=reach(a),s=reach(t);
      if(r>floorRadius||s>floorRadius)
        quad(at(a,floorRadius-.06,.112),at(t,floorRadius-.06,.112),at(t,s,.112),at(a,r,.112),i%8<4?'bfbca9':'b6b5a6');
    }
    for(let i=0;i<48;i++){
      const a=i*tau/48,t=(i+1)*tau/48;
      const band=(r1,r2,h,col)=>quad(at(a,r1,h),at(a,r2,h),at(t,r2,h),at(t,r1,h),col);
      tri([x,.101,z],at(a,7.71,.101),at(t,7.71,.101),ivory);
      band(7.61,7.86,.135,brass);band(7.86,8.08,.134,i%2?gold:glint);
      band(8.08,floorRadius-.27,.135,i%4===1?ash:i%2?ivory:'bfbfae');
      band(floorRadius-.27,floorRadius-.12,.126,brass);band(floorRadius-.12,floorRadius,.124,slate);
      quad(at(a,floorRadius,.124),at(t,floorRadius,.124),at(t,floorRadius,-.28),at(a,floorRadius,-.28),ash);
      if(i%4===0)quad(at(a,7.79,.147),at(a-.037,8.39,.147),at(a,floorRadius-.07,.147),at(a+.037,8.39,.147),glass);
    }
    const floorEnd=b.p.length;
    // Fan of nine masonry bays. A straight local face is used for each window,
    // with a curved double moulding joining the nine cornices and abaci.
    const step=PI/9;
    function course(t0,t1,lo,hi,r0,r1,c,lid=c,n=36){
      for(let j=0;j<n;j++){
        const a=t0+(t1-t0)*j/n,t=t0+(t1-t0)*(j+1)/n;
        quad(at(a,r0,lo),at(t,r0,lo),at(t,r0,hi),at(a,r0,hi),c);
        quad(at(t,r1,lo),at(a,r1,lo),at(a,r1,hi),at(t,r1,hi),c);
        quad(at(a,r0,hi),at(t,r0,hi),at(t,r1,hi),at(a,r1,hi),lid);
      }
    }
    const arc=(lo,hi,w,c,lid)=>course(A-PI/2,A+PI/2,lo,hi,R-w,R+w,c,lid);
    arc(Y-.1,Y+.19,1.03,slate,ash);arc(Y+.19,Y+.42,.94,ivory,chalk);
    arc(Y+.42,Y+.55,.82,brass,gold);
    for(let k=-4;k<=4;k++){
      const t=A+k*step,w=R*sin(step/2),d=R*cos(step/2),axis=cos(t),side=sin(t);
      const P=(u,h,f=0)=>[x+axis*(d+f)-side*u,Y+h,z+side*(d+f)+axis*u];
      const center=k===0,h=center?4.84:3.38,r=w-.27,spring=h-r-.21;
      const aPoint=(j,rad,f)=>P(-cos(j*PI/12)*rad,spring+sin(j*PI/12)*rad,f);
      for(let j=0;j<12;j++){
        const aj=aPoint(j,r,-.52),bj=aPoint(j+1,r,-.52);
        const outer=(m,f)=>P(-cos(m*PI/12)*w,h,f);
        quad(aj,bj,outer(j+1,-.52),outer(j,-.52),ivory);
        quad(aPoint(j,r,.52),aPoint(j+1,r,.52),outer(j+1,.52),outer(j,.52),ash);
        quad(aj,bj,aPoint(j+1,r,.52),aPoint(j,r,.52),cool);
        quad(aPoint(j,r,-.585),aPoint(j+1,r,-.585),aPoint(j+1,r+.19,-.585),aPoint(j,r+.19,-.585),j%2?chalk:'c5bfa7');
        quad(aPoint(j,r-.055,-.60),aPoint(j+1,r-.055,-.60),aPoint(j+1,r+.012,-.60),aPoint(j,r+.012,-.60),gold);
        if(!center){
          const pt=(i,f)=>P(-cos(i*PI/12)*(r-.11),spring+sin(i*PI/12)*(r-.11),f);
          tri(P(0,spring,.235),pt(j,.235),pt(j+1,.235),[glass,jewel,light,jewel,glass,glass][j%6]);
        }
      }
      // Keystone, recessed lancets and the central tracery.
      if(!center){
        for(const sign of [-1,1]){
          quad(P(0,.5,.24),P(sign*(r-.11),.5,.24),P(sign*(r-.11),spring,.24),P(0,spring,.24),glass);
          quad(P(0,spring,.17),P(sign*.38,(spring+.5)/2,.17),P(0,.5,.17),P(-sign*.38,(spring+.5)/2,.17),jewel);
        }
        for(const u of [-.76,0,.76]){
          const end=spring+Math.sqrt(Math.max(0,(r-.11)**2-u*u));
          quad(P(u-.052,.5,.1),P(u+.052,.5,.1),P(u+.052,end,.1),P(u-.052,end,.1),gold);
        }
        quad(P(-r,spring-.066,.09),P(r,spring-.066,.09),P(r,spring+.046,.09),P(-r,spring+.046,.09),gold);
        const hub=P(0,spring,.035);
        for(let j=0;j<8;j++){
          const a=j*PI/4,q=(v,r)=>P(cos(v)*r,spring+sin(v)*r,.032);
          tri(hub,q(a,j%2?.19:.6),q(a+PI/4,j%2?.6:.19),glint);
        }
      }
      const top=h-.17;
      quad(P(-.23,top+.19,-.66),P(.23,top+.19,-.66),P(.14,top-.28,-.66),P(-.14,top-.28,-.66),gold);
      if(center){
        // Tall central opening with a leaded fanlight or a suspended bronze bell.
        if(!blue){const q=P(0,1.03,-.01);bell(q[0],q[2],q[1],2.21)}
        else{
          const f=(u,v)=>P(u,v,-.2),hub=f(0,2.63);
          for(let j=0;j<24;j++){
            const a=j*tau/24,pt=(i,r)=>f(r*cos(i),2.63+r*sin(i));
            tri(hub,pt(a,1.46),pt(a+tau/24,1.46),[glass,jewel,dark,light][j%4]);
            quad(pt(a,1.43),pt(a,1.58),pt(a+tau/24,1.58),pt(a+tau/24,1.43),gold);
            if(j%3===0)tri(P(0,2.63,-.25),P(1.32*cos(a-.08),2.63+1.32*sin(a-.08),-.25),P(1.32*cos(a+.08),2.63+1.32*sin(a+.08),-.25),glint);
          }
        }
        for(const side of [-1,1]){
          const edge=(u,v,f)=>P(side*u,v,f);
          quad(edge(w-.24,3.46,-.53),edge(w,3.46,-.53),edge(w,h,-.53),edge(w-.24,h,-.53),ivory);
          quad(edge(w,3.46,-.53),edge(w,3.46,.53),edge(w,h,.53),edge(w,h,-.53),ash);
          for(let j=0;j<3;j++){
            const u=w+.11+j*.43,l=4.77-.31*j;
            quad(edge(u,3.58,-.39),edge(u+.29,3.58,-.39),edge(u+.29,l+.08,-.39),edge(u,l+.21,-.39),j%2?ivory:gold);
          }
        }
        const centerPt=P(0,h+.62,0);
        halo(centerPt[0],centerPt[2],centerPt[1],1.88,A,.38);
        course(t-step/2,t+step/2,Y+h-.06,Y+h+.15,R-.89,R+.89,ivory,gold,6);
        course(t-step/2,t+step/2,Y+h+.15,Y+h+.27,R-.77,R+.77,brass,roof,6);
      }
      stat.arches++;
    }
    // Leave the centre bay open all the way to its own keystone.
    for(const sign of [-1,1]){
      const a=A+sign*step/2,t=A+sign*PI/2;
      const capBand=(h,H,w,c,lid)=>course(a,t,Y+h,Y+H,R-w,R+w,c,lid,16);
      capBand(3.32,3.49,.77,brass,gold);capBand(3.49,3.72,.89,ivory,chalk);
      capBand(3.72,3.81,.7,slate,roof);capBand(3.81,3.87,.09,gold,gold);
      for(let n=1;n<8;n++){
        const t=a+sign*n*step/2,h=Y+3.88;
        quad(at(t-.049,R,h),at(t,R-.53,h),at(t+.049,R,h),at(t,R+.53,h),gold);
        quad(at(t-.031,R,h+.018),at(t,R-.34,h+.018),at(t+.031,R,h+.018),at(t,R+.34,h+.018),n%2?chalk:light);
      }
    }
    for(let i=-4.5;i<=4.5;i++){
      const a=A+i*step,q=at(a,R,0),size=Math.abs(i)<1?.56:.45,H=Y+(Math.abs(i)<1?4.86:3.42);
      turn(q[0],q[2],[[Y+.37,size+.13],[Y+.66,size+.11,ivory],[Y+.8,size,brass],[Y+.91,size-.06,glint],
        [H-.55,size-.11,[ivory,chalk,ivory,ash]],[H-.42,size,brass],[H-.31,size+.12,ivory],[H-.12,size+.15,chalk],[H+.01,size+.08,gold],[H+.045,0,ivory]],8,a);
    }
    for(const q of p.ends){
      const u=q.x,v=q.z,h=Y+.08;
      // Two ribbed cupolas carry the same patinated copper and bronze as the city.
      turn(u,v,[[Y-.12,2.19],[h+.23,2.23,slate],[h+.42,2.27,ivory],[h+.57,2.08,brass],[h+.71,1.98,chalk],
        [h+2.9,1.92,[ivory,ivory,cool,ivory]],[h+3.1,2.13,ivory],[h+3.23,2.15,gold],[h+3.41,2.24,chalk],
        [h+3.57,1.95,slate],[h+3.71,1.91,brass]],16,A);
      const rows=[[h+3.69,1.93],[h+4.17,1.85,roof],[h+4.76,1.61,[roof,cap]],[h+5.24,1.17,cap],[h+5.53,.63,cap],[h+5.6,.31,gold]];
      turn(u,v,rows,16,A);
      for(let i=0;i<8;i++){
        const a=A+i*PI/4;
        const pt=(r,y,t)=>[u+cos(a)*r-t*sin(a),y,v+sin(a)*r+t*cos(a)];
        const panel=(t,y,r=1.935)=>pt(r,y+h,t);
        quad(panel(-.36,1.01),panel(.36,1.01),panel(.36,2.35),panel(-.36,2.35),glass);
        tri(panel(-.36,2.35),panel(.36,2.35),panel(0,2.77),glass);
        quad(panel(-.052,1.01,1.95),panel(.052,1.01,1.95),panel(.052,2.55,1.95),panel(-.052,2.55,1.95),light);
        for(let j=1;j<rows.length;j++){
          const end=(n,s)=>pt(rows[n][1]+.018,rows[n][0]+.018,.043*s);
          quad(end(j-1,-1),end(j-1,1),end(j,1),end(j,-1),gold);
        }
      }
      turn(u,v,[[h+5.54,.39],[h+5.75,.41,gold],[h+6.08,.25,ivory],[h+6.21,.34,brass],[h+6.58,.10,glint],[h+6.99,0,gold]],8,A);
      stat.domes++;
    }
    // Report the actual high geometry instead of treating a nominal radius as proof.
    const seen=new Set();let outside=0,minMargin=Infinity,maxHeight=0;
    for(let j=floorEnd;j<b.p.length;j+=3){
      const q={x:b.p[j],z:b.p[j+2]};maxHeight=Math.max(maxHeight,b.p[j+1]);
      const key=q.x.toFixed(4)+'/'+q.z.toFixed(4);if(seen.has(key))continue;seen.add(key);
      const dist=cityEdgeDistance187(q,wall.points),ok=Arena160.inside(q,wall.points);
      if(!ok)outside++;minMargin=Math.min(minMargin,ok?dist:-dist);
    }
    stat.courts.push({id:p.id,wall:p.wall,name:blue?'律典圣堂':'晨钟礼拜堂',center:[x,z],angle:A,triangles:(b.p.length-start)/9,maxHeight,checked:seen.size,outside,minMargin});
  }
  const material=arenaLit162({vertexColors:true});
  const mesh=b.mesh(root,material,'Laterano / riverside sanctuaries and rose windows');
  mesh.userData.providesConcealment=false;mesh.userData.decorativeOnly=true;mesh.raycast=()=>{};
  mesh.receiveShadow=true;mesh.castShadow=true;
  if(typeof performanceBatchMesh167==='function')performanceBatchMesh167(mesh);
  stat.triangles=b.p.length/9;
  return root.userData.lateranoPits216=stat;
}
