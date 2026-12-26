// MAP-216-19 · Laterano. Every parapet is built off a copy of the live
// collision outline. No new obstacle, brush, navigation or vision entry.
function lateranoGardens216(root) {
  if (!root || root.userData.lateranoGardens216) return root?.userData?.lateranoGardens216;
  const city=root.userData.jungle188, church=root.userData.church186;
  if (!city?.walls?.length || !church?.walls?.length) return;
  const ids=new Set(church.walls.map(w=>w.id));
  const targets=MAP.walls23.filter(w=>ids.has(w.id) && ['jungle','objective'].includes(w.layout185?.kind)
    && w.collision!==false && w.blocking28!==false && w.points?.length>2);
  if (!targets.length) return;
  const report={walls:0,trees:0,shrubs:0,chapels:0,flowers:0,arcades:0,triangles:0,drawCalls:0,
    hidden:[],objectives:[],collisionChanged:false,decorativeOnly:true};
  const masonry=arenaBatch161(), plants=arenaBatch161(), colors=new Map();
  const {sin,cos,PI,hypot,min,max,floor}=Math;
  let seed=1254216;
  const rnd=()=>(seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296;
  const pick=a=>a[floor(rnd()*a.length)];
  function color(hex) {
    if(!colors.has(hex)) colors.set(hex,arenaColor161('#'+hex));
    return colors.get(hex);
  }
  const tint=(c,k)=>[c[0]*k,c[1]*k,c[2]*k];
  const [foot,base,stone,cream,bronze,gilt,ink,copper,lawn]=
    ['596264','938d7b','bdb59e','d5cbb3','886138','d5a955','263e44','386d7f','425f3d'].map(color);
  const greens=['416c45','53834b','72964f','2c7055','577744','779d51','48784e'].map(color);
  const tall=['205248','275945','2c6044','356044'].map(color);
  function join(b,a,d,c,fleck=0) {
    for(let i=0;i<a.length;i++){
      const j=(i+1)%a.length, paint=fleck?tint(c,1+fleck*(rnd()-.5)):c;
      b.tri(a[i],d[i],d[j],paint); b.tri(a[i],d[j],a[j],paint);
    }
  }
  function cap(b,a,x,y,z,c) {
    for(let i=0;i<a.length;i++) b.tri(a[i],[x,y,z],a[(i+1)%a.length],c);
  }
  function ring(x,y,z,r,n,phase=0) {
    return Array.from({length:n},(_,i)=>[x+r*cos(phase+i*2*PI/n),y,z+r*sin(phase+i*2*PI/n)]);
  }
  function lathe(x,y,z,n,profile,top) {
    let prev;
    for(const [dy,r,c] of profile){
      const next=ring(x,y+dy,z,r,n,PI/n);
      if(prev) join(masonry,prev,next,c,.09);
      prev=next;
    }
    if(top)cap(masonry,prev,x,prev[0][1],z,top);
  }
  // Arcaded belvedere. The open drum, individual colonnettes and narrow
  // brass ribs give the copper cupola a readable silhouette from both views.
  function pavilion(x,y,z,r) {
    lathe(x,y,z,8,[[0,r],[.25,r,base],[.34,.93*r,cream],[.45,.93*r,bronze],[.51,.84*r,cream]],stone);
    for(let i=0;i<8;i++){
      const a=PI/8+i*PI/4, u=x+.68*r*cos(a),v=z+.68*r*sin(a);
      lathe(u,y,v,6,[[.51,.23],[.71,.23,cream],[.82,.15,gilt],[2.12,.15,cream],[2.28,.25,stone]],null);
    }
    lathe(x,y,z,8,[[.51,.34*r],[2.28,.34*r,ink]],null);
    lathe(x,y,z,16,[[2.23,.78*r],[2.38,.9*r,stone],[2.53,.9*r,gilt],[2.6,.78*r,cream],
      [2.94,.77*r,ink],[3.53,.66*r,copper],[4.02,.44*r,copper],[4.26,.15*r,copper],
      [4.34,.16*r,gilt],[4.47,.08*r,bronze],[5.08,.025,gilt]],gilt);
    for(let i=0;i<8;i++){
      const a=PI/16+i*PI/4;
      let prev;
      for(const [h,k] of [[2.62,.79],[2.94,.78],[3.53,.67],[4.02,.45],[4.28,.15]]){
        const next=[-.047,.047].map(t=>[x+k*r*cos(a)-t*sin(a),y+h,z+k*r*sin(a)+t*cos(a)]);
        if(prev){
          masonry.tri(prev[0],next[0],next[1],gilt);
          masonry.tri(prev[0],next[1],prev[1],gilt);
        }
        prev=next;
      }
    }
    report.chapels++;
  }
  function foliage(x,y,z,r,h,c,slender,angle) {
    const n=slender?9:8,ph=rnd()*PI;
    const shape=slender?[[.04,.48,.42],[.24,1,.72],[.58,.81,.94],[.84,.44,1.14]]:
      [[.02,.83,.52],[.71,1,.84],[.94,.82,1.14]];
    let prev;
    for(const [dy,k,light] of shape) {
      const next=Array.from({length:n},(_,i)=>{
        const a=i*2*PI/n+ph,f=k*r*(.91+.16*rnd());
        let u=f*cos(a),v=f*sin(a);
        if(!slender){
          u=f*[.94,.69,-.69,-.94,-.94,-.69,.69,.94][i];
          v=f*[.38,.7,.7,.38,-.38,-.7,-.7,-.38][i];
        }
        return [x+u*cos(angle)-v*sin(angle),y+h*dy+h*(rnd()-.5)*.065,z+u*sin(angle)+v*cos(angle)];
      });
      if(prev)join(plants,prev,next,tint(c,light),.32);
      prev=next;
    }
    cap(plants,prev,x,y+h,z,tint(c,1.27));
    if(slender)report.trees++;else report.shrubs++;
  }
  function flowers(x,y,z,r) {
    const c=pick([color('f4cb59'),color('f1a636'),color('ffebbd'),color('f1efda'),color('ffae86'),color('e18170')]);
    for(let i=0;i<5;i++){
      const a=2*PI*i/5, j=.18+.15*rnd(),u=x+r*.52*cos(a),v=z+r*.38*sin(a);
      const h=y+.05*rnd();
      const rim=ring(u,h,v,j,5,a);
      cap(plants,rim,u,h+j*.68,v,tint(c,.82+rnd()*.32));
      for(let k=0;k<rim.length;k++)plants.tri(rim[k],rim[(k+1)%5],[u,h-.17,v],tint(c,.63));
      report.flowers++;
    }
  }
  function terrace(ps,y) {
    const count=ps.length, edges=ps.map((a,i)=>{
      const b=ps[(i+1)%count],dx=b.x-a.x,dz=b.z-a.z,l=hypot(dx,dz)||1;
      return {x:dx/l,z:dz/l,l};
    });
    const normals=ps.map((p,i)=>{
      const a=edges[(i+count-1)%count],b=edges[i],s=max(.67,1+a.x*b.x+a.z*b.z);
      return {x:-(a.z+b.z)/s,z:(a.x+b.x)/s,k:min(1,a.l*1.1,b.l*1.1)};
    });
    const loop=(h,d)=>ps.map((p,i)=>{
      const n=normals[i];return [p.x+d*n.x*n.k,h,p.z+d*n.z*n.k];
    });
    let prev=loop(.369,0);
    for(const [h,d,c] of [[.39,0,foot],[.51,.1,base],[.62,.1,cream],[.72,.2,bronze],
      [y-.52,.2,stone],[y-.39,.08,cream],[y-.23,.08,bronze],[y-.14,0,gilt],
      [y,0,cream],[y,.4,cream],[y-.045,.49,bronze],[y-.11,.59,stone]]){
      const next=loop(h,d);join(masonry,prev,next,c,.065);prev=next;
    }
    masonry.poly(ps,y-.117,lawn);
    for(let i=0;i<count;i++){
      const p=ps[i],e=edges[i],m=floor(e.l/2.18);
      for(let j=0;j<m;j++){
        const t=e.l*(j+.5)/m,w=min(.74,e.l/m*.34);
        const at=(u,h,d)=>[p.x+e.x*(t+u)-e.z*d,h,p.z+e.z*(t+u)+e.x*d];
        // Pointed, inset-looking blind arches, with an individual metal key.
        const arch=(k,d,c)=>{
          const o=at(0,1.1,d),a=[[-w*k,.74],[w*k,.74],[w*k,y-.97],[w*.64*k,y-.78],[0,y-.55-(1-k)*.64],[-w*.64*k,y-.78],[-w*k,y-.97]];
          for(let q=0;q<a.length;q++)masonry.tri(o,at(...a[(q+1)%a.length],d),at(...a[q],d),c);
        };
        arch(1,.175,cream);arch(.78,.154,base);arch(.65,.133,foot);
        masonry.tri(at(-.12,y-.61,.11),at(0,y-.86,.11),at(.12,y-.61,.11),gilt);
        report.arcades++;
      }
    }
    return edges;
  }
  for(const w of targets){
    const exact=forestClean185(w.points.map(({x,z})=>({x,z})));
    // Keep the collision outline legible at shoe height. The raised cornice
    // follows the inscribed chamfer, so no stair-stepped white border remains.
    const lower=exact.map(p=>[p.x,-.21,p.z]),lip=exact.map(p=>[p.x,.37,p.z]);
    join(masonry,lower,lip,foot);masonry.poly(exact,.37,base);
    const ps=churchBoundary186(exact,exact);
    if(ps.length<3)continue;
    const y=2.3+rnd()*.51,edges=terrace(ps,y),roof=y-.104,spots=[],used=[];
    const court=w.layout185.kind==='objective'?lateranoPitPlan216(w,roof):null;
    if(court)report.objectives.push(court);
    const xs=ps.map(p=>p.x),zs=ps.map(p=>p.z),x1=max(...xs),z1=max(...zs);
    for(let x=min(...xs)+.6;x<x1;x+=1.06) for(let z=min(...zs)+.6;z<z1;z+=1.06){
      const p={x:x+.48*rnd(),z:z+.48*rnd()};
      if(!Arena160.inside(p,ps))continue;
      const d=cityEdgeDistance187(p,ps);
      if(d>1.04)spots.push({...p,d,weight:d+.91*rnd()});
    }
    spots.sort((a,b)=>b.weight-a.weight);
    const best=spots[0];
    if(best && best.d>3.17 && report.chapels<8 && (report.walls%5===1 || w.layout185.kind==='objective')){
      const r=min(3.25,best.d-.62);
      // The pit's twin bell towers occupy this socket. Keep the random sequence
      // for all other gardens identical to the previous edition.
      const at=masonry.p.length;
      pavilion(best.x,roof,best.z,r);used.push({...best,r:r+.23});
      if(court){masonry.p.length=masonry.c.length=at;masonry.u.length=at/3*2;}
    }
    let trees=0;
    for(const {x,z,d} of spots){
      let r=min(d-.46,1.59+.66*rnd());
      for(const o of used)r=min(r,hypot(x-o.x,z-o.z)-o.r*.86);
      if(r<.79)continue;
      let a=0,dist=Infinity;
      for(let j=0;j<ps.length;j++){
        const e=edges[j],u=x-ps[j].x,v=z-ps[j].z,t=min(e.l,max(0,u*e.x+v*e.z));
        const ds=(u-e.x*t)**2+(v-e.z*t)**2;
        if(ds<dist){a=Math.atan2(e.z,e.x);dist=ds;}
      }
      const c=pick(greens),h=.68+r*.47+rnd()*.43;
      const skip=court && lateranoReserved216(court,x,z,r);
      const mark=skip?[plants.p.length,report.trees,report.shrubs,report.flowers]:null;
      const tree=r>1.05 && trees<4 && (trees===0 || rnd()<.17);
      cap(plants,ring(x,roof,z,r*1.03,8,a),x,roof,z,color('364f36'));
      foliage(x,roof,z,r,h,c,false,a);
      if(tree){
        foliage(x,roof+.46,z,min(1.16,r*.7),3.7+2.4*rnd(),pick(tall),true,a);
        trees++;
      } else if(rnd()<.27)flowers(x,roof+h,z,r);
      if(skip){
        plants.p.length=plants.c.length=mark[0];plants.u.length=mark[0]/3*2;
        [report.trees,report.shrubs,report.flowers]=mark.slice(1);
      }
      used.push({x,z,r});
    }
    report.walls++;
  }
  report.chapels-=report.objectives.length;
  // One small repeat tile for the clipped hedges. Skewing the UVs vertically
  // also gives the cypress spires fine leaf detail when the camera is low.
  function gardenMaterial(b){
    if(b!==plants || typeof document==='undefined')return arenaLit162({vertexColors:true});
    const tile=document.createElement('canvas');tile.width=tile.height=256;
    const ctx=tile.getContext('2d');
    ctx.fillStyle='#e3e3e3';ctx.fillRect(0,0,256,256);
    for(let j=0;j<2900;j++){
      const x=256*rnd(),z=256*rnd(),a=rnd()*PI,r=1+rnd()*4.8,v=floor(140+115*rnd());
      ctx.fillStyle='rgba('+v+','+v+','+v+',.75)';
      ctx.beginPath();ctx.ellipse(x,z,r,r*.4,a,0,PI*2);ctx.fill();
    }
    for(let i=0,j=0;i<b.p.length;i+=3,j+=2){
      b.u[j]=(b.p[i]+.36*b.p[i+1])/7;
      b.u[j+1]=(b.p[i+2]-.62*b.p[i+1])/7;
    }
    const map=arenaTexture161(tile);map.wrapS=map.wrapT=THREE.RepeatWrapping;
    return arenaLit162({vertexColors:true,map});
  }
  for(const [b,name] of [[masonry,'Laterano / arcades, cornices and cupolas'],[plants,'Laterano / parterres and cypresses']]){
    if(!b.p.length)continue;
    const mesh=b.mesh(root,gardenMaterial(b),name);
    mesh.userData.providesConcealment=false;
    mesh.castShadow=true;mesh.receiveShadow=true;
    if(typeof performanceBatchMesh167==='function')performanceBatchMesh167(mesh);
    report.triangles+=b.p.length/9;report.drawCalls++;
  }
  if(report.walls===targets.length){
    for(const name of ['City188 / white jungle coping and carved height nodes','Sanctuary / sculpted parapets and pit crests',
      'Church186 / original church modules','Church186 / sealed native stone terraces','Sanctuary / tapered wall foot']){
      const obj=root.getObjectByName(name);
      if(obj){obj.visible=false;obj.castShadow=false;report.hidden.push(name);}
    }
  }
  root.userData.lateranoGardens216=report;
  return report;
}
