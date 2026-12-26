// MAP-216 · 镜潮水庭. All paint, paving and summit ornaments are decorative.
// The board is built once per arena generation. No scene or navigation globals are replaced.
function tideArt216(root) {
  if (MAP.tide216 !== true || !root || root.userData.tide216) return;
  const half = MAP.halfX, size = Math.min(renderer.capabilities.maxTextureSize || 4096,
    mobileDevice149o() ? 2048 : 4096), scale = size / (2 * half);
  const tau = 2 * Math.PI, {sin, cos, hypot} = Math;
  const canvas = n => { const cv = document.createElement('canvas'); cv.width = cv.height = n; return cv; };
  const atlas = canvas(size), c = atlas.getContext('2d'), mini = canvas(1024), m = mini.getContext('2d');
  let seed = 21639873;
  const rnd = () => (seed = Math.imul(1664525,seed) + 1013904223 >>> 0) / 4294967296;
  const choose = list => list[Math.floor(rnd()*list.length)];
  const ink = '#285754', bronze = '#bd925c', gilt = '#dfbf79', pale = '#dbdec0';
  const lanes = MAP.lanes || [], surfaces = MAP.surfaces28 || [];
  const rivers = surfaces.filter(s => s.kind === 'river').map(s => arenaRiverOutline162(s.points));
  const bases = surfaces.filter(s => s.kind === 'base');
  const line = (ctx, ps, close = false) => {
    ctx.beginPath(); ps.forEach((p,i) => i ? ctx.lineTo(p.x,p.z) : ctx.moveTo(p.x,p.z)); if(close)ctx.closePath();
  };
  const fill = (ctx, color) => {ctx.fillStyle=color;ctx.fill();};
  const stroke = (ctx, w, color) => {ctx.strokeStyle=color;ctx.lineWidth=w;ctx.stroke();};
  function ring(ctx, x, z, r, w, color, start=0, end=tau) {
    ctx.beginPath();ctx.arc(x,z,r,start,end);stroke(ctx,w,color);
  }
  function disc(ctx,x,z,r,color) {
    ctx.beginPath();ctx.arc(x,z,r,0,tau);fill(ctx,color);
  }
  function poly(ps,color) {
    c.beginPath();ps.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();fill(c,color);
  }
  function transform(ctx,width) {
    ctx.translate(width/2,width/2);ctx.scale(width/(half*2),width/(half*2));
    ctx.lineJoin='round';ctx.lineCap='round';
  }
  function repeat(source,wu,angle=0) {
    const p=c.createPattern(source,'repeat');
    p.setTransform(new DOMMatrix().rotate(angle).scale(wu/source.width));
    return p;
  }
  // One hand-cut stone swatch, including chipped corners, mortar and split seams.
  function flagstones(light) {
    const d=canvas(512), a=d.getContext('2d');
    a.fillStyle=light?'#637d77':'#425e5a';a.fillRect(0,0,512,512);
    for(let j=0;j<8;j++) for(let i=-1;i<5;i++){
      const x=i*128+(j%2)*64, y=j*64, cut=3+rnd()*8, stretch=2+rnd()*5;
      a.beginPath();a.moveTo(x+cut,y+1.6);a.lineTo(x+123,y+1.6);
      a.lineTo(x+127,y+stretch);a.lineTo(x+127,y+59);a.lineTo(x+123,y+63);
      a.lineTo(x+stretch,y+63);a.lineTo(x+1.3,y+58);a.lineTo(x+1.3,y+cut);a.closePath();
      fill(a,choose(light?['#94aaa0','#a1b5a9','#97aca5','#9cb4a9','#a1b1a0','#8da59c']:
        ['#76948b','#688981','#718e83','#769588','#79938a','#698a85']));
      a.save();a.clip();
      a.beginPath();a.moveTo(x+2.6,y+59);a.lineTo(x+2.6,y+cut);a.lineTo(x+cut,y+3);a.lineTo(x+124,y+3);
      stroke(a,2.8,'rgba(245,245,213,.45)');
      a.fillStyle='rgba(26,53,57,.22)';a.fillRect(x,y+59,128,5);a.fillRect(x+124,y,4,64);
      for(let k=0;k<7;k++){
        a.beginPath();a.ellipse(x+rnd()*128,y+rnd()*64,3+rnd()*31,1+rnd()*9,-.47,0,tau);
        fill(a,k%2?'rgba(240,243,200,.045)':'rgba(32,60,58,.055)');
      }
      if(rnd()<.36){
        const v=x+12+rnd()*84;
        a.beginPath();a.moveTo(v,y);a.lineTo(v+4,y+10);a.lineTo(v+1,y+14);a.lineTo(v+12,y+23);
        stroke(a,1.2,'rgba(48,70,64,.43)');
      }
      a.restore();
    }
    return repeat(d,15.5,45);
  }
  const stone=flagstones(true), darkStone=flagstones(false);
  // Hand-dyed field in three spatial frequencies. The canvas remains in X/Z orientation;
  // the tactical HUD itself applies the shared -90 degree camera rotation.
  const wash=canvas(384), w=wash.getContext('2d'), image=w.createImageData(384,384);
  for(let j=0,i=0;j<384;j++)for(let u=0;u<384;u++,i+=4){
    const x=(u-192)*half/192,z=(j-192)*half/192;
    const q=sin((x+z)*.09)*cos((z-x)*.052)*7 + sin(.23*x+.13*z)*5 + cos(z*.44-x*.21)*2.5 + (rnd()-.5)*8;
    const sun=sin(x*.14-z*.067)*cos(x*.06+z*.13);
    image.data[i]=61+q+sun*9;image.data[i+1]=105+q+sun*6;image.data[i+2]=90+q-sun*3; image.data[i+3]=255;
  }
  w.putImageData(image,0,0);c.drawImage(wash,0,0,size,size);
  transform(c,size);transform(m,mini.width);
  m.fillStyle='#4e7769'; m.fillRect(-half,-half,half*2,half*2);
  const turf=root.getObjectByName('Arena / hand-painted ground')?.material?.map?.image;
  if(turf?.width){
    c.save();c.globalCompositeOperation='soft-light';c.globalAlpha=.57;
    c.fillStyle=repeat(turf,24,12);c.fillRect(-half,-half,half*2,half*2);c.restore();
  }
  // Painted moss flecks stay flat and visually distinct from functional tall reeds.
  for(let i=0;i<1750;i++){
    const x=(rnd()*2-1)*half,z=(rnd()*2-1)*half;
    const light=sin(x*.21+z*.05)*cos(z*.24-x*.09)>.3;
    c.fillStyle=light?'rgba(193,208,123,.24)':'rgba(18,61,53,.21)';
    for(let j=0;j<5;j++){
      c.beginPath();c.ellipse(x+(rnd()-.5)*2.6,z+(rnd()-.5)*2.6,.09+rnd()*.34,.065+rnd()*.102,rnd()*.9-.42,0,tau);c.fill();
    }
  }
  for(const ps of rivers){
    line(c,ps,true);stroke(c,6.4,'rgba(21,55,54,.24)');stroke(c,3.6,'#587a69');stroke(c,1.7,'#acaa83');
  }
  // Bronze rails enclose the traffic band. All strokes of each layer are completed
  // before the next layer, so no end caps are left at the three shared entrances.
  const laneW=MAP.laneW || 13;
  for(const [width,color] of [[laneW+2.7,'rgba(19,48,46,.32)'],[laneW+1.22,'#435f57'],
      [laneW+.74,darkStone],[laneW-.15,'#446b65'],[laneW-.54,bronze],[laneW-1.02,'#475d53'],
      [laneW-1.31,stone],[laneW-3.13,'rgba(60,90,85,.52)'],[laneW-3.42,stone]]){
    for(const l of lanes){line(c,l.points);stroke(c,width,color);}
  }
  for(const l of lanes) {
    const ps=l.points, steps=[0];
    for(let i=1;i<ps.length;i++)steps.push(steps[i-1]+hypot(ps[i].x-ps[i-1].x,ps[i].z-ps[i-1].z));
    const total=steps[steps.length-1];
    line(m,ps);stroke(m,laneW+1.8,'#2f5555');stroke(m,laneW,'#acb8a1');
    const at=dist=>{
      let i=1;while(i<steps.length-1&&steps[i]<dist)i++;
      const a=ps[i-1],b=ps[i],t=(dist-steps[i-1])/(steps[i]-steps[i-1]||1);
      return [a.x+(b.x-a.x)*t,a.z+(b.z-a.z)*t,Math.atan2(b.z-a.z,b.x-a.x)];
    };
    for(let d=6;d<total-2;d+=4.8){
      const [x,z,yaw]=at(d);
      c.save();c.translate(x,z);c.rotate(yaw);
      for(const sign of [-1,1]){
        const y=sign*(laneW/2-1.18);
        c.fillStyle='#5c776e';c.fillRect(-.065,y-.39,.13,.78);
        c.fillStyle='#ced2af';c.fillRect(.065,y-.39,.075,.78);
      }
      c.restore();
    }
    for(let i=0;i<2;i++)for(let d=34;d<total*.5-10;d+=25){
      const [x,z,ang]=at(i?total-d:d);
      if(hypot(x,z)<18)continue;
      c.save();c.translate(x,z);c.rotate(ang+i*Math.PI);
      for(const sign of [-1,1]){
        c.save();c.translate(0,sign*(laneW*.5-1.24));
        poly([[-1.52,-.68],[.18,-.45],[1.48,0],[.18,.45],[-1.52,.68],[-.58,0]],'#42695e');
        poly([[-.94,-.4],[.26,-.24],[1.07,0],[.26,.24],[-.94,.4],[-.22,0]],gilt);c.restore();
      }
      c.restore();
    }
  }
  for(const b of bases) {
    line(c,b.points,true);stroke(c,2.5,'#3b605a');stroke(c,1.59,bronze);stroke(c,1.1,'#486762');fill(c,darkStone);
    line(m,b.points,true);fill(m,'#8eaa9c');stroke(m,1.2,'#ceb071');
  }
  // The annular stones are separate sectors. The thin twin rings tie together
  // the astronomical dial, base terraces and the two objective shrines.
  function collar(r0,r1,n,palette,rot=0) {
    for(let i=0;i<n;i++){
      const a=rot+i*tau/n,b=a+tau/n;
      c.beginPath();c.arc(0,0,r1,a,b);c.arc(0,0,r0,b,a,true);c.closePath();
      fill(c,choose(palette));stroke(c,.105,'#496861');
    }
  }
  function dial(p,r,team,central=false) {
    c.save();c.translate(p.x,p.z);c.scale(r/14,r/14);
    const accent=team===1?'#e3a078':team===0?'#76ccbf':'#d6b36e';
    disc(c,0,0,14.4,'#344e49');collar(12.9,14.12,40,['#819289','#8b9e8e','#708e86']);
    ring(c,0,0,13,.22,gilt);disc(c,0,0,12.79,ink);
    collar(8.44,11.55,24,['#89a497','#9aafa0','#94ab9e','#99b1a5'],Math.PI/24);
    ring(c,0,0,11.69,.19,gilt);ring(c,0,0,12.53,.1,bronze);
    for(let i=0;i<96;i++){
      c.save();c.rotate(i*tau/96);c.fillStyle=i%4===0?pale:bronze;
      c.fillRect(11.81,-.054,i%4===0?.62:.29,i%4===0?.185:.108);c.restore();
    }
    disc(c,0,0,8.56,darkStone);ring(c,0,0,8.55,.29,ink);ring(c,0,0,8.24,.13,gilt);
    if(central)for(let i=0;i<3;i++){
      c.beginPath();c.ellipse(0,0,7.9,3.5,i*Math.PI/3+.26,0,tau);stroke(c,.115,'#dac48b');
    }
    for(let i=0;i<8;i++){
      c.save();c.rotate(Math.PI/4*i);
      const a=i%2===0?10.94:7.43;
      poly([[1.5,0],[3.2,-1.17],[a+.26,0],[3.2,1.17]],'#385b58');
      poly([[2.1,0],[3.27,-.91],[a-.42,0]],i%2===0?pale:'#a6bbac');
      poly([[2.1,0],[3.27,.91],[a-.42,0]],i%2===0?accent:'#729891');
      if(i%2===1){poly([[9.1,0],[10,-.62],[11,0],[10,.62]],ink);disc(c,10,0,.24,gilt);}
      c.restore();
    }
    disc(c,0,0,2.67,ink);ring(c,0,0,2.53,.18,gilt);ring(c,0,0,2.05,.09,pale);
    for(let i=0;i<8;i++){
      c.rotate(Math.PI/4);poly([[.2,0],[1,-.37],[1.91,0],[1,.37]],i%2===0?accent:gilt);
    }
    disc(c,0,0,.54,'#395d58');disc(c,0,0,.28,pale);c.restore();
    disc(m,p.x,p.z,r,'#527c74');ring(m,p.x,p.z,r*.93,1.9,accent);ring(m,p.x,p.z,r*.56,1.3,'#b5c8aa');
  }
  dial({x:0,z:0},14,-1,true);
  [MAP.allyBase,MAP.enemyBase].forEach((p,i)=>dial(p,12.25,i));
  for(const q of [...(MAP.towersA||[]),...(MAP.towersE||[])]) {
    disc(c,q.x,q.z,3.58,'#425f58');disc(c,q.x,q.z,3.29,darkStone);
    ring(c,q.x,q.z,3.16,.15,bronze);ring(c,q.x,q.z,2.78,.16,q.team==='A'?'#83b7ae':'#cf9076');
  }
  for(const epic of [false,true])for(const q of (epic?MAP.objectives:MAP.camps)||[]) {
    const r=epic?9.45:Math.min(6.55,Math.max(4.45,(q.pitRadius||7.25)*.78));
    const accent=epic?(q.x>0?'#85c9ba':'#e2a071'):q.kind==='red'?'#d28b64':q.kind==='blue'?'#7abdc2':'#b1b481';
    c.save();c.translate(q.x,q.z);
    const grd=c.createRadialGradient(0,0,.1,0,0,r+1.5);
    grd.addColorStop(0,'#78927c');grd.addColorStop(.74,'#608275');grd.addColorStop(1,'rgba(33,69,63,0)');
    disc(c,0,0,r+1.5,grd);
    if(epic)collar(r-1.55,r-.35,20,['#758c86','#87a092','#92a594']);
    const n=epic?8:4;
    for(let i=0;i<n;i++){
      c.rotate(tau/n);
      ring(c,0,0,r,.59,'#335a55',.062,tau/n-.062);
      ring(c,0,0,r,.23,epic?gilt:accent,.062,tau/n-.062);
      ring(c,0,0,r*(epic?.75:.84),.12,accent,.1,tau/n-.1);
      poly([[r-.8,0],[r,-.46],[r+.62,0],[r,.46]],ink);
      poly([[r-.48,0],[r,-.27],[r+.37,0],[r,.27]],epic?accent:gilt);
    }
    c.restore();disc(m,q.x,q.z,r,epic?'#294e54':'#618576');
    ring(m,q.x,q.z,r,epic?1.75:1.14,accent);
  }
  // Preserve every pixel of the native water and the functional brush footprints.
  for(const b of MAP.brushes||[]){
    for(const ctx of [c,m]){
      if(b.points28?.length)line(ctx,b.points28,true);
      else {ctx.beginPath();ctx.ellipse(b.x,b.z,b.rx,b.rz,b.a||0,0,tau);}
      fill(ctx,ctx===c?'#39633f':'#8aa450');stroke(ctx,ctx===c?.23:.76,'#739047');
    }
  }
  for(const wall of MAP.walls23||[]){
    if(wall.collision===false||wall.blocking28===false||!wall.points?.length) continue;
    line(c,wall.points,true);stroke(c,2.7,'rgba(17,48,42,.18)');stroke(c,1.38,'rgba(19,47,43,.29)');
    line(m,wall.points,true);stroke(m,.98,'#79927f');
  }
  const grain=canvas(256),gc=grain.getContext('2d'),gi=gc.createImageData(256,256);
  for(let i=0;i<gi.data.length;i+=4){
    const v=rnd()*255;gi.data[i]=gi.data[i+1]=gi.data[i+2]=v;gi.data[i+3]=255;
  }
  gc.putImageData(gi,0,0);
  c.save();c.globalCompositeOperation='soft-light';c.globalAlpha=.17;
  c.fillStyle=repeat(grain,23);c.fillRect(-half,-half,2*half,2*half);c.restore();
  c.save();c.globalCompositeOperation='destination-out';
  for(const ps of rivers){
    line(c,ps,true);fill(c,'#000');
    line(m,ps,true);fill(m,'#377f8a');stroke(m,1.35,'#87b3a5');
  }
  c.restore();
  const texture=arenaTexture161(atlas);
  texture.name='Tide216 / jade, brass and celadon';
  const material=arenaLit162({map:texture,alphaTest:.5,depthWrite:false,polygonOffset:true,
    polygonOffsetFactor:0,polygonOffsetUnits:-2});
  const sheet=new THREE.Mesh(new THREE.PlaneGeometry(2*half,2*half),material);
  sheet.name='Tide216 / astronomical paving';sheet.rotation.x=-Math.PI/2;sheet.position.y=.021;
  sheet.renderOrder=-39;sheet.castShadow=false;sheet.receiveShadow=true;sheet.frustumCulled=false;
  sheet.userData.arkOwned=true;sheet.userData.providesConcealment=false;root.add(sheet);
  // Real crown samples avoid hovering over sloping or chipped rocks. Each cluster
  // fits a disc strictly inside its wall. Low leaves and stone do not grant cover.
  const batch=arenaBatch161(), placed=[];
  const surface=typeof verdantWallSurface184==='function'?verdantWallSurface184(root):()=>null;
  const palette=new Map();
  const color=t=>{if(!palette.has(t))palette.set(t,arenaColor161(t));return palette.get(t);};
  const tri=(a,b,d,t)=>batch.tri(a,b,d,color(t));
  function crown(x,y,z,a,r,h) {
    const off=(u,k,v)=>[x+cos(u)*k,y+v,z+sin(u)*k];
    for(let j=0;j<13;j++){
      const u=a+j*2.39996, l=r*(.59+rnd()*.38), w=.18+rnd()*.14;
      const p=off(u,.08,-.29), b=off(u-w,l*.52,.08), d=off(u+w,l*.52,.1);
      const spine=off(u,l*.57,.51), tip=off(u,l,.22+rnd()*.62);
      const bright=choose(['#83b784','#88b776','#c0bf73','#68a18b','#96bb84']);
      tri(p,b,spine,'#315f4a');tri(p,spine,d,'#346e58');
      tri(b,tip,spine,bright);tri(spine,tip,d,'#578e6f');
    }
    for(let j=0;j<3;j++){
      const u=a+j*2.39996,k=j?.64:0,v=j?h*.61:h,rad=j?.26:.4;
      const q=off(u,k,-.31), tip=off(u,k+.25,v);
      const bands=[[],[]];
      for(let i=0;i<5;i++)for(let t=0;t<2;t++){
        const b=u+tau*i/5;
        bands[t].push([q[0]+cos(b)*rad+cos(u)*.16*t,y+(t?v*.65:.02),q[2]+sin(b)*rad+sin(u)*.16*t]);
      }
      for(let i=0;i<5;i++){
        const k=(i+1)%5,lo=bands[0],hi=bands[1];
        const face=['#c58b43','#efb950','#b57a39','#ffda77','#d89244'][i];
        tri(q,lo[i],lo[k],'#896439');tri(lo[i],hi[i],lo[k],face);tri(lo[k],hi[i],hi[k],face);
        tri(hi[i],tip,hi[k],i%2?'#f4cb65':'#ffe7a0');
      }
    }
  }
  for(const wall of MAP.walls23||[]) {
    if(wall.collision===false||wall.blocking28===false||!wall.points?.length||wall.sanctuarySeal183)continue;
    const ps=wall.points,xs=ps.map(p=>p.x),zs=ps.map(p=>p.z);
    const x0=Math.min(...xs),z0=Math.min(...zs),dx=Math.max(...xs)-x0,dz=Math.max(...zs)-z0;
    if(Math.min(dx,dz)<3.3 || Math.max(dx,dz)>half*.68) continue;
    let best=null;
    for(let n=0;n<35;n++){
      const p={x:x0+(n?rnd():.5)*dx,z:z0+(n?rnd():.5)*dz};
      if(!Arena160.inside(p,ps)) continue;
      let radius=Infinity;
      for(let i=0;i<ps.length;i++)radius=Math.min(radius,Arena160.segment(p,ps[i],ps[(i+1)%ps.length]));
      if(radius<1.65 || best&&radius<=best.radius)continue;
      if(placed.some(q=>hypot(p.x-q.x,p.z-q.z)<7))continue;
      const y=surface(p.x,p.z);
      if(!Number.isFinite(y)||y<.5)continue;
      best={...p,radius,y};
    }
    if(!best)continue;
    placed.push(best);crown(best.x,best.y-.055,best.z,rnd()*tau,Math.min(2.16,best.radius-.14),1.38+rnd()*.68);
  }
  // Low cliff gardens grow on non-walkable rock only. No tree is a visibility volume.
  const grove=[];
  const woods=[
    ['#123b39','#1b5345','#226c56','#43865b','#79a863'],
    ['#133b3a','#164e49','#23675c','#347f70','#6bae89'],
    ['#213e36','#30593e','#4b7447','#77924b','#a9bb65'],
    ['#5a3b28','#914c29','#bf6731','#da8942','#edb862'],
    ['#3d5550','#608579','#87a98f','#b4c7aa','#dfe0ba']
  ];
  function crownTree(x,h,z,r,a,palette,conifer){
    const Y=h-.12;
    const a0=rnd()*tau;
    // Faceted lobes have a darker underside and light-facing terminal shoots.
    function canopy(xx,yy,zz,R,height,tilt,k,n){
      const ring=(f,t,phase)=>Array.from({length:n},(_,i)=>{
        const v=a0+phase+i*tau/n,w=R*f*(.86+rnd()*.2);
        return [xx+cos(v)*w+tilt*t,yy+height*(t+(rnd()-.5)*.10),zz+sin(v)*w];
      });
      const low=ring(1,.22,0),high=ring(conifer?.57:.72,.72,.27),apex=[xx+tilt,yy+height,zz],base=[xx,yy-.16,zz];
      for(let i=0;i<n;i++){
        let j=(i+1)%n,bright=sin(a0+tau*i/n)*.45-cos(a0+tau*i/n)*.7;
        let s=bright>.42?2:bright<-.45?0:1;
        tri(base,low[i],low[j],palette[0]);
        tri(low[i],high[i],low[j],palette[Math.min(3,s+k)]);
        tri(low[j],high[i],high[j],palette[Math.min(3,1+s)]);
        tri(high[i],apex,high[j],palette[Math.min(4,2+s+k)]);
      }
    }
    if(conifer){
      canopy(x,Y,z,r,r*.96,.08*r,0,8);
      canopy(x,Y+r*.50,z,r*.83,r*.98,.06*r,0,7);
      canopy(x,Y+r*.96,z,r*.54,r*.85,.04*r,1,7);
    }else{
      canopy(x,Y,z,r*.94,r*1.05,.1*r,0,9);
      for(let i=0;i<3;i++){
        let v=a+i*tau/3,d=r*(i===2?.17:.38);
        canopy(x+cos(v)*d,Y+r*(.33+i*.18),z+sin(v)*d,r*(.57+rnd()*.1),r*(.69+rnd()*.17),.09*r,1,7);
      }
    }
  }
  for(const wall of MAP.walls23||[]){
    if(!wall.id.startsWith('tide-'))continue;
    const ps=wall.points,x0=Math.min(...ps.map(p=>p.x)),z0=Math.min(...ps.map(p=>p.z));
    const dx=Math.max(...ps.map(p=>p.x))-x0,dz=Math.max(...ps.map(p=>p.z))-z0;
    let spots=[],warm=rnd();
    for(let n=0;n<Math.min(320,45+dx*dz*.73);n++){
      const p={x:x0+rnd()*dx,z:z0+rnd()*dz};
      if(!Arena160.inside(p,ps))continue;
      let clearance=5;
      for(let i=0;i<ps.length;i++)clearance=Math.min(clearance,Arena160.segment(p,ps[i],ps[(i+1)%ps.length]));
      if(clearance<1.13)continue;
      let r=Math.min(clearance-.11,1.45+rnd()*1.2);if(wall.boss)r=Math.min(1.8,r);
      if(placed.some(v=>hypot(v.x-p.x,v.z-p.z)<r+1.0))continue;
      spots.push({...p,r})
    }
    spots.sort((a,b)=>b.r-a.r);
    const local=[];
    for(const p of spots){
      if(local.some(v=>hypot(v.x-p.x,v.z-p.z)<(v.r+p.r)*.84))continue;
      const y=surface(p.x,p.z);if(!Number.isFinite(y)||y<.44)continue;
      local.push(p);grove.push(p);
      const autumn=(wall.boss||warm<.15)&&rnd()<.39;
      let k=autumn?(p.x>0?4:3):rnd()<.42?0:rnd()<.68?1:2;
      crownTree(p.x,y,p.z,p.r,rnd()*tau,woods[k],!autumn&&rnd()<.53)
    }
  }
  if(batch.p.length){
    // A static world-space batch is eligible for the stock 167 cell culler.
    const decor=batch.mesh(root,arenaLit162({vertexColors:true}),'Arena / tide216 summit gardens');
    decor.castShadow=true;decor.receiveShadow=true;decor.userData.providesConcealment=false;
  }
  // The live tactical renderer adds the authoritative wall polygons, fog, units and camera.
  buildArena160.floor=mini;buildArena160.mini=null;
  if(typeof TACTICAL163!=='undefined')TACTICAL163.base=null;
  root.userData.tide216={size,roads:lanes.length,water:rivers.length,ornaments:placed.length,trees:grove.length,
    triangles:2+batch.p.length/9,drawCalls:batch.p.length?2:1,collisionChanged:false};
}

