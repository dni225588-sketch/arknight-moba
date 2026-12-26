// MAP-220. The causeway and cathedral quarter share local deck coordinates.
// All geometry is below the playable court. The cloud shader reads world height.
function duelSkycity220(root) {
  if (root.userData.duelSkycity220) return root.userData.duelSkycity220;
  const {sin,cos,PI,hypot,atan2,round,max}=Math, tau=PI*2;
  const stats={decorativeOnly:true,collisionChanged:false,arcades:0,viaducts:0,
    churches:0,domes:0,spires:0,cypresses:0,triangles:0,drawCalls:1};
  const [ivory,limestone,plaster,sand,grey,slate,shadow,ochre,bronze,gold,sun,
    teal,deep,sea,glass,green,pine]=
    'e5dbc1 d5cebd c7c6bb b8b6a5 a0a7a5 5a7181 324a5d 926e49 b18749 d8af61 f7de99 45858b 345b71 669799 9dcfcb 3f7563 295751'
    .split(' ').map(s=>arenaColor161('#'+s));
  const shade=(c,t)=>c.map(v=>v*t), signs=[-1,1];
  const positions=[],colors=[],indices=[];
  function vertex(v,c) {
    const k=.68+.19*Math.min(1,Math.max(0,(v[1]+20)/18))+.085*cos(v[0]*.48+v[2]*.39);
    positions.push(...v);colors.push(c[0]*k,c[1]*k,c[2]*(k+.069));
  }
  function face(a,b,c,d,color,top=color) {
    const i=positions.length/3;
    vertex(a,color);vertex(b,color);vertex(c,top);
    indices.push(i,i+1,i+2);
    if(d) { vertex(d,top);indices.push(i,i+2,i+3); }
  }
  // Architectural coordinates are (along the facade, across, elevation).
  function frame(x,z,a=0) {
    const dx=cos(a),dz=sin(a);
    return (u,v,y)=>[x+u*dx-v*dz,y,z+u*dz+v*dx];
  }
  const at=frame(0,0);
  function offset(P,u,v,a=0) {
    const c=cos(a),s=sin(a);
    return (x,z,y)=>P(u+c*x-s*z,v+c*z+s*x,y);
  }
  function block(P,x,z,w,d,y,h,c,t=c) {
    const l=x-w/2,r=x+w/2,b=z-d/2,f=z+d/2;
    const a=P(l,b,h),e=P(r,b,h),g=P(r,f,h),j=P(l,f,h);
    face(P(l,b,y),P(r,b,y),e,a,c);face(P(r,b,y),P(r,f,y),g,e,c);
    face(P(r,f,y),P(l,f,y),j,g,c);face(P(l,f,y),P(l,b,y),a,j,c);
    face(a,j,g,e,t);
  }
  function turn(P,n,profile,flute=false) {
    let ring;
    for(let j=0;j<profile.length;j++){
      const [y,r,c]=profile[j];
      const pts=Array.from({length:n},(_,i)=>{
        const a=tau*(i+.5)/n;
        return P(cos(a)*r,sin(a)*r,y);
      });
      if(ring)for(let i=0;i<n;i++){
        const k=(i+1)%n, col=profile[j-1][2];
        face(ring[i],ring[k],pts[k],r?pts[i]:null,flute&&i%2?shade(col,.85):col);
      }
      if(j===profile.length-1&&r)for(let i=0;i<n;i++)
        face(pts[i],pts[(i+1)%n],P(0,0,y),null,c);
      ring=pts;
    }
  }

  // Broad projecting cornice. The supporting piers continue into the fog.
  block(at,0,0,249,57,-30,-2.4,shadow);
  for(const [w,d,y,t,c,cap] of [
    [250.6,59,-2.8,-1.97,slate,grey],[251.7,60.8,-1.97,-1.54,plaster,limestone],
    [252.2,61.4,-1.54,-1.22,ochre,gold],[251.9,61.2,-1.22,-.68,grey,plaster],
    [253,63,-.68,-.28,limestone,ivory],[252.6,62.65,-.28,-.18,bronze,gold],
    [251.95,62,-.18,-.06,limestone,plaster]
  ])block(at,0,0,w,d,y,t,c,cap);
  for(const sign of signs)for(const end of [false,true]){
    const P=end?frame(124.5*sign,0,-sign*PI/2):frame(0,28.5*sign,sign>0?0:PI);
    const bays=end?5:21,step=(end?59:249)/bays;
    for(let i=0;i<=bays;i++){
      const x=(i-bays/2)*step,wide=i%3===0, w=wide?2.54:1.96;
      // Paired marble shafts, a gilded collar and an angled corbel.
      block(P,x,1,w+.44,2.18,-30,-2.76,grey);
      block(P,x,1.95,w,1.61,-23,-7.91,plaster);
      block(P,x,2.49,.29,.74,-20,-8.38,bronze);
      block(P,x,1.74,w+.55,2.63,-8.51,-8.25,ochre,gold);
      block(P,x,1.74,w+.93,2.75,-8.25,-7.8,limestone,ivory);
      block(P,x,1.75,w+.27,2.4,-7.8,-3.11,plaster);
      block(P,x,1.53,w+.59,3.61,-3.28,-2.28,grey,plaster);
      block(P,x,1.35,w+1.14,4.10,-2.28,-1.68,limestone,ivory);
      if(i===bays)break;
      const point=(j,r,b)=>P(x+step*(.5-r*cos(PI*j/12)),b,-7.84+step*r*sin(PI*j/12));
      for(let j=0;j<12;j++){
        const k=j+1,c=j===5||j===6?ivory:j%2?limestone:plaster;
        face(point(j,.409,2.66),point(k,.409,2.66),point(k,.49,2.66),point(j,.49,2.66),c);
        face(point(j,.398,2.71),point(k,.398,2.71),point(k,.411,2.71),point(j,.411,2.71),gold);
        face(point(j,.398,.1),point(k,.398,.1),point(k,.398,2.71),point(j,.398,2.71),slate,grey);
        const cap=j=>P(x+step*(.5-.49*cos(PI*j/12)),1.96,-1.85);
        face(point(j,.49,1.96),point(k,.49,1.96),cap(k),cap(j),sand,grey);
        face(point(j,.49,1.96),point(k,.49,1.96),point(k,.49,2.66),point(j,.49,2.66),sand);
      }
      block(P,x+step*.5,2.41,.73,.9,-3.67,-1.84,bronze,gold);
      stats.arcades++;
    }
  }

  function cypress(P,h,r) {
    turn(P,6,[[h,.3*r,pine],[h+.86*r,.78*r,pine],[h+2.94*r,.47*r,green],[h+4.7*r,0,green]],true);
    stats.cypresses++;
  }
  // Drums are inlaid with a blue clerestory and separated metal ribs.
  function lantern(P,h,r,roof,dome) {
    const n=dome?16:8;
    const profile=[
      [h-6,r*.84,grey],[h-2.94,r*.88,limestone],[h-2.82,r,bronze],
      [h-2.55,r,ivory],[h-2.41,r*.863,deep],[h-.76,r*.863,plaster],
      [h-.6,r,limestone],[h-.34,r,gold],[h,r*.96,roof]
    ];
    if(dome) {
      for(let i=1;i<=5;i++){
        const a=i*PI/12;
        profile.push([h+r*sin(a)*.87,.96*r*cos(a),roof]);
      }
      profile.push([h+r*.87,r*.25,gold],[h+r*.93,r*.24,ivory],[h+r*1.09,r*.16,bronze],
        [h+r*1.15,r*.22,roof],[h+r*1.26,r*.095,gold],[h+r*1.59,0,gold]);
      stats.domes++;
    } else {
      profile.push([h+1.66*r,.42*r,gold],[h+1.75*r,.42*r,deep],[h+2.83*r,.117*r,bronze],
        [h+2.93*r,.19*r,sun],[h+3.08*r,.10*r,gold],[h+3.73*r,0,gold]);
      stats.spires++;
    }
    turn(P,n,profile,true);
    for(let i=0;i<8;i++){
      const F=offset(P,0,0,i*PI/4);
      block(F,.845*r,0,.17*r,.142*r,h-2.54,h-.58,limestone);
      const w=r*(dome?.023:.042);
      function rib(j,t){
        const [top,rad]=profile[j];
        return F(rad*cos(PI/n)+.028,t*w*(rad/r*.67+.33),top+.036);
      }
      for(let j=8;j<(dome?13:11);j++)
        face(rib(j,-1),rib(j,1),rib(j+1,1),rib(j+1,-1),gold,sun);
    }
  }
  function nave(P,w,d,h,roof) {
    block(P,0,0,w,d,-29,h-.69,plaster);
    block(P,0,0,w+.7,d+.7,h-.69,h-.5,bronze);
    block(P,0,0,w+1,d+1,h-.5,h,limestone,ivory);
    const a=w*.5,b=d*.5,l=max(.6,a-.74*b),top=h+d*.25;
    for(const sign of signs) {
      const z=sign*(b+.06);
      block(P,0,z,w-.93,.2,h-4.33,h-1.42,deep);
      const bays=round(w/2.7);
      for(let j=0;j<=bays;j++)block(P,(w-.83)*(j/bays-.5),z,.42,.5,h-4.5,h-1.18,ivory);
      block(P,0,z,w+.44,.62,h-1.52,h-1.27,limestone);
      face(P(-a,b*sign,h),P(a,b*sign,h),P(l,0,top),P(-l,0,top),roof);
      face(P(a*sign,-b,h),P(a*sign,b,h),P(l*sign,0,top),null,shade(roof,.89));
      for(const k of signs)face(P(a*k,b*sign,h+.05),P((a-.22)*k,b*sign,h+.05),
        P((l-.22)*k,0,top+.06),P(l*k,0,top+.06),gold);
    }
    block(P,0,0,l*2+.52,.42,top-.03,top+.28,bronze,gold);
  }
  // Lead the eye down to a second level of aqueducts between the churches.
  function bridge(A,B,h,w) {
    const [x,,z]=A,[u,,v]=B,L=hypot(u-x,v-z);
    const P=frame((x+u)/2,(z+v)/2,atan2(v-z,u-x));
    block(P,0,0,L,w,h-1,h,grey,limestone);
    for(const t of signs) {
      block(P,0,t*w*.45,L,.38,h,h+.61,limestone,ivory);
      block(P,0,t*w*.27,L,.14,h,h+.046,bronze,gold);
    }
    const spans=max(1,round(L/10)),step=L/spans;
    for(let i=0;i<spans;i++) {
      const x=(i-spans/2)*step;
      block(P,x,0,1.53,w*.8,-29,h-1,grey);
      block(P,x,0,1.98,w*.98,h-5.82,h-5.4,limestone,ivory);
      const point=(j,t,cap)=>P(x+step*(.5-.423*cos(PI*j/8)),t*w*.39,
        cap?h-1:h-5.57+sin(PI*j/8)*4.07);
      for(let j=0;j<8;j++){
        for(const t of signs)face(point(j,t),point(j+1,t),point(j+1,t,true),point(j,t,true),plaster);
        face(point(j,-1),point(j,1),point(j+1,1),point(j+1,-1),slate);
      }
    }
    stats.viaducts++;
  }
  // Spacing and height are composed in the long view, with skies left open
  // between clusters. A half-turn keeps both spawn silhouettes equally clear.
  const court=[
    // x, z, eaves, rotation, cupola radius (negative for pointed roofs), copper
    [-138,51,-14.9,.17,-2.67,teal],[-104,59,-11.5,-.08,5.12,deep],
    [-63,49.6,-15.4,.18,-2.81,sea],[-19,54,-12.48,-.15,5.66,teal],
    [12,61,-16.7,.10,0,slate],[51,52,-14.9,-.32,-2.58,deep],
    [91,55,-11.28,.09,4.5,sea],[131,48.6,-14.7,.04,-2.54,slate]
  ];
  for(const sign of signs) {
    const side=frame(0,0,sign===1?0:PI);
    let last;
    for(let i=0;i<court.length;i++){
      const [x,z,h,a,r,roof]=court[i],P=offset(side,x,z,a);
      const grand=r>0,w=grand?23:15,d=grand?12:9;
      const y=h-4.9;
      block(P,0,0,w+3,d+5,-30,y-.54,grey);
      block(P,0,0,w+3.7,d+5.6,y-.54,y,limestone,ivory);
      for(const t of signs){
        block(P,0,t*(d*.5+2.43),w+3.6,.53,y,y+.69,limestone,ivory);
        for(const k of [-1,0,1])cypress(offset(P,t*w*.33+k*2.22,-d*.5-1.43),y,.91+.13*sin(x+k));
      }
      nave(P,w,d,h,roof);
      if(grand) {
        // A pair of slim campanili step forward from the main nave.
        for(const t of signs) {
          const U=offset(P,t*(w*.5-.62),-d*.5+1.1);
          block(U,0,0,4.1,4.1,y,h+.37,limestone);
          block(U,0,0,4.48,4.48,h+.37,h+.83,plaster,ivory);
          lantern(U,h+3.44,1.79,deep,false);
        }
        lantern(P,h+3.1,r,roof,true);
      } else if(r)lantern(offset(P,2.98,0),h+2.69,-r,roof,false);
      stats.churches++;
      const p=P(0,0,0);
      if(last&&i!==3&&i!==5)bridge(last,p,-16.32,3.41);
      last=p;
      if(i%2===1)bridge(side(x-7.8,z-2,0),side(x-7.8,27,0),-15.34,3.96);
      // Lower residential roofs and distant pinacles recede through cloud.
      const xx=x+(i%2?17:-11),zz=z+21+(i%3)*4;
      const Q=offset(side,xx,zz,-a*1.4),yh=-20.15+1.22*cos(i*1.81);
      nave(Q,18,9,yh,i%2?slate:teal);
      if(i%3!==2)lantern(Q,yh+2.8,i%2?2.45:4.1,deep,i%2===0);
      if(i%3!==1)bridge(p,Q(0,0,0),-20.2,3.08);
      const S=offset(Q,i%2?-18.23:18.23,4,.18);
      nave(S,12.3,7.02,yh-1.86,sea);
      stats.churches+=2;
    }
  }
  // One opaque mesh also participates in the standard Arena spatial culler.
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  geo.setIndex(indices);geo.computeVertexNormals();geo.computeBoundingBox();geo.computeBoundingSphere();
  const mat=arenaLit162({vertexColors:true});
  mat.name='Laterano220 / travertine and copper'; mat.userData.cliff216=true;
  const mesh=new THREE.Mesh(geo,mat);
  mesh.name='Arena / Laterano220 elevated causeway and cathedral district';
  mesh.castShadow=false;mesh.receiveShadow=true;mesh.raycast=()=>{};
  Object.assign(mesh.userData,{arkOwned:true,cliff216:true,providesConcealment:false});
  root.add(mesh);
  stats.triangles=indices.length/3;
  stats.minY=geo.boundingBox.min.y;stats.maxY=geo.boundingBox.max.y;
  root.userData.duelSkycity220=stats;
  return stats;
}
