// Terracotta and malachite set into travertine. Geometry stays level for
// combat. All surface ornament, joints, flecks and contact shadows bake once.
function duelFont220(team){
  const cv=document.createElement('canvas');cv.width=1024;cv.height=768;
  const c=cv.getContext('2d'),blue=team==='A';
  c.fillStyle=blue?'#59818a':'#b57758';c.fillRect(0,0,1024,768);
  c.translate(512,768*(1-1.01/2.3));c.scale(320,768/2.3);
  for(let i=0;i<32;i++){
    c.fillStyle=['#d8cfb6','#c9c7b6','#e3d9c0','#d9d6c2'][i%4];
    c.beginPath();c.moveTo(0,0);c.arc(0,0,1.79,0,.193);c.fill();
    c.fillStyle='#9c8559';c.fillRect(0,0,1.75,.014);c.rotate(Math.PI/16);
  }
  for(const [r,color,width] of [[1.32,'#947a51',.065],[1.29,'#ffeab5',.026],[1.14,blue?'#418286':'#af5940',.078],[1.08,'#dab46e',.024]]){
    c.strokeStyle=color;c.lineWidth=width;c.beginPath();c.arc(0,0,r,0,Math.PI*2);c.stroke();
  }
  c.scale(.82/245,.82/245);lateranoRose216(c,blue);
  c.setTransform(1,0,0,1,0,0);
  const veil=c.createRadialGradient(512,428,55,512,428,520);
  veil.addColorStop(0,'#41545a4e');veil.addColorStop(.48,'#44535a25');veil.addColorStop(1,'#172a332c');
  c.fillStyle=veil;c.fillRect(0,0,1024,768);
  const tex=new THREE.CanvasTexture(cv);tex.encoding=THREE.sRGBEncoding;tex.anisotropy=4;return tex;
}
function duelPaving220(root){
  const cv=document.createElement('canvas'),tau=Math.PI*2;
  const width=252.92,height=63.24;
  cv.width=mobileDevice149o()||renderer.capabilities.maxTextureSize<8192?4096:8192;cv.height=cv.width/4;
  const c=cv.getContext('2d',{alpha:false});
  c.translate(cv.width*.5,cv.height*.5);c.scale(cv.width/width,cv.height/height);
  let seed=43;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const cream='#eee2c2',gold='#bf9959',glint='#ffe7a7',umber='#8e6e3c',navy='#315464',jade='#398487',sea='#76b3a7',brick='#b05a40';
  function at(x,z,fn,a=0){c.save();c.translate(x,z);c.rotate(a);fn();c.restore()}
  function facets(n,fn,phase=0){for(let i=0;i<n;i++)at(0,0,()=>fn(i),phase+tau*i/n)}
  function rect(x,z,w,h,color){c.fillStyle=color;c.fillRect(x-w/2,z-h/2,w,h)}
  function finish(fill,str,line){if(fill){c.fillStyle=fill;c.fill()}if(str){c.lineWidth=line;c.strokeStyle=str;c.stroke()}}
  function disk(r,fill,str,w){c.beginPath();c.arc(0,0,r,0,tau);finish(fill,str,w)}
  function poly(a,fill,str,w){c.beginPath();a.forEach(([u,v],i)=>i?c.lineTo(u,v):c.moveTo(u,v));c.closePath();finish(fill,str,w)}
  function diamond(x,z,w,h,col,frame){poly([[x-w,z],[x,z-h],[x+w,z],[x,z+h]],col,frame,.084)}
  function haze(x,z,rx,rz,col){
    at(x,z,()=>{c.scale(rx,rz);const g=c.createRadialGradient(0,0,.05,0,0,1);g.addColorStop(0,col);g.addColorStop(.55,col+'8c');g.addColorStop(1,col+'00');disk(1,g)});
  }
  function tile(x,z,w,h,palette){
    const color=palette[Math.floor(rand()*palette.length)];
    rect(x,z,w-.044,h-.044,color);rect(x,z-h/2+.066,w-.08,.072,'#fff7d667');rect(x-w/2+.06,z,.068,h-.1,'#fffffd40');
    rect(x,z+h/2-.073,w-.08,.095,'#4934211c');
    if(rand()<.24){
      c.beginPath();c.moveTo(x-w/2,z+h*.24);c.lineTo(x-w*.11,z+.18);c.lineTo(x+w*.04,z+.25);c.lineTo(x+w*.28,z+h/2);
      finish(null,'#6a69602b',.047);
    }
  }
  // Grey-green diagonal mosaic of the side walks.
  rect(0,0,260,66,'#8a998c');
  at(0,0,()=>{for(let row=-35;row<=35;row++)for(let col=-35;col<=35;col++){
    if(Math.abs(row+col)>14||Math.abs(row-col)>56)continue;
    tile(col*3.32,row*3.32,3.32,3.32,['#b9c5b5','#bccab8','#b4c2b4','#c4ccbb','#aebfaf','#c0c9b5']);
    if((row+col)%4===0&&(row-col)%4===0)rect(col*3.32+1.66,row*3.32+1.66,.45,.45,'#a08e68');
  }},Math.PI/4);
  const shoulder=MAP.duel149h.laneHalfWidth;
  rect(0,0,256,shoulder*2,'#9d9276');
  const limestone=['#d6c59f','#d5c8aa','#decfb1','#d0bf9e','#d8c8a6','#e0d3b3','#d3c5a5'];
  for(let j=0;j<6;j++)for(let i=-28;i<=28;i++)tile((i+(j%2)*.5)*4.8,(j-2.5)*shoulder/3,4.8,shoulder/3,limestone);
  for(const s of [-1,1]){
    for(const [v,d,color] of [[0,1.54,'#8d8367'],[0,1.36,cream],[0,.9,'#536e6a'],[.31,.14,glint],[-.31,.14,gold],[1.55,.12,'#957e53'],[-1.2,.11,'#b09053'],[16.54,.24,umber],[16.84,.43,cream],[17.5,.56,'#698477']])rect(0,(shoulder+v)*s,254,d,color);
    for(let i=-14;i<=14;i++){
      const x=i*8;
      diamond(x,shoulder*s,1.06,.85,gold,umber);diamond(x,shoulder*s,.68,.52,cream);
      diamond(x,shoulder*s,.43,.34,x<0?jade:x>0?brick:navy);
      rect(x,shoulder*s-.98,.06,.5,umber);
      for(const side of [-1,1]){
        const u=x+side*2.91;
        rect(u,shoulder*s,2.25,.084,'#ebcd88');
        diamond(u+side*1.1,shoulder*s,.3,.19,glint);
      }
    }
    for(const x of [-64,-44,44,64]){
      at(x,s*20.1,()=>{
        disk(4.98,null,'#95a999',.35);disk(4.6,null,cream,.15);
        facets(8,()=>diamond(0,3.28,.49,1.62,'#dbe0c87e','#9b9c7e'));
        disk(1.35,'#cad0b6','#9c946c',.15);diamond(0,0,.68,.68,gold);
      });
    }
    const shade=c.createLinearGradient(0,s*19,0,s*29);
    shade.addColorStop(0,'#274d4700');shade.addColorStop(.6,'#294f4d24');shade.addColorStop(1,'#203f49a8');
    rect(0,s*24,254,10,shade);
    for(let i=-9;i<=9;i++)haze(i*11.8+1,s*29,5.8,5.3,'#314a43');
  }
  // The central compass is a single mutually shared space, with no capture zone.
  disk(12.48,'#d9d3b9','#8f8059',.24);disk(12.16,null,cream,.3);
  disk(11.78,navy,umber,.12);disk(11.25,null,glint,.11);
  facets(60,i=>rect(0,-11.49,.077,i%5===0?.52:.28,glint));
  disk(10.99,'#a8bfae',gold,.18);
  facets(24,i=>{
    c.beginPath();c.moveTo(0,0);c.arc(0,0,10.81,0,tau/24);c.closePath();finish(i%2?'#e3d6af':'#cfc7a9','#9d9067',.077);
  });
  disk(9.38,'#406c73',umber,.14);disk(9.08,null,glint,.19);
  facets(12,i=>{
    c.beginPath();c.moveTo(0,-8.76);c.bezierCurveTo(2.85,-6.82,1.88,-5.28,0,-3.12);c.bezierCurveTo(-1.88,-5.28,-2.85,-6.82,0,-8.76);
    finish(i%3?'#65968c':'#66b1ae','#f2db99',.123);
    diamond(0,-7,.37,.79,'#bdd7bb');
    diamond(0,-10.15,.41,.59,i%3?gold:jade,umber);
  },tau/24);
  disk(5.72,navy,gold,.31);disk(5.3,'#537f77',glint,.105);
  facets(8,i=>{
    const r=i%2?6.7:10.95;
    poly([[0,-r],[-1.05,-2.7],[0,-1.8]],cream,umber,.081);
    poly([[0,-r],[1.05,-2.7],[0,-1.8]],gold,umber,.081);
  });
  disk(2.85,cream,umber,.18);disk(2.37,navy,gold,.24);
  facets(4,()=>diamond(0,1.05,.56,1.1,glint));
  disk(.58,sea,umber,.175);
  for(const s of [-1,1]){
    const enamel=s<0?jade:brick;
    // A sequence of gilded, split feathers leads out from both cores.
    for(const d of [20,60,69])at(s*d,0,()=>{
      c.scale(-s,1);
      for(const h of [-1,1]){
        poly([[2,.14*h],[-.4,2.6*h],[-1.7,2.6*h],[.71,.14*h]],'#cab792','#a79165',.12);
        poly([[.22,.14*h],[-1.79,2*h],[-3.52,2.2*h],[-1.09,.14*h]],cream,'#ae955f',.14);
      }
      diamond(2.01,0,1.11,.65,enamel,umber);
    });
    const core=s<0?MAP.allyBase:MAP.enemyBase;
    for(const [p,r] of [[core,13.64],[MAP[s<0?'towersA':'towersE'][0],6.87]]){
      const [x,z]=duelPoint220(p);
      at(x,z,()=>{
        disk(r+.55,'#c4b699','#8f825b',.19);disk(r+.22,cream,umber,.12);
        disk(r-.15,enamel,gold,.2);disk(r-.78,'#dbd2b6',glint,.12);
        facets(20,i=>{rect(0,-r+.49,.105,.59,glint);if(i%5===0)diamond(0,-r+.33,.65,.98,gold,umber)});
        disk(r-1.54,null,'#a68c58',.18);disk(r-2.04,null,enamel,.13);
        if(p===core){c.save();c.scale(9.88/245,9.88/245);lateranoRose216(c,s<0);c.restore()}
        haze(-.45,.4,5.77,5.31,'#394946');
      });
    }
  }
  for(const w of MAP.walls23.filter(w=>w.id.startsWith('duel-wing'))){
    const ps=w.points.map(duelPoint220),x=ps.reduce((n,p)=>n+p[0],0)/4,z=ps.reduce((n,p)=>n+p[1],0)/4;
    haze(x+1,z+1,12,7.1,'#334b45');rect(x,z,15.2,7.44,'#7c8472');rect(x,z,14.75,7.13,'#c9bc9a');
  }
  for(const b of MAP.brushes){
    const [x,z]=duelPoint220(b);
    haze(x-.49,z+.4,b.rx+3.9,b.rz+2.25,'#365337');
    at(x,z,()=>{
      c.beginPath();
      for(let i=0;i<320;i++){
        const a=tau*i/320,r=1-rand()*.065;
        c.lineTo(Math.cos(a)*b.rx*r,Math.sin(a)*b.rz*r);
      }
      c.closePath();finish('#2d5d43','#708454',.12);
      for(let i=0;i<470;i++){
        const a=rand()*tau,r=.9+rand()*.138;
        at(Math.cos(a)*b.rx*r,Math.sin(a)*b.rz*r,()=>diamond(0,0,.154,.36,['#487e45','#528b4e','#80a544','#2d734c'][i%4]),a+rand());
      }
      c.beginPath();c.ellipse(0,0,b.rx*.987,b.rz*.978,0,0,tau);c.clip();
      for(let i=0;i<730;i++){
        const a=rand()*tau,r=Math.sqrt(rand());
        at(b.rx*r*Math.cos(a),b.rz*r*Math.sin(a),()=>diamond(0,0,.15,.63,['#52843a','#89a94a','#327049','#57914a'][i%4]),rand()*tau);
      }
    });
  }
  // Cast the silhouette of the arcade and raised planters on the stone.
  // This inexpensive mask is baked; it never touches the dynamic shadow map.
  for(const sign of [-1,1]){
    const edge=c.createLinearGradient(103*sign,0,124*sign,0);
    edge.addColorStop(0,'#1c334100');edge.addColorStop(.65,'#253c5033');edge.addColorStop(1,'#152339aa');
    rect(sign*114,0,22,64,edge);
    haze(sign*103.5,0,29,25.5,'#59645d');
    for(const v of [-1,1]){
      const x=sign*23.65,z=v*22;
      for(let pad=.05;pad<1.1;pad+=.135)rect(x,z,14.5+pad*2,6.65+pad*2,'#182b3013');
      for(const i of [0,24,48,72,96]){
        if(!i&&sign===1)continue;
        const u=i*sign;
        haze(u-1.1,28.75*v,4.68,3.78,'#48594d');
        for(const dir of [-1,1])haze(u+dir*9-1.69,29.2*v,4.56,5.91,'#40594e');
      }
    }
  }
  const mask=document.createElement('canvas');mask.width=2048;mask.height=512;
  const g=mask.getContext('2d');
  g.translate(1024,256);g.scale(2048/width,512/height);g.fillStyle='#182e41';
  for(const s of [-1,1]){
    for(const t of [-1,1]){
      const x=s*23.65,z=t*22;
      g.fillRect(x-9.43,z-2.75,14.8,7.27);
      g.fillRect(x-7.1,z-3.35,14.24,6.65);
      g.beginPath();g.ellipse(x-9.67,z+1.15,1.27,.95,-.3,0,tau);g.fill();
    }
    for(let i=-4;i<=4;i++){
      const x=i*24,z=s*30;
      g.fillRect(x-4.22,z-.83,3.66,3.26);
      for(const k of [-1,1]){
        const u=x+k*10;
        g.beginPath();g.moveTo(u,z-1.29);g.lineTo(u,z+1.23);
        g.lineTo(u-2.31,z+2.29);g.lineTo(u-6.38,z+2.83);
        g.lineTo(u-3.35,z+.12);g.closePath();g.fill();
      }
    }
    for(const k of [-1,1]){
      g.fillRect(s*124-6,24.45*k-4,10,11);
      g.beginPath();g.ellipse(s*126-7,3.6,5.46,7.79,-.16,0,tau);g.fill();
    }
  }
  g.fillRect(118.2,-28.6,8,57.2);
  c.save();c.setTransform(1,0,0,1,0,0);
  c.globalAlpha=.22;c.filter='blur(5px)';c.drawImage(mask,0,0,cv.width,cv.height);c.restore();
  // Light variation from cloud cover on the two sides of the deck.
  for(const t of [-1,1]){
    const shade=c.createLinearGradient(0,0,0,29*t);
    shade.addColorStop(0,'#24424705');shade.addColorStop(.35,'#65765d0b');shade.addColorStop(1,'#10414525');
    rect(0,16*t,253,32,shade);
    for(let i=-7;i<=7;i++){
      const x=i*15.63;
      for(let k=0;k<18;k++){
        const a=rand()*tau,r=rand()*3.13;
        at(x+Math.cos(a)*r,t*(26.5+Math.sin(a)*r),()=>diamond(0,0,.075,.18,['#937342','#ebe9ad','#ce9976','#749357'][k%4]),a);
      }
    }
  }
  // Mottled grain at a fixed scale, without making full-sized CPU pixel copies.
  const grain=document.createElement('canvas');grain.width=grain.height=256;
  const ctx=grain.getContext('2d'),px=ctx.createImageData(256,256);
  for(let i=0;i<px.data.length;i+=4){
    const n=rand()>.5?252:12;
    px.data[i]=px.data[i+1]=px.data[i+2]=n;px.data[i+3]=rand()*18;
  }
  ctx.putImageData(px,0,0);c.setTransform(1,0,0,1,0,0);c.fillStyle=c.createPattern(grain,'repeat');c.fillRect(0,0,cv.width,cv.height);
  const tex=new THREE.CanvasTexture(cv);tex.encoding=THREE.sRGBEncoding;tex.anisotropy=4;
  const floor=new THREE.Mesh(new THREE.PlaneGeometry(width,height),new THREE.MeshBasicMaterial({map:tex}));
  floor.name='天律长廊 / 星仪石嵌';floor.rotation.x=-Math.PI/2;floor.position.y=.04;floor.userData.arkOwned=true;root.add(floor);
  return [cv.width,cv.height];
}
