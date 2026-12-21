// MAP-216-19 · The Lateran cathedral close and the city beneath it.
// Only the renderer owns these shapes. Walkable surfaces and visibility stay in MAP.
function lateranoSkyline216(root) {
  if (!root || root.userData.lateranoSkyline216) return root?.userData?.lateranoSkyline216;
  const boundary=root.userData.city187Boundary;
  const ring=boundary?.loops?.find(l=>l.width===0)?.points;
  const outer=boundary?.loops?.find(l=>l.width===2.65)?.points;
  if (!ring || ring.length<3 || outer?.length!==ring.length || boundary.sampleInterval) return null;
  const {PI,sin,cos,hypot,abs,max,min,floor,round}=Math, tau=2*PI;
  const stats={style:'Laterano / upper cloister',arches:0,piers:0,chapels:0,domes:0,spires:0,links:0,
    terraces:0,cypresses:0,triangles:0,drawCalls:0,hidden:[],collisionChanged:false,decorativeOnly:true};
  let seed=16012016;
  const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const range=(a,b)=>a+(b-a)*rnd(),choice=a=>a[floor(rnd()*a.length)];
  const rgb=h=>arenaColor161('#'+h),shade=(c,k)=>c.map(v=>v*k);
  const [milk,bone,stone,cool,slate,night,copper,brass,gold,brassLight,glass,azure,blue,patina,green,leaf]=
    'd2cfbd bfbfb5 a7a99f 8d9ca1 526979 304759 876943 b79557 d5b773 e9d5a3 a3d4d7 538698 375c72 688781 284e49 53806a'.split(' ').map(rgb);
  // One flat-shaded batch. Per-face indices retain crisp corners and share the two
  // triangle edges of each panel. Double-sided Lambert follows the native city light.
  const positions=[],colors=[],indices=[];
  function pt(a,c) { positions.push(...a);colors.push(...c); }
  function tri(a,b,c,t) { const i=positions.length/3;pt(a,t);pt(b,t);pt(c,t);indices.push(i,i+1,i+2); }
  function quad(a,b,c,d,t,u=t) {
    const i=positions.length/3;pt(a,t);pt(b,t);pt(c,u);pt(d,u);
    indices.push(i,i+1,i+2,i,i+2,i+3);
  }
  function frame(x,z,a) {
    const dx=cos(a),dz=sin(a);
    return (u,v,h)=>[x+dx*u-dz*v,h,z+dz*u+dx*v];
  }
  function block(P,x,z,w,d,y,h,c,cap=c) {
    const l=x-w*.5,r=x+w*.5,b=z-d*.5,f=z+d*.5;
    const a=P(l,b,h),e=P(r,b,h),g=P(r,f,h),j=P(l,f,h);
    quad(P(l,b,y),P(r,b,y),e,a,c);quad(P(r,b,y),P(r,f,y),g,e,c);
    quad(P(r,f,y),P(l,f,y),j,g,c);quad(P(l,f,y),P(l,b,y),a,j,c);
    quad(a,j,g,e,cap);
  }
  // Solid architectural courses. Each section supplies [height, radius, outward colour].
  function courses(x,z,angle,n,rows,flutes=false) {
    let last;
    for(let j=0;j<rows.length;j++) {
      const [h,r,c]=rows[j];
      const current=Array.from({length:n},(_,i)=>{
        const a=i*tau/n+angle;
        return [x+r*cos(a),h,z+r*sin(a)];
      });
      if(last)for(let i=0;i<n;i++){
        const k=(i+1)%n,t=rows[j-1][2];
        if(r<.001)tri(last[i],last[k],current[i],t);
        else quad(last[i],last[k],current[k],current[i],flutes && (i&1)?shade(t,.87):t);
      }
      if(j===rows.length-1 && r>.001)for(let i=0;i<n;i++)tri(current[i],current[(i+1)%n],[x,h,z],c);
      last=current;
    }
  }
  const n=ring.length, distances=[0],norms=[];
  for(let i=0;i<n;i++) {
    const a=ring[i],b=ring[(i+1)%n],o=outer[i];
    const len=hypot(o.x-a.x,o.z-a.z)||1;
    norms.push([(o.x-a.x)/len,(o.z-a.z)/len]);
    distances.push(distances[i]+hypot(b.x-a.x,b.z-a.z));
  }
  const length=distances[n];
  function contour(i,d,y) {
    const p=ring[i],v=norms[i];
    return [p.x+v[0]*d,y,p.z+v[1]*d];
  }
  function along(s,d,y) {
    s=((s%length)+length)%length;
    let i=0,h=n;
    while(i+1<h){const m=(i+h)>>1;if(distances[m]<=s)i=m;else h=m}
    const t=(s-distances[i])/(distances[i+1]-distances[i]||1),a=contour(i,d,y),b=contour((i+1)%n,d,y);
    return [a[0]+(b[0]-a[0])*t,y,a[2]+(b[2]-a[2])*t];
  }
  // The innermost edge is the game's exact outline, including the fountain corners.
  // The lower wall recedes behind the projecting arcades and dissolves into actual cloud.
  const cornice=[
    [0,-.39,slate],[0,.26,bone],[.18,.49,stone],[.33,.49,cool],[.33,1.34,bone],
    [.15,1.50,brass],[.15,1.62,milk],[.23,1.80,milk],[.67,1.80,brass],[.82,1.80,slate],
    [1.05,1.80,azure],[1.91,1.80,brass],[2.05,1.80,milk],[2.47,1.80,bone],
    [2.64,1.6,stone],[2.64,.15,copper],[2.83,.04,bone],[2.97,-.23,stone],
    [2.97,-1.01,slate],[2.64,-1.36,night],[2.34,-1.57,cool],[2.13,-2.18,slate],
    [1.85,-3.2,blue],[1.85,-16.7,cool],[2.33,-17.6,stone],[2.33,-18.5,slate],[.3,-32,slate]];
  for(let i=0;i<n;i++) {
    const k=(i+1)%n;
    for(let j=1;j<cornice.length;j++) {
      const [d,y,c]=cornice[j-1],[r,h]=cornice[j];
      quad(contour(i,d,y),contour(k,d,y),contour(k,r,h),contour(i,r,h),c);
    }
  }
  // A continuous rhythm of deep voussoirs, silver pilasters and capped balusters.
  const count=round(length/10.65),pitch=length/count;
  for(let i=0;i<count;i++) {
    const s=pitch*i,base=along(s,1.53,0);
    const out=along(s,3.65,0);
    const angle=Math.atan2(base[0]-out[0],out[2]-base[2]),P=frame(base[0],base[2],angle);
    const large=i%4===0, width=large?2.46:1.65;
    block(P,0,1.82,width,2.23,-29,-3.1,cool);
    block(P,0,2.10,width*.82,2.03,-21,-3.32,bone);
    block(P,0,2.18,width+1,2.41,-3.58,-2.67,stone);
    block(P,0,1.26,width+1.38,3.82,-2.67,-1.49,bone);
    block(P,0,.55,width+.72,3.06,-1.49,.19,slate);
    block(P,0,.31,width+.40,2.82,.19,1.93,bone);
    block(P,0,.31,width+.53,2.99,1.93,2.10,brass);
    block(P,0,.31,width+.65,3.10,2.10,2.35,milk);
    block(P,0,.31,width+.1,2.65,2.35,2.40,cool);
    if(large) {
      const [x,,z]=P(0,.31,0);
      courses(x,z,angle+PI/8,8,[[2.4,1.13,brass],[2.58,.97,slate],[2.80,.82,glass],
        [3.37,.72,brass],[3.47,.79,blue],[3.88,.35,gold],[4.35,0,gold]],true);
    }
    stats.piers++;
    const pt=(j,r,d)=>{
      const t=PI*j/10;
      return along(s+pitch*.5-r*cos(t),d,-8.32+r*sin(t));
    };
    for(let j=0;j<10;j++) {
      const r=pitch*.424, R=pitch*.503, c=j===4||j===5?milk:j%2?bone:stone;
      quad(pt(j,r,3.48),pt(j+1,r,3.48),pt(j+1,R,3.48),pt(j,R,3.48),c);
      quad(pt(j,r,3.48),pt(j+1,r,3.48),pt(j+1,r,1.93),pt(j,r,1.93),cool);
      quad(pt(j,R,3.48),pt(j+1,R,3.48),pt(j+1,R,1.93),pt(j,R,1.93),c);
      quad(pt(j,R,2.14),pt(j+1,R,2.14),along(s+pitch*.5-R*cos((j+1)*PI/10),2.14,-2.08),
        along(s+pitch*.5-R*cos(j*PI/10),2.14,-2.08),stone);
    }
    for(const j of [0,10]){
      const q=pt(j,pitch*.424,3.48),r=pt(j,pitch*.503,3.48);
      quad(q,r,[r[0],-18,r[2]],[q[0],-18,q[2]],bone);
    }
    stats.arches++;
  }
  // The city is lower than the battlefield. Major silhouettes share a pale drum,
  // recessed blue clerestory and warm metal roof seams, seen edge-on and from above.
  function lantern(x,z,a,h,r,dome) {
    const n=dome?16:8, roof=choice([azure,slate,patina,blue]),y=h+1.2;
    const rows=[[h-6,.89*r,cool],[h-2,.93*r,milk],[h-1.8,r,brass],[h-1.58,r,stone],
      [h-1.43,.86*r,blue],[h+.33,.86*r,bone],[h+.43,r,milk],[h+.83,r,brass],
      [y,.95*r,roof]];
    if(dome) {
      for(let i=1;i<=5;i++)rows.push([y+r*sin(i*PI/12),.95*r*cos(i*PI/12),roof]);
      rows.push([y+r,.22*r,gold],[y+1.04*r,.20*r,milk],[y+1.27*r,.14*r,brass],[y+1.78*r,0,gold]);
    }else rows.push([y+2*r,.38*r,brass],[y+2.13*r,.38*r,blue],[y+3.12*r,.063*r,brass],
      [y+3.24*r,.113*r,brassLight],[y+3.79*r,0,gold]);
    courses(x,z,a+PI/n,n,rows,true);
    for(let i=0;i<n;i+=dome?2:1){
      const angle=a+tau*i/n,F=frame(x,z,angle);
      block(F,r*.85,0,r*.14,r*.15,h-1.46,h+.46,bone);
      const edge=(j,s)=>{const [b,t]=rows[j];return F(t*cos(PI/n)+.025,s,b+.012)};
      for(let j=8;j<(dome?13:11);j++) {
        const w=r*(dome?.019:.027);
        quad(edge(j,-w),edge(j,w),edge(j+1,w*.90),edge(j+1,-w*.90),brass);
      }
    }
    if(dome)stats.domes++;else stats.spires++;
  }
  function chapel(x,z,a,w,d,h,rank) {
    const F=frame(x,z,a),wall=choice([stone,bone,milk]),tiles=choice([cool,slate,patina,azure]);
    block(F,0,0,w+.9,d+.9,-33,h-6,cool);
    block(F,0,0,w,d,h-6,h-.72,wall);
    block(F,0,0,w+.9,d+.9,h-.72,h-.47,brass);
    block(F,0,0,w+1.1,d+1.1,h-.47,h,bone,milk);
    for(const sign of [-1,1]){
      const e=sign*(d*.5+.03);
      block(F,0,e,w*.91,.13,h-4.8,h-1.58,blue);
      const bays=max(3,round(w/2.3));
      for(let i=0;i<=bays;i++)block(F,(i/bays-.5)*w*.92,e,.38,.44,h-5,h-1.35,milk);
      block(F,0,e,w*.97,.62,h-1.5,h-1.26,bone);
    }
    const l=w*.5,b=d*.5,t=h+d*.23, ridge=max(.72,l-b*.70);
    for(const sign of [-1,1]){
      quad(F(-l,b*sign,h),F(l,b*sign,h),F(ridge,0,t),F(-ridge,0,t),tiles);
      tri(F(sign*l,-b,h),F(sign*l,b,h),F(sign*ridge,0,t),shade(tiles,.81));
      for(const end of [-1,1])quad(F(l*end,b*sign,h+.035),F((l-.21)*end,b*sign,h+.035),
        F((ridge-.17)*end,0,t+.03),F(ridge*end,0,t+.03),brass);
    }
    block(F,0,0,2*ridge+.28,.27,t-.07,t+.20,brass,gold);
    if(rank) {
      const [tx,,tz]=F(w*(rank===1?.28:0),0,0),r=min(w,d)*(rank===1?.26:.39);
      lantern(tx,tz,a,h+range(2.25,3.45),r,rank===2);
    }
    stats.chapels++;
  }
  function promenade(A,B,h,w) {
    const dx=B[0]-A[0],dz=B[2]-A[2],len=hypot(dx,dz);
    const F=frame((B[0]+A[0])*.5,(B[2]+A[2])*.5,Math.atan2(dz,dx));
    block(F,0,0,len,w,h-1.13,h,stone,milk);
    for(const sign of [-1,1]) {
      block(F,0,sign*w*.47,len,.35,h,h+.57,bone,brass);
      block(F,0,sign*w*.33,len,.17,h,h+.03,brass);
    }
    const m=max(1,round(len/8)),span=len/m;
    for(let j=0;j<m;j++) {
      const u=(j+.5)*span-len*.5;
      block(F,u-span*.5,0,1.32,w*.83,-30,h-1,cool);
      block(F,u-span*.5,0,1.82,w*.92,h-5,h-4,bone);
      const v=(s,d)=>F(u-cos(s*PI/8)*span*.45,d,h-5.7+sin(s*PI/8)*3.84);
      for(let i=0;i<8;i++) {
        for(const d of [-w*.4,w*.4]) {
          const lo=s=>F(u-cos(s*PI/8)*span*.45,d,h-1);
          quad(v(i,d),v(i+1,d),lo(i+1),lo(i),bone);
        }
        quad(v(i,-w*.4),v(i+1,-w*.4),v(i+1,w*.4),v(i,w*.4),cool);
      }
    }
    stats.links++;
  }
  // Route viaducts to existing buildings, even where a terrace has been omitted.
  const terraces=[],links=[];
  function linkToCity(start,target,h,w) {
    const dist=q=>hypot(q[0]-target[0],q[2]-target[2]);
    const end=terraces.reduce((best,b)=>!best||dist(b.p)<dist(best.p)?b:best,null);
    if(!end || dist(end.p)>16.5)return;
    promenade(start,end.p,min(h,end.h-1.25),w);
  }
  // Separate piazzas leave open fingers of cloud between the diagonal transepts.
  for(let side=0;side<4;side++) {
    const theta=side*PI/2,sideFrame=frame(0,0,theta);
    // Connect the lower quarter with a continuous roof garden and a pale
    // balustrade. Viewed from above, these form streets between the campanili.
    const floorY=-14.45;
    for(let k=-6;k<=6;k++){
      const x=k*21.4,level=floorY+.12*Math.cos(k*.73);
      block(sideFrame,x,161.1,21.42,16.15,-32,level-.35,cool,stone);
      block(sideFrame,x,161.1,21.42,16.57,level-.36,level,bone,stone);
      for(const t of [-1,1]){
        block(sideFrame,x,161.1+t*7.92,21.42,.77,level,level+.73,bone,milk);
        block(sideFrame,x,161.1+t*6.42,21.42,.58,level+.01,level+.11,slate,blue);
      }
      const porch=sideFrame(x,153.44,level);
      courses(porch[0],porch[2],theta,8,[[level,1.05,milk],[level+1.37,1.07,bone],[level+1.7,1.14,brass],[level+1.85,.87,patina],[level+3,.16,gold],[level+3.45,0,gold]],true);
      const F=frame(porch[0],porch[2],theta);
      for(const step of [-1,1])for(const j of [3.35,6.03,8.71]){
        const [xx,,zz]=F(step*j,1.19,0),height=3.4+.66*sin(j+k*1.45);
        courses(xx,zz,theta,7,[[level,.57,green],[level+.87,.92,green],[level+height*.74,.57,leaf],[level+height,0,leaf]],true);
        stats.cypresses++;
      }
    }
    for(let row=0;row<2;row++) {
      let last=null;
      for(let i=0;i<15;i++){
        const u=(i-7)*21.4+range(-2.8,2.8),v=row?range(174,185):range(159.5,163.45);
        const p=sideFrame(u,v,0),x=p[0],z=p[2],nearBase=x*z>0 && abs(u)>78;
        if(!row && (abs(u)>139 || (i+side*2)%5===0)){last=null;continue}
        if(row && rnd()<.22){last=null;continue}
        const angle=theta+range(-.10,.10),h=row?range(-22.4,-18.4):range(-12.44,-7.6);
        const w=range(12.7,18.2),d=range(7.75,11.4);
        const rank=(!row&&nearBase)?0:(i%3===1?2:i%3===2?1:0);
        const F=frame(x,z,angle);
        block(F,0,0,w+3,d+3.4,-32,h-6.3,cool,bone);
        block(F,0,0,w+3.4,d+3.9,h-6.3,h-5.76,stone,milk);
        stats.terraces++;
        chapel(x,z,angle,w,d,h,rank);
        if(last&&rnd()<.81)promenade(last.p,p,min(h,last.h)-3.3,range(2.5,3.8));
        if(row)terraces.push({p,h});
        if(!row&&i%4===2)links.push([p,sideFrame(u+range(-9,9),v+31,0),h-4.6,3.6]);
        if(!row && i%3!==0) for(let j=0;j<3;j++){
          const [tx,,tz]=F((j-1)*3.1,-d*.5-1.23,0),y=h-5.67;
          const height=range(3.7,5.1);
          courses(tx,tz,angle,7,[[y,.35,green],[y+.77,.82,green],
            [y+height*.66,.62,leaf],[y+height,0,leaf]],true);
          stats.cypresses++;
        }
        last={p,h};
      }
    }
  }
  for(const link of links)linkToCity(...link);
  // Two independent cathedral lanterns frame the corners opposite the spawns.
  for(const sign of [-1,1]){
    const x=sign*151,z=-sign*151,theta=-PI/4,F=frame(x,z,theta);
    courses(x,z,theta,16,[[-32,11,cool],[-13,11,bone],[-12,12,milk],[-11,12,stone],
      [-10.6,10.4,brass],[-10.2,10.4,milk]]);
    lantern(x,z,theta,-6.8,6.84,true);
    for(const s of [-1,1]){
      const [px,,pz]=F(0,s*9.06,0);
      lantern(px,pz,theta,-6.3,2.46,false);
      linkToCity(F(0,s*8,0),F(0,s*39,0),-12.4,3.23);
    }
  }
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  geo.setIndex(indices);geo.computeVertexNormals();geo.computeBoundingBox();geo.computeBoundingSphere();
  const material=arenaLit162({vertexColors:true});
  material.name='Laterano216 / cathedral close in cloud';material.userData.cliff216=true;
  const mesh=new THREE.Mesh(geo,material);
  mesh.name='Arena / Laterano216 outer arcade and cloud city';
  mesh.castShadow=false;mesh.receiveShadow=true;mesh.userData.arkOwned=true;
  mesh.userData.providesConcealment=false;mesh.userData.cliff216=true;mesh.raycast=()=>{};
  for(const child of root.children){
    if(!child.isMesh)continue;
    if(child.userData?.city187Boundary?.decorativeOnly ||
       child.name==='Arena182 / low continuous perimeter wall' ||
       child.name==='Sanctuary185 / dressed platform fascia'){
      if(child.visible)stats.hidden.push(child.name);
      child.visible=false;
    }
  }
  root.add(mesh);
  if(typeof performanceBatchMesh167==='function')performanceBatchMesh167(mesh);
  stats.triangles=indices.length/3;stats.drawCalls=1;
  stats.minY=geo.boundingBox.min.y;stats.maxY=geo.boundingBox.max.y;
  root.userData.lateranoSkyline216=stats;
  return stats;
}

