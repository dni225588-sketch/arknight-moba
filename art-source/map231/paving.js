// MAP-231. All ornament is painted once on the existing flat lane. No new pickables.
function courtSeal231(c,r,blue=false){
  const gold='#d2ad74',light='#ffe3a8',dark='#392633',wine=blue?'#144762':'#731732';
  const gem=blue?'#51cee2':'#e44554';
  c.save();c.scale(r/10,r/10);
  function shape(points,fill,stroke=gold,w=.13){
    c.beginPath();for(const [x,y] of points)c.lineTo(x,y);c.closePath();c.fillStyle=fill;c.fill();
    c.lineWidth=w;c.strokeStyle=stroke;c.stroke();
  }
  function ring(rad,color,sw,fill){
    c.beginPath();c.arc(0,0,rad,0,2*Math.PI);if(fill){c.fillStyle=fill;c.fill()}
    c.lineWidth=sw;c.strokeStyle=color;c.stroke();
  }
  ring(9.95,dark,.36,'#484354');ring(9.81,gold,.16);ring(9.37,'#231e32',.52);
  for(let i=0;i<48;i++){
    c.rotate(Math.PI/24);
    c.fillStyle=i%3?gold:light;c.fillRect(-.046,-9.58,.092,i%3?.25:.48);
  }
  ring(8.94,gold,.16,'#383341');ring(8.65,'#967952',.052);
  for(let i=0;i<16;i++){
    shape([[0,-8.54],[.61,-7.56],[0,-6.83],[-.61,-7.56]],i%2?dark:wine,'#a38059',.09);
    shape([[0,-7.8],[.15,-7.55],[0,-7.32],[-.15,-7.55]],gold,gold,.04);
    c.rotate(Math.PI/8);
  }
  ring(6.51,'#9e815c',.10);ring(5.95,'#85684b',.07);
  // Two wrought wings flank the long cut stone and the three points of the crown.
  for(const side of [-1,1]){
    c.save();c.scale(side,1);
    shape([[.58,2],[3.7,.3],[8.56,-3.1],[7.46,-.4],[6.4,-.84],[5.73,1.64],[4.6,1.04],[3.77,3.68],[2.87,2.95],[.04,6.55]],wine);
    shape([[.1,5.9],[2.6,1.4],[7.77,-2.28],[4.46,.76]],'#9d7e55',light,.06);
    shape([[1.4,-1.6],[5.24,-4.66],[4.22,-1.29],[1.23,1.01]],'#ae874c',light,.12);
    shape([[1.73,-1.35],[4.85,-4.12],[3.51,-1.32],[1.34,.27]],wine,wine,.04);
    c.restore();
  }
  shape([[0,-7.9],[2,-.55],[0,6.75],[-2,-.55]],dark,light,.17);
  shape([[0,-6.32],[1.57,-.55],[0,4.89],[-1.57,-.55]],wine,gold,.1);
  shape([[0,-6.18],[-1.54,-.54],[-.51,.11]],gem,gem,.03);
  shape([[0,4.82],[-.51,.11],[1.52,-.51]],blue?'#2e7e99':'#b21e3c',gold,.04);
  c.restore();
}
function courtFont231(team){
  const cv=document.createElement('canvas');cv.width=1024;cv.height=768;
  const c=cv.getContext('2d');c.fillStyle='#4c4451';c.fillRect(0,0,1024,768);
  c.translate(512,430);
  for(let i=0;i<32;i++){
    c.rotate(Math.PI/16);c.beginPath();c.moveTo(0,0);c.arc(0,0,710,0,Math.PI/16);
    c.fillStyle=i%2?'#554954':'#5f535d';c.fill();c.strokeStyle='#93755b';c.lineWidth=1.8;c.stroke();
  }
  
  const blue=team==='A',enamel=blue?'#306b79':'#86253b';
  for(const [r,col,w] of [[358,'#201e2b',28],[369,'#d6ad74',3],[358,enamel,11],[345,'#cda872',2],[261,'#b18a65',3],[248,'#3a2d38',8]]){
    c.beginPath();c.arc(0,0,r,0,Math.PI*2);c.lineWidth=w;c.strokeStyle=col;c.stroke();
  }
  for(let i=0;i<16;i++){
    c.rotate(Math.PI/8);c.beginPath();c.moveTo(0,389);c.lineTo(-14,356);c.lineTo(0,327);c.lineTo(14,356);c.closePath();c.fillStyle='#ac865e';c.fill();
    c.beginPath();c.moveTo(0,303);c.lineTo(-13,276);c.lineTo(0,268);c.lineTo(13,276);c.closePath();c.fillStyle='#998067';c.fill();
  }
  c.globalAlpha=.38;courtSeal231(c,216,blue);c.globalAlpha=1;
  const g=c.createRadialGradient(0,0,40,0,0,340);
  g.addColorStop(0,blue?'#19475860':'#631e375c');g.addColorStop(1,'#120b2400');c.fillStyle=g;c.fillRect(-340,-340,680,680);
  
  const tex=new THREE.CanvasTexture(cv);tex.encoding=THREE.sRGBEncoding;tex.anisotropy=4;return tex;
}
function paving231(root){
  const cv=document.createElement('canvas'),c=cv.getContext('2d',{alpha:false});
  const W=252.92,H=63.24,L=MAP.duel149h.laneHalfWidth;
  cv.width=Math.min(renderer.capabilities.maxTextureSize,mobileDevice149o()?4096:8192);cv.height=cv.width/4;
  c.translate(cv.width/2,cv.height/2);c.scale(cv.width/W,cv.height/H);
  let seed=8416;
  const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const gold='#b59460',light='#e1c088',wine='#612038',black='#2c2736',tau=Math.PI*2;
  const rect=(x,z,w,d,f)=>{c.fillStyle=f;c.fillRect(x-w/2,z-d/2,w,d)};
  const at=(x,z,fn,a=0)=>{c.save();c.translate(x,z);c.rotate(a);fn();c.restore()};
  function diamond(x,z,w,d,f){
    c.fillStyle=f;c.beginPath();c.moveTo(x-w,z);c.lineTo(x,z-d);c.lineTo(x+w,z);c.lineTo(x,z+d);c.fill();
  }
  function glow(x,z,w,d,color){
    at(x,z,()=>{c.scale(w,d);const g=c.createRadialGradient(0,0,0,0,0,1);
      g.addColorStop(0,color);g.addColorStop(1,color.slice(0,7)+'00');rect(0,0,2,2,g)});
  }
  function tile(x,z,w,d,colors){
    rect(x,z,w-.05,d-.05,colors[Math.floor(rnd()*colors.length)]);
    rect(x,z-d/2+.08,w-.08,.07,'#fff5d93c');rect(x-w/2+.09,z,.081,d-.07,'#ffedd92c');
    rect(x,z+d/2-.1,w-.05,.098,'#180e253a');
    if(rnd()>.83){
      c.beginPath();c.moveTo(x-w/2,z-.6);c.lineTo(x-.6,z+.08);c.lineTo(x-.7,z+.31);c.lineTo(x+.7,z+d/2);c.strokeStyle='#27203535';c.lineWidth=.045;c.stroke();
    }
  }
  rect(0,0,260,67,'#433d49');
  at(0,0,()=>{
    for(let i=-34;i<=34;i++)for(let j=-34;j<=34;j++){
      if(Math.abs(i+j)>14||Math.abs(i-j)>54)continue;
      tile(3.5*i,3.5*j,3.5,3.5,['#655d68','#706873','#5e5866','#69626e','#615966']);
      if((i+j)%2===0)rect(3.5*i+1.75,3.5*j+1.75,.38,.38,gold);
    }
  },Math.PI/4);
  rect(0,0,255,L*2,'#4b424c');
  const main=['#837e85','#8d878d','#77717b','#918789','#8b848a','#7c7884','#80797f'];
  for(let i=-27;i<=27;i++)for(let k=0;k<6;k++)tile((i+(k%2)*.5)*5,(k-2.5)*L/3,5,L/3,main);
  // Dark silk runners at the shoulders leave the full centre clear for targeting.
  for(const s of [-1,1]){
    for(const [delta,w,col] of [[0,2.12,black],[0,1.94,gold],[0,1.72,wine],[0,.92,'#862743'],[0,.84,'#572237'],[1.42,.087,gold],[-1.4,.087,gold],[16.77,.2,gold],[17.3,.33,black]])rect(0,s*(L+delta),254,w,col);
    for(let i=-19;i<=19;i++){
      const x=i*6.4;
      diamond(x,s*L,2.97,.49,gold);diamond(x,s*L,2.74,.39,wine);
      diamond(x,s*L,.95,1.08,light);diamond(x,s*L,.73,.89,black);diamond(x,s*L,.38,.58,x<0?'#6ca6ad':'#cc4953');
      if(i%2===0){
        diamond(x,s*(L-1.4),.42,.74,gold);diamond(x,s*(L-1.4),.32,.52,black);
      }
    }
    for(let i=-5;i<=5;i++){
      const x=i*20+1;
      glow(x,s*27,10,7,'#15091cc7');glow(x+3,s*25,6,7,'#29122165');
    }
    for(const x of [-90,-66,-47,47,66,90]){
      at(x,s*19.5,()=>{
        for(let j=0;j<4;j++){diamond(0,2.23,.71,2.21,'#c4a5788a');diamond(0,2.23,.45,1.83,'#403643');c.rotate(Math.PI/2)}
        diamond(0,0,.61,.61,light);
      },Math.PI/4);
    }
  }
  for(let j=0;j<275;j++)glow(rnd()*250-125,rnd()*60-30,rnd()*6+1,rnd()*4+.6,j%2?'#f7caaa16':'#1c162522');
  for(const side of [-1,1]){
    for(const x of [-114,-95,-76,-57,-38,-19,0,19,38,57,76,95,114]){
      glow(x,side*28.5,6,5,'#c6153648');
      glow(x+5,side*27,4,3,'#de834825');
    }
    const grad=c.createLinearGradient(0,17*side,0,29*side);
    grad.addColorStop(0,'#130e1900');grad.addColorStop(1,'#160819b9');rect(0,side*23,254,12,grad);
    for(const [target,r] of [[side<0?MAP.allyBase:MAP.enemyBase,13.2],[side<0?MAP.towersA[0]:MAP.towersE[0],6.36]]){
      const [x,z]=duelPoint220(target);
      at(x,z,()=>{
        const gem=side<0?'#4ea7b1':'#b5404a';
        for(const [rad,col,sw] of [[r+.45,gold,.16],[r,black,.6],[r-.5,gem,.47],[r-.92,light,.10],[r-1.47,black,.13]]){
          c.beginPath();c.arc(0,0,rad,0,tau);c.lineWidth=sw;c.strokeStyle=col;c.stroke();
        }
        for(let i=0;i<16;i++){c.rotate(tau/16);diamond(0,r,.35,i%4?.49:1.01,light);diamond(0,r,.23,.34,gem)}
        glow(0,.7,r,r,'#1b1625d0');
      });
    }
    for(const x of [19,26,60,67]){
      at(side*x,0,()=>{
        for(const s of [-1,1]){diamond(0,s*.7,2.39,.19,'#5141529e');diamond(0,s*.7,1.76,.065,light)}
        diamond(0,0,1.75,.73,'#494152');diamond(0,0,1.54,.53,gold);diamond(0,0,1.32,.4,wine);
      });
    }
  }
  at(0,0,()=>courtSeal231(c,9.34),Math.PI/4);
  for(const wall of MAP.walls23.filter(w=>w.id.startsWith('duel-wing'))){
    const points=wall.points.map(duelPoint220);
    const x=points.reduce((n,a)=>n+a[0],0)/4,z=points.reduce((n,a)=>n+a[1],0)/4;
    glow(x-.6,z+1,13,7.5,'#110e20f6');
    for(let i=0;i<9;i++)rect(x-.62,z+.68,14.3+i*.31,6.6+i*.23,'#14112116');
    rect(x,z,14.54,6.84,black);
  }
  for(const p of MAP.brushes){
    const [x,z]=duelPoint220(p);glow(x,z,p.rx+4,p.rz+3,'#152325f7');
    c.beginPath();c.ellipse(x,z,p.rx,p.rz,0,0,tau);c.fillStyle='#33523b';c.fill();
    for(let j=0;j<430;j++){
      const a=rnd()*tau,r=.87+rnd()*.16;
      at(x+Math.cos(a)*p.rx*r,z+Math.sin(a)*p.rz*r,()=>diamond(0,0,.16,.39,['#416444','#476b4e','#799048'][j%3]),a+rnd());
    }
  }
  // A few rose petals accumulate near the parapet, never in place of a brush.
  for(let j=0;j<1300;j++){
    const x=rnd()*240-120,z=(j%2?1:-1)*(28.3-8*rnd()**2);
    at(x,z,()=>{diamond(0,0,.085+rnd()*.14,.12+rnd()*.23,['#92273c','#782331','#ba3848','#bd9758'][j%4])},rnd()*tau);
  }
  const grain=document.createElement('canvas');grain.width=grain.height=256;
  const gc=grain.getContext('2d'),a=gc.createImageData(256,256);
  for(let i=0;i<a.data.length;i+=4){a.data[i]=a.data[i+1]=a.data[i+2]=rnd()>.5?245:12;a.data[i+3]=rnd()*18}
  gc.putImageData(a,0,0);c.resetTransform();
  // Broad strata below the fine grain keep the stone readable at normal camera height.
  for(const k of [9,30,88]){c.globalAlpha=.46;c.drawImage(grain,0,0,256,256,0,0,256*k,256*k);if(k===9)for(let i=1;i<4;i++)c.drawImage(grain,0,0,256,256,256*k*i,0,256*k,256*k)}
  c.globalAlpha=1;c.fillStyle=c.createPattern(grain,'repeat');c.fillRect(0,0,cv.width,cv.height);
  const tex=new THREE.CanvasTexture(cv);tex.encoding=THREE.sRGBEncoding;tex.anisotropy=4;
  const f=new THREE.Mesh(new THREE.PlaneGeometry(W,H),new THREE.MeshBasicMaterial({map:tex}));
  f.rotation.x=-Math.PI/2;f.position.y=.04;f.name='长廊 / 赤冕石嵌';f.userData.arkOwned=true;root.add(f);
  return [cv.width,cv.height];
}
