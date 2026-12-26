// Laterano's upper quarter. All paint stays on the native world-space floor atlas.
function lateranoFloor216(c,map){
  const H=map.halfX,D=H*2,tau=2*Math.PI,N=768,d=gardenPaths216(map,N);
  let state=0x46eb9;
  const random=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296);
  const pick=a=>a[Math.floor(random()*a.length)];
  const cv=document.createElement('canvas');cv.width=cv.height=N;
  const brush=cv.getContext('2d'),ink=brush.createImageData(N,N);
  const scales=[11,29,93,244].map(n=>{
    const a=Float32Array.from({length:(n+1)**2},()=>random()-.5);
    return (x,y)=>{
      const u=x*n/N,v=y*n/N,ix=u|0,iy=v|0,k=ix+(n+1)*iy;
      let fx=u-ix,fy=v-iy;fx=fx*fx*(3-2*fx);fy=fy*fy*(3-2*fy);
      return (1-fy)*(a[k]*(1-fx)+a[k+1]*fx)+fy*(a[k+n+1]*(1-fx)+a[k+n+2]*fx);
    };
  });
  c.save();
  // Pearl-grey plazas in the open and rich narrow strips of lawn at the cloisters.
  for(let y=0,i=0;y<N;y++)for(let x=0;x<N;x++,i++){
    const f=scales[0](x,y),g=scales[1](x,y),j=scales[2](x,y),l=scales[3](x,y);
    let margin=d[i]+g*1.8+j*1.06+l*.62;
    let p=Math.max(0,Math.min(1,(margin-.45)/2.95));p=p*p*(3-2*p);
    const n=22*f+14*g+10*j+10*l+(random()-.5)*7;
    const o=i*4;
    ink.data[o]=81+70*p+n+f*12;
    ink.data[o+1]=115+42*p+n*.92;
    ink.data[o+2]=87+57*p+n*.8-f*15;
    ink.data[o+3]=255;
  }
  brush.putImageData(ink,0,0);c.drawImage(cv,-H,-H,D,D);
  // Limewashed rectangular paving with small porphyry cabochons at the joints.
  const cell=3.45;
  c.save();c.rotate(Math.PI*.125);
  for(let r=-61;r<61;r++)for(let t=-61;t<61;t++){
    let x=t*cell,z=r*cell;
    const u=(x+cell/2)*.92388-(z+cell/2)*.382683,v=(x+cell/2)*.382683+(z+cell/2)*.92388;
    if(Math.max(Math.abs(u),Math.abs(v))>H+1)continue;
    let a=Math.max(0,Math.min(1,(d[((u+H)*N/D|0)+N*((v+H)*N/D|0)]-1.5)/4));
    if(!(a>.05))continue;
    c.globalAlpha=a*(.08+random()*.14);c.fillStyle=pick(['#eeddb3','#eff1d7','#94a698','#7e988c','#b9b59a']);
    c.fillRect(x+.04,z+.04,cell-.08,cell-.08);
    c.globalAlpha=.31*a;c.fillStyle='#536d65';c.fillRect(x,z,cell,.105);c.fillRect(x,z,.105,cell);
    c.globalAlpha=.4*a;c.fillStyle='#fcf4d2';c.fillRect(x+.11,z+.11,cell-.25,.084);
    if((r+t)%3===0){
      c.globalAlpha=.59*a;
      mapArt001Stone(c,[[x-.33,z],[x,z-.33],[x+.33,z],[x,z+.33]],'#627976','#d5bc81',.075);
    }
  }
  c.restore();
  c.lineJoin='round';c.lineCap='round';
  const path=(points,close=true)=>{c.beginPath();points.forEach((p,i)=>i?c.lineTo(p.x,p.z):c.moveTo(p.x,p.z));if(close)c.closePath()};
  const stroke=(w,hue)=>{c.strokeStyle=hue;c.lineWidth=w;c.stroke()};
  for(const s of map.surfaces28.filter(q=>q.kind==='river')){
    const outline=arenaRiverOutline162(s.points);path(outline);
    stroke(9,'rgba(31,103,92,.12)');stroke(6.2,'rgba(35,100,87,.18)');stroke(4.6,'#5c7774');
    stroke(4.05,'#dfcfaa');stroke(3.59,'#bdb398');stroke(2.8,'#eadfbc');stroke(2.31,'#647775');stroke(1.58,'#92cabe');
    c.fillStyle='#479da7';c.fill();c.setLineDash([.1,2.1]);stroke(3.98,'rgba(53,74,69,.59)');c.setLineDash([]);
  }
  for(const w of map.walls23){
    if(!w.points?.length||w.collision===false||w.layout185?.kind==='highground')continue;
    path(w.points);stroke(4.9,'rgba(28,66,56,.075)');stroke(3,'rgba(21,57,48,.14)');stroke(1.7,'rgba(24,42,37,.48)');
    c.fillStyle='#526753';c.fill();
  }
  for(let i=0;i<4900;i++){
    const x=(random()-.5)*D,z=(random()-.5)*D,dist=d[((x+H)*N/D|0)+N*((z+H)*N/D|0)];
    if(dist>4.1||dist<.52)continue;
    const cl=pick(['#96b66d','#386551','#a6bb6e','#c4d07e','#eed997','#faf0cf']);
    for(let j=0;j<6;j++){
      c.beginPath();c.ellipse(x+random()*1.7-.85,z+random()*1.7-.85,.08+random()*.18,.06+random()*.05,random()*tau,0,tau);c.fillStyle=cl;c.fill();
    }
  }
  for(const q of map.camps){
    c.save();c.translate(q.x,q.z);c.rotate(Math.PI/4);
    const dark=q.kind==='red'?'#9a533c':q.kind==='blue'?'#146975':'#4b6963';
    const ring=(r,w,hue,a=0,b=tau)=>{c.beginPath();c.arc(0,0,r,a,b);stroke(w,hue)};
    ring(5.15,1.52,'#6a7361');c.fillStyle='#c1b697';c.fill();
    ring(5.2,1.08,'#ded5b5');ring(4.65,.35,dark);ring(4.29,.12,'#f6d884');
    for(let j=0;j<12;j++){
      c.rotate(tau/12);ring(5.17,.73,j%3?'#bbb499':dark,.025,tau/12-.025);
      if(j%3===0)mapArt001Stone(c,[[3.46,0],[5.1,-.64],[6.43,0],[5.1,.64]],dark,'#f4d48e',.15);
      c.beginPath();c.moveTo(1.4,0);c.lineTo(4.16,0);stroke(.12,'#988f75');
    }
    ring(1.37,.23,'#958262');c.restore();
  }
  for(const l of map.lanes){
    path(l.points,false);stroke(16.8,'rgba(56,75,66,.26)');stroke(14.6,'#66736f');stroke(14,'#dfc79a');stroke(13.43,'#526663');stroke(12.62,'#c4b499');
  }
  c.restore();
}