// Map card uses the same playable geometry as the minimap.
function tideMini216(m){
  const p=q=>[(50+q.z/m.halfZ*46).toFixed(1),(50-q.x/m.halfX*46).toFixed(1)];
  const paths=(ps,attributes,close=false)=>'<path d="M'+ps.map(q=>p(q).join(' ')).join(' L')+(close?' Z':'')+'" '+attributes+'/>';
  const dot=(q,r,color)=>{const [x,y]=p(q);return '<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+color+'"/>'};
  return '<svg viewBox="0 0 100 100" aria-hidden="true"><rect x="3" y="3" width="94" height="94" rx="6" fill="#22484a" stroke="#c39a59" stroke-width="2"/>'+
    m.surfaces28.filter(s=>s.kind==='river').map(s=>paths(s.points,'fill="#47b6b6" stroke="#68c7b7" stroke-width="1.4"',true)).join('')+
    m.lanes.map(l=>paths(l.points,'fill="none" stroke="#e5e2c1" stroke-linecap="round" stroke-linejoin="round" stroke-width="4"')).join('')+
    m.camps.map(q=>dot(q,1.8,'#accd91')).join('')+
    m.objectives.map((q,i)=>dot(q,5.8,'#112e32')+dot(q,3.8,i?'#ed9356':'#6af4e4')).join('')+
    '<circle cx="50" cy="50" r="9" fill="#164247" stroke="#d4b373" stroke-width="2"/><path d="M50 39 53 47 61 50 53 53 50 61 47 53 39 50 47 47Z" fill="#ffdb84"/>'+
    dot(m.allyBase,5.8,'#6deade')+dot(m.enemyBase,5.8,'#eb8553')+'</svg>';
}

