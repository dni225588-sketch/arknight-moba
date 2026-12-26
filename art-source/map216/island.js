// 云冠圣庭 · Floating basalt shelf. Build after City187/Board188, before foliage.
// All dimensions are in world units. This replaces only the render batches of
// the outer parapet. The ring, original meshes and navigation are never edited.
function island216(root) {
  if (!root || root.userData.island216) return root?.userData?.island216;
  const boundary = root.userData.city187Boundary;
  if (!boundary?.loops || boundary.sampleInterval) return null;
  const ring = boundary.loops.find(q => q.width === 0)?.points;
  const lip = boundary.loops.find(q => q.width === 2.65)?.points;
  if (!ring || ring.length < 3 || !lip || lip.length !== ring.length) return null;
  const {cos,sin,hypot,PI,min,max,floor,abs} = Math, tau = PI*2;
  let seed=61977;
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296;
  const range=(a,b)=>a+(b-a)*random(), pick=a=>a[floor(random()*a.length)];
  const mix=(a,b,t)=>a+(b-a)*t, clamp=(v,a,b)=>max(a,min(b,v));
  const n=ring.length, path=[], lengths=[0];
  for(let i=0;i<n;i++){
    const a=ring[i], b=ring[(i+1)%n], len=hypot(b.x-a.x,b.z-a.z);
    if(len<1e-6)return null;
    path.push({a,b,len,l:lip[i],r:lip[(i+1)%n]});lengths.push(lengths[i]+len);
  }
  const length=lengths[n];
  function sample(s){
    s=(s%length+length)%length;
    let lo=0,hi=n;
    while(lo+1<hi){const k=(lo+hi)>>1;if(lengths[k]<=s)lo=k;else hi=k}
    const {a,b,len,l,r}=path[lo],u=(s-lengths[lo])/len;
    return {x:mix(a.x,b.x,u),z:mix(a.z,b.z,u),lx:mix(l.x,r.x,u),lz:mix(l.z,r.z,u)};
  }
  function frame(s){
    const p=sample(s),a=sample(s-3.2),b=sample(s+3.2);
    const dx=b.x-a.x,dz=b.z-a.z,d=hypot(dx,dz)||1;
    p.nx=dz/d;p.nz=-dx/d;
    return p;
  }
  function signedDistance(x,z){
    let best=Infinity,inside=false;
    for(let i=0;i<n;i++){
      const {a,b,len}=path[i],dx=b.x-a.x,dz=b.z-a.z;
      if((a.z>z)!==(b.z>z)&&x<a.x+dx*(z-a.z)/dz)inside=!inside;
      const t=clamp(((x-a.x)*dx+(z-a.z)*dz)/(len*len),0,1);
      const px=a.x+t*dx-x,pz=a.z+t*dz-z;
      best=min(best,px*px+pz*pz);
    }
    return Math.sqrt(best)*(inside?-1:1);
  }
  const palette=s=>s.split(' ').map(hex=>arenaColor161('#'+hex));
  const green=palette('566d41 6c834b 778949 566d3e 637b45 788b51 657b47 536a43 627a49');
  const lichen=palette('90a259 9daa61 728a4c 829b55 778c54 899756');
  const basalt=palette('395956 395657 425b5a 354e4d 405b58 405a5a 405757 375254 496463');
  const cleft=palette('243f44 294447 294447 354e51 2d4949 304c50');
  const chips=palette('6b806c 657965 506960 577067 688276');
  const shade=(rgb,s)=>[rgb[0]*s,rgb[1]*s,rgb[2]*s];
  const positions=[],colors=[],idx=[],candidates=[],stones=[];
  const stats={columns:0,blocks:0,splinters:0,pebbles:0,hidden:[],length,drawCalls:1,
    collisionChanged:false,providesConcealment:false,decorativeOnly:true};
  function vertex(a,rgb){positions.push(a[0],a[1],a[2]);colors.push(rgb[0],rgb[1],rgb[2])}
  function tri(a,b,c,A,B=A,C=A){
    const j=positions.length/3;
    vertex(a,A);vertex(b,B);vertex(c,C);idx.push(j,j+1,j+2);
  }
  function quad(a,b,c,d,A,B=A,C=A,D=A){
    const j=positions.length/3;
    vertex(a,A);vertex(b,B);vertex(c,C);vertex(d,D);idx.push(j,j+1,j+2,j,j+2,j+3);
  }
  // A closed, irregular bed behind the larger stones covers gaps even at
  // acute corners. Its first two rows use the original inner and floor loops.
  const skirt=[];
  for(let i=0;i<n;i++){
    const span=path[i].len,parts=Math.ceil(span/2.6);
    for(let j=0;j<parts;j++){
      const s=lengths[i]+span*j/parts,p=frame(s),u=range(2.65,3.75);
      const ledge=range(.05,.19),d=range(6.55,7.65);
      skirt.push([
        [p.x,.046,p.z],
        [p.lx,ledge,p.lz],
        [p.lx+p.nx*u,-range(.54,.88),p.lz+p.nz*u],
        [p.x+p.nx*d,-range(2.3,4.2),p.z+p.nz*d],
        [p.x+p.nx*(d-1.25),-range(8.5,13.4),p.z+p.nz*(d-1.25)],
        [p.x-p.nx*1.9,-range(18,24),p.z-p.nz*1.9],
        [p.x*.77,-range(29,36),p.z*.77]
      ]);
    }
  }
  for(let i=0;i<skirt.length;i++){
    const a=skirt[i],b=skirt[(i+1)%skirt.length];
    const tint=[shade(pick(green),.92),pick(green),shade(pick(green),.62),pick(cleft),pick(cleft),pick(cleft),pick(basalt)];
    for(let j=0;j<a.length-1;j++)quad(a[j],b[j],b[j+1],a[j+1],tint[j],tint[j],tint[j+1],tint[j+1]);
  }
  // Each stone has its own fractured silhouette, bevel width, strata height,
  // lean, and hanging termination. Facets share vertices only within a face.
  function rock(x,z,r,y,depth,mode,axis,clearance) {
    const big=mode===0||mode===1, tiny=mode===3;
    const sides=tiny?5:random()<.65?6:pick([5,7,8]);
    const rot=random()*tau,stretch=big?range(.81,1.03):range(.68,1.04);
    const bend=range(-.12,.12),flat=mode===0?range(.65,.82):range(.59,.83);
    const cx=range(-.12,.12)*r,cz=range(-.12,.12)*r;
    const moss=mode!==2||random()>.36;
    const surface=moss?pick(green):pick(chips),rim=moss?pick(lichen):pick(chips);
    const rockSide=pick(basalt),baseSide=pick(cleft),footHeight=range(.58,1.12)*r;
    const slant=range(.12,.44),shiftX=cos(axis),shiftZ=sin(axis);
    const facet=[],tip=[x+cx,y,z+cz],topRing=[];
    const nudge=depth*range(.024,.063),lean=range(-.1,.1)*r;
    const exposure=range(.75,1.12),l=range(.64,.91);
    let maxD=0;
    for(let i=0;i<sides;i++){
      const a=rot+(i+range(-.105,.105))*tau/sides,len=r*range(.88,1.09);
      const U=cos(a)*len*stretch,V=sin(a)*len;
      const dx=U*shiftX-V*shiftZ,dz=U*shiftZ+V*shiftX;
      const edge=range(.86,1.06),cap=flat*edge;
      const drop=(slant*(1.08+.38*cos(a*2+rot))+random()*.11)*r*.5;
      const head=[x+dx*cap,y-drop,z+dz*cap];
      const brow=[x+dx*edge,y-r*range(.27,.54)-drop*.41,z+dz*edge];
      const shoulder=[x+dx*(edge+.045)-shiftX*.12,y-footHeight,z+dz*(edge+.045)-shiftZ*.12];
      const step=range(.86,1.025);
      const knee=[x+dx*step+dz*bend,y-depth*range(.46,.7),z+dz*step-dx*bend];
      const end=[x+dx*l-shiftX*nudge+lean,y-depth*range(.90,1.015),z+dz*l-shiftZ*nudge-lean];
      maxD=max(maxD,hypot(dx*edge,dz*edge));
      topRing.push(head);
      facet.push({head,brow,shoulder,knee,end});
    }
    for(let i=0;i<sides;i++){
      const a=facet[i],b=facet[(i+1)%sides],light=range(.86,1.14);
      const upper=shade(surface,light),outer=shade(surface,light*.69);
      const t=shade(rockSide,range(.70,1.19)*exposure);
      const shadow=shade(baseSide,range(.73,1.17));
      tri(tip,b.head,a.head,shade(rim,1.03),upper,shade(upper,.92));
      quad(a.head,b.head,b.brow,a.brow,upper,upper,outer,shade(outer,.86));
      if(tiny){
        quad(a.brow,b.brow,b.end,a.end,t,t,shadow,shadow);continue;
      }
      if(i%3===0){
        tri(a.brow,b.brow,b.shoulder,shade(t,.86),shade(t,.84),t);
        tri(a.brow,b.shoulder,a.shoulder,shade(t,.7),shade(t,.75),shade(t,.9));
      }else quad(a.brow,b.brow,b.shoulder,a.shoulder,shade(t,.75),shade(t,.75),t,t);
      const low=shade(t,range(.76,.94));
      quad(a.shoulder,b.shoulder,b.knee,a.knee,t,t,low,low);
      quad(a.knee,b.knee,b.end,a.end,low,low,shadow,shadow);
    }
    if(!tiny) {
      const floor=[x-shiftX*nudge,y-depth-range(.4,2.9),z-shiftZ*nudge];
      for(let i=0;i<sides;i++)tri(floor,facet[i].end,facet[(i+1)%sides].end,baseSide);
    }
    if(big || mode===2){
      const radius=clamp(r*range(.74,.98),1.8,2.90);
      stones.push({tip,topRing,x,z,y,r:maxD*1.1});
      if(big&&clearance>1.97)candidates.push({x:tip[0],y,z:tip[2],r:min(radius,clearance-.11)});
    }
    if(tiny)stats.pebbles++;else if(mode===2)stats.splinters++;else if(mode===1)stats.columns++;else stats.blocks++;
  }
  // Two independent, interwoven courses. Their large-scale waves are offset,
  // leaving groups of pronounced organ-pipe crags and quieter mossy shelves.
  for(let row=0;row<2;row++){
    let s=row?1.8:0;
    while(s<length){
      const wav=sin(tau*7*s/length+.7*row)*.49+sin(tau*23*s/length)*.31+sin(tau*41*s/length-.5)*.20;
      const p=frame(s),a=Math.atan2(p.nz,p.nx);
      const out=row?range(7.05,8.55)+wav*.56:range(2.75,3.85)+.28*wav;
      const x=p.x+out*p.nx,z=p.z+out*p.nz,d=signedDistance(x,z);
      const r=min(row?range(2.70,4.33):range(2.6,3.73),d*.84,row?max(2.52,12.13-d):3.72);
      if(r>1.26){
        const y=row?range(-.47,2.04)+wav*1.12:range(.52,1.39)+wav*.35;
        const depth=row?range(13.25,30.5)+wav*3.8:range(9.6,20.6);
        rock(x,z,r,y,depth,row,a,d);
        if(row&&random()<.57){
          const side=range(-2.1,2.1),outset=range(1.23,2.32);
          const px=x+outset*p.nx+side*p.nz,pz=z+outset*p.nz-side*p.nx;
          rock(px,pz,range(1.25,2.28),y-range(.75,4.5),range(6.8,17.3),2,a,0);
        }
        if(!row&&random()<.65){
          const side=range(-1.6,1.6),inset=range(1.4,2.26);
          const px=x-inset*p.nx+side*p.nz,pz=z-inset*p.nz-side*p.nx;
          const reach=signedDistance(px,pz);
          if(reach>.57)rock(px,pz,min(reach*.83,range(.65,1.36)),range(.39,.98),2.7,3,a,0);
        }
      }
      s+=row?range(3.28,4.96):range(2.88,4.25);
    }
  }
  // Register a trunk only on the visible stone. The centre vertex is the
  // highest point of its own cap; reject any point covered by an adjacent one.
  function covered(p){
    for(const b of stones){
      const dx=b.x-p.x,dz=b.z-p.z;
      if(b.y<=p.y||dx*dx+dz*dz>b.r*b.r)continue;
      const [x,y,z]=b.tip,px=p.x-x,pz=p.z-z;
      for(let i=0;i<b.topRing.length;i++){
        const a=b.topRing[i],c=b.topRing[(i+1)%b.topRing.length],
          u=a[0]-x,v=a[2]-z,w=c[0]-x,t=c[2]-z,det=u*t-w*v;
        if(abs(det)<1e-8)continue;
        const s=(px*t-pz*w)/det,q=(pz*u-px*v)/det;
        if(s>=0&&q>=0&&s+q<=1&&y+s*(a[1]-y)+q*(c[1]-y)>p.y+.002)return true;
      }
    }
    return false;
  }
  const sites=[];
  for(const p of candidates) {
    if(p.r<1.8||p.y<-.50||covered(p))continue;
    if(sites.some(q=>(q.x-p.x)**2+(q.z-p.z)**2<2.22**2))continue;
    sites.push(p);
  }
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  geo.setIndex(idx);geo.computeVertexNormals();geo.computeBoundingBox();geo.computeBoundingSphere();
  const material=arenaLit162({vertexColors:true});
  material.name='Cloudcourt216 / basalt with moss';material.userData.cliff216=true;
  const mesh=new THREE.Mesh(geo,material);
  mesh.name='Arena / island216 suspended basalt shelf';
  mesh.castShadow=false;mesh.receiveShadow=true;mesh.userData.arkOwned=true;
  mesh.userData.providesConcealment=false;mesh.userData.cliff216=true;mesh.raycast=()=>{};
  for(const child of root.children){
    if(!child.isMesh)continue;
    if(child.userData?.city187Boundary?.decorativeOnly ||
       child.name==='Arena182 / low continuous perimeter wall' ||
       child.name==='Sanctuary185 / dressed platform fascia') {
      if(child.visible)stats.hidden.push(child.name);
      child.visible=false;
    }
  }
  root.add(mesh);
  if(typeof performanceBatchMesh167==='function')performanceBatchMesh167(mesh);
  stats.triangles=idx.length/3;stats.treesAvailable=sites.length;
  stats.minY=geo.boundingBox.min.y;stats.maxY=geo.boundingBox.max.y;
  root.userData.rimSites216=sites;
  root.userData.island216=stats;
  return stats;
}