function lateranoInlay216(c,map,size){
  const k=size/(map.halfX*2),tau=2*Math.PI;
  const path=ps=>{c.beginPath();ps.forEach(({x,z},i)=>i?c.lineTo(x,z):c.moveTo(x,z));c.closePath()};
  const stroke=(w,hue)=>{c.strokeStyle=hue;c.lineWidth=w;c.stroke()};
  const arc=(r,w,hue,a=0,b=tau)=>{c.beginPath();c.arc(0,0,r,a,b);stroke(w,hue)};
  c.save();c.translate(size/2,size/2);c.scale(k,k);c.lineJoin='round';
  // Cut the brass borders at precisely the same mitres as the native road.
  for(const lane of map.lanes){
    const partition=CITY_SURFACES187.roadPartitions.get(lane.id);if(!partition)continue;
    for(const seg of partition.segments){
      if(seg.corridor.length<3)continue;
      c.save();path(seg.corridor);c.clip();c.translate(seg.a.x,seg.a.z);c.rotate(seg.yaw);
      const len=seg.length+24;
      c.fillStyle='rgba(232,218,180,.22)';c.fillRect(-12,-5.2,len,10.4);
      for(const sign of [-1,1]){
        c.save();c.scale(1,sign);
        c.fillStyle='#455d60';c.fillRect(-12,4.92,len,1.08);
        c.fillStyle='#e6c17e';c.fillRect(-12,4.98,len,.16);c.fillRect(-12,5.76,len,.13);
        c.fillStyle='#e5d5b4';c.fillRect(-12,4.45,len,.36);
        for(let j=-12-seg.station%6;j<len;j+=6){
          mapArt001Stone(c,[[j-.88,5.44],[j,4.94],[j+.88,5.44],[j,5.94]],'#ede1c3','#c6a360',.12);
        }
        c.restore();
      }
      c.restore();
    }
  }
  for(const s of map.surfaces28.filter(s=>s.kind==='base')){
    const red=s.points.reduce((n,p)=>n+p.x+p.z,0)>0;
    const core=red?map.enemyBase:map.allyBase,team=red?'#973f3a':'#1b717d',dark='#344d55',gold='#e1b967';
    c.save();path(churchBoundary186(s.points,s.points));c.clip();
    c.fillStyle='rgba(243,235,207,.36)';c.fill();
    stroke(3.9,dark);stroke(3.45,gold);stroke(3.06,'#f1e4c6');stroke(1.33,'#667576');
    c.translate(core.x,core.z);
    for(const t of (red?map.towersE:map.towersA).filter(t=>t.tier28==='inhibitor')){
      c.save();c.rotate(Math.atan2(t.z-core.z,t.x-core.x));const len=Math.hypot(t.z-core.z,t.x-core.x);
      for(const sign of [-1,1]){
        c.fillStyle=dark;c.fillRect(12,sign*4.2-.43,len+.1,.86);
        c.fillStyle=gold;c.fillRect(12,sign*4.2-.11,len+.1,.22);
      }
      c.restore();
    }
    for(const [r,w,col] of [[22.1,.4,'#7b856e'],[21.7,.19,'#f2d79f'],[17.95,.24,'#967443'],[16.7,1.8,dark],[16.7,1.33,'#d1a453'],[16.7,1,team],[15.45,.52,'#f6e6bf'],[14.9,.47,dark],[12.3,.67,'#f5d78c']])arc(r,w,col);
    for(let n=0;n<24;n++){
      c.rotate(tau/24);
      const R=n%3===0?23.7:n%2?18.55:20.25;
      mapArt001Stone(c,[[14.7,0],[16.7,-1.12],[R,0],[16.7,1.12]],n%3?dark:team,'#f5d38c',.16);
      mapArt001Stone(c,[[15.7,0],[16.7,-.51],[R-.95,0],[16.7,.51]],n%3?'#d3b77a':'#fff0bd',gold,.08);
    }
    c.restore();
  }
  lateranoCanal216(c,map);
  c.restore();
  // The guardian pedestals and four side gate thresholds stay registered to their towers.
  c.save();c.translate(size/2,size/2);c.scale(k,k);
  for(const [towers,core,accent,light] of [[map.towersA,map.allyBase,'#226678','#75d1c9'],[map.towersE,map.enemyBase,'#954235','#ee9b64']]){
    c.save();c.translate(core.x,core.z);
    arc(11.49,2.38,'#955d3b');arc(11.49,2.01,'#e3c185');arc(11.49,1.49,accent);
    for(let j=0;j<16;j++){
      c.rotate(tau/16);arc(11.49,.64,j%2?light:'#eadabd',.028,tau/16-.028);
      if(j%2===0)mapArt001Stone(c,[[8.68,0],[11.49,-.81],[13.9,0],[11.49,.81]],accent,'#ffe3a4',.22);
    }
    c.restore();
    for(const t of towers){
      c.save();c.translate(t.x,t.z);arc(4.12,1.23,'#495856');arc(4.12,.94,'#d2a966');arc(4.12,.66,accent);
      for(let j=0;j<8;j++){c.rotate(tau/8);arc(4.12,.31,j%2?light:'#eadabd',.06,tau/8-.06)}
      c.restore();
    }
  }
  CITY_SURFACES187.crownThresholds216=crownThresholds216(c,map);
  c.restore();
}
