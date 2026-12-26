// 云冠圣庭 · The cosmetic pass uses the native surface atlas and the original city meshes.
// All coordinates originate in the live board. No per-frame simulation or collision edits.
function crownActive216(map) {
  return map?.id==='sanctuary-forest-185' && !!map.layout185 && MAP_ART184.active==='crown216';
}
function gardenFloor216(c,map) {
  c.save();
  const H=map.halfX,D=2*H, tau=Math.PI*2, {cos,sin}=Math;
  let seed=216013;
  const rnd=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  const pick=a=>a[Math.floor(rnd()*a.length)];
  const cv=n=>{const a=document.createElement('canvas');a.width=a.height=n;return a};
  const line=(points,closed=true)=>{
    c.beginPath();for(let i=0;i<points.length;i++){const p=points[i];i?c.lineTo(p.x,p.z):c.moveTo(p.x,p.z)}
    if(closed)c.closePath();
  };
  function stroke(w,color){c.strokeStyle=color;c.lineWidth=w;c.stroke()}
  function fill(color){c.fillStyle=color;c.fill()}
  const ellipse=(x,y,w,h,angle,cl)=>{c.beginPath();c.ellipse(x,y,w,h,angle,0,tau);fill(cl)};
  const ring=(r,w,col,a=0,b=tau)=>{c.beginPath();c.arc(0,0,r,a,b);stroke(w,col)};
  function wash(x,z,r,center,edge) {
    let g=c.createRadialGradient(x,z,0,x,z,r);g.addColorStop(0,center);g.addColorStop(.64,edge);g.addColorStop(1,'rgba(45,69,45,0)');
    c.fillStyle=g;c.fillRect(x-r,z-r,2*r,2*r)
  }
  // Multiple bands of value noise keep the large light shapes independent of blade-sized grain.
  const dist=gardenPaths216(map,768),field=cv(768),p=field.getContext('2d'),t=p.createImageData(768,768);
  const noise=[12,26,87,244].map(n=>{
    let raw=Float32Array.from({length:(n+1)**2},()=>rnd()-.5);
    return (i,j)=>{
      let x=i*n/768,z=j*n/768,xi=x|0,zi=z|0,off=xi+zi*(n+1);
      x-=xi;z-=zi;x=x*x*(3-2*x);z=z*z*(3-2*z);
      return (1-z)*((1-x)*raw[off]+x*raw[off+1])+z*((1-x)*raw[off+n+1]+x*raw[off+n+2]);
    }
  });
  for(let z=0,i=0;z<768;z++)for(let x=0;x<768;x++,i+=4){
    let warm=noise[0](x,z),a=noise[1](x,z),b=noise[2](x,z),d=noise[3](x,z);
    const v=warm*26+a*19+b*12+d*9+(rnd()-.5)*7;
    t.data[i]=103+v*.81+warm*25+a*10;t.data[i+1]=132+v*.84+warm*4;t.data[i+2]=99+v*.69-warm*15-b*5;t.data[i+3]=255;
    const radius=dist[i>>2]+a*3.45+b*2.82+d*2.5;
    const path=Math.max(0,Math.min(1,(radius-2.05)/5.6))*Math.max(.15,Math.min(1,(17.8-radius)/5));
    const dust=.59*path*(.82+warm*.36+b*.42);
    t.data[i]+=(172+v-t.data[i])*dust;t.data[i+1]+=(153+v*.72-t.data[i+1])*dust;t.data[i+2]+=(97+v*.81-t.data[i+2])*dust;
  }
  p.putImageData(t,0,0);c.drawImage(field,-H,-H,D,D);
  const moss=VERDANT185.mossTexture?.image;
  if(moss?.width){
    let a=c.createPattern(moss,'repeat');a.setTransform(new DOMMatrix().rotate(17).scale(34/moss.width));
    c.save();c.globalCompositeOperation='soft-light';c.globalAlpha=.47;c.fillStyle=a;c.fillRect(-H,-H,D,D);c.restore();
  }
  c.lineJoin=c.lineCap='round';
  // Inner gardens have sunny worn paths, fading into cooler wall footings.
  for(const lane of map.lanes){
    line(lane.points,false);stroke(21,'rgba(225,205,136,.11)');stroke(17.4,'rgba(225,197,131,.18)');
    stroke(14.4,'rgba(193,170,115,.55)');stroke(13.2,'#877c54');stroke(12.74,'#ceb384');stroke(12.26,'#69664b');
  }
  for(const s of map.surfaces28.filter(s=>s.kind==='river')){
    const edge=arenaRiverOutline162(s.points);
    line(edge);stroke(9,'rgba(31,86,68,.20)');stroke(6.5,'rgba(38,79,62,.24)');stroke(4.1,'#929868');stroke(2.9,'#c3b78c');stroke(1.7,'#739b86');fill('#438d82');
    for(let i=0;i<edge.length;i+=2){
      const u=edge[i],v=edge[(i+1)%edge.length],ang=Math.atan2(v.z-u.z,v.x-u.x);
      if(rnd()<.52)continue;
      for(let j=0;j<5;j++){
        let w=.17+rnd()*.56,x=u.x+(rnd()-.5)*4.8,z=u.z+(rnd()-.5)*4.8;
        ellipse(x+.09,z+.10,w*1.13,w*.82,ang,'rgba(37,68,54,.65)');
        ellipse(x,z,w,w*.66,ang,pick(['#969677','#c7c2a0','#a5ae93','#d5ca9e','#737f61']));
      }
    }
  }
  for(const w of map.walls23) {
    if(!w.points?.length||w.collision===false||w.layout185?.kind==='highground')continue;
    line(w.points);stroke(10,'rgba(32,77,58,.05)');stroke(6.5,'rgba(30,77,53,.08)');
    stroke(4,'rgba(35,75,49,.13)');stroke(2,'rgba(43,60,37,.45)');fill('#485d43');
  }
  // Tiny stone fragments, thyme, meadow flowers and warm fallen petals. All lie flat.
  for(let i=0;i<2900;i++){
    let x=(rnd()-.5)*D,z=(rnd()-.5)*D,a=rnd()*tau;
    let v=rnd(),petal=v>.84,rock=v<.14,colour=pick(petal?['#ffe9c1','#f4db76','#f4b5a6','#fff3d4']:rock?['#98a38a','#b3b28a','#819275']:['#c7d377','#99bd6a','#658749','#527848']);
    if(petal)ellipse(x,z,.87,.56,a,'rgba(48,92,55,.29)');
    for(let k=0;k<(rock?3:7);k++){
      let f=x+(rnd()-.5)*(petal?1.85:3.9),g=z+(rnd()-.5)*(petal?1.85:3.9),r=rock?.23+rnd()*.32:petal?.09+rnd()*.14:.13+rnd()*.3;
      let angle=a+rnd()*1.6;
      ellipse(f+.06,g+.08,r*1.3,r*.67,angle,'rgba(29,63,43,.45)');
      ellipse(f,g,r,r*(rock?.72:petal?.76:.37),angle,colour);
    }
  }
  for(const q of map.camps) {
    c.save();c.translate(q.x,q.z);
    const hue=q.kind==='red'?'#b85f38':q.kind==='blue'?'#2a8b95':'#647856';
    wash(0,0,10.6,'#b69e68','rgba(193,174,114,.71)');
    const rad=5.35;
    const g=c.createRadialGradient(-1,-1,.3,0,0,rad);
    g.addColorStop(0,'#baa875');g.addColorStop(.8,'#ab9b69');g.addColorStop(1,'#798054');
    ellipse(0,0,rad,rad,0,g);
    for(let k=0;k<18;k++){
      c.rotate(tau/18);if(k%6===0)continue;
      const d=rad+.13*(rnd()-.5);
      ring(d,.94,'#536148',.019,.327);ring(d,.68,pick(['#bfc3a4','#acb695','#d6ccaa']),.03,.31);
      ring(d-.41,.14,'#e8cc8a',.03,.31)
    }
    for(let j=0;j<3;j++){
      c.rotate(tau/3);
      mapArt001Stone(c,[[rad-.91,0],[rad+.05,-.69],[rad+1.12,0],[rad+.05,.69]],hue,'#e0c882',.15);
    }
    for(let k=0;k<38;k++){let a=rnd()*tau,r=rnd()*4.76;ellipse(r*cos(a),r*sin(a),.06+.2*rnd(),.082,a,k%2?'#958557':'#d1ba83')}
    c.restore();
  }
  c.restore();
}
function crownInlay216(ctx,map,size) {
  if(!crownActive216(map))return;
  const k=size/(map.halfX*2),tau=Math.PI*2;
  ctx.save();ctx.translate(size/2,size/2);ctx.scale(k,k);
  for(const [team,towers,core] of [['A',map.towersA,map.allyBase],['E',map.towersE,map.enemyBase]]){
    const light=team==='A'?'#7cddd6':'#ffba90',dark=team==='A'?'#235e6b':'#993f36',mid=team==='A'?'#338e94':'#ce6948';
    for(const q of [...towers,core]){
      ctx.save();ctx.translate(q.x,q.z);
      let big=q===core,R=big?11.9:4.12;
      function arc(r,w,col,a=0,b=tau){ctx.beginPath();ctx.arc(0,0,r,a,b);ctx.strokeStyle=col;ctx.lineWidth=w;ctx.stroke()}
      if(big){
        ctx.save();
        const base=map.surfaces28.find(b=>b.kind==='base'&&Arena160.inside(q,b.points));
        if(base){
          ctx.beginPath();base.points.forEach((p,i)=>i?ctx.lineTo(p.x-q.x,p.z-q.z):ctx.moveTo(p.x-q.x,p.z-q.z));ctx.closePath();ctx.clip();
          const sky=ctx.createRadialGradient(0,0,8,0,0,44);
          sky.addColorStop(0,team==='A'?'rgba(37,119,131,.32)':'rgba(201,93,51,.32)');
          sky.addColorStop(1,team==='A'?'rgba(37,119,131,.035)':'rgba(201,93,51,.035)');
          ctx.fillStyle=sky;ctx.fillRect(-80,-80,160,160);
          ctx.globalAlpha=.83;
          for(let j=0;j<16;j++){
            ctx.rotate(tau/16);
            arc(24,.62,'#a98d5a',.025,.366);arc(23.6,.21,'#f3dfad',.025,.366);
            arc(25.1,.27,dark,.046,.345);
            mapArt001Stone(ctx,[[16.3,0],[21,-1.27],[26.5,0],[21,1.27]],j%2?dark:'#bca36f','#f1d895',.22);
            mapArt001Stone(ctx,[[19.4,0],[21,-.57],[23.1,0],[21,.57]],light,null);
            if(j%2===0){
              mapArt001Stone(ctx,[[28,0],[32,-1.14],[36.28,0],[32,1.14]],'rgba(235,221,180,.35)','#86774e',.21);
              arc(33,.3,'#998359',.10,.69);
            }
          }
        }
        ctx.restore();
        ctx.beginPath();ctx.arc(0,0,R,0,tau);ctx.fillStyle=team==='A'?'rgba(49,122,127,.29)':'rgba(196,101,61,.23)';ctx.fill();
        arc(R-3.8,.24,'#b6995c');arc(R-3.5,.17,'#ffdda0');
      }
      arc(R,big?2.3:1.21,'#4b5c54');arc(R,big?2:.94,'#d1ae70');
      let n=big?16:8;
      for(let j=0;j<n;j++){
        ctx.rotate(tau/n);arc(R,big?1.42:.68,dark,.018,tau/n-.018);
        arc(R,big?.71:.32,j%2?mid:light,.06,tau/n-.06);
        if(big){mapArt001Stone(ctx,[[R-3.74,0],[R-1.05,-.84],[R-.25,0],[R-1.05,.84]],j%2?dark:mid,'#e4c583',.16);}
      }
      ctx.restore();
    }
  }
  CITY_SURFACES187.crownThresholds216 = crownThresholds216(ctx, map);
  ctx.restore();
}
function crown216(root){
  const legacy=root.getObjectByName('Arena / sparse turf and soil transition');
  if(legacy)legacy.visible=false;
  crags216(root);island216(root);
  const sky=cloudSea216(root),canopy=canopy216(root),shrines=shrines216(root);
  const terrain=root.userData.crags216||{};
  const crags={walls:terrain.walls?.length??terrain.walls??terrain.count,faces:terrain.triangles};
  gardenReeds216(root);
  const highland = highland216(root);
  const thresholds = CITY_SURFACES187.crownThresholds216;
  root.userData.crown216={style:'云冠圣庭',revision:'云崖·高地城门',sky,crags,canopy,shrines,highland,thresholds,layoutChanged:false};
  window.__CROWN216={active:true,profile:MAP_ART184.active,map:MAP.id,city:!!root.userData.city187,rimTrees:canopy?.rimTrees,sky:sky.materials,highland,thresholds,layoutChanged:false};
}

