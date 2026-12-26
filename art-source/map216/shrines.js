// 云冠圣庭 • One atlas and three ground quads, owned by the current arena.
// The north of each tile points toward world +X, its east toward +Z.
function shrines216(root) {
  if (!root || root.userData.shrines216) return root?.userData?.shrines216;
  const mid = MAP.lanes?.find(l => l.id === 'mid')?.points;
  const crossing = mid?.reduce((a,b) => Math.hypot(a.x,a.z)<Math.hypot(b.x,b.z) ? a : b);
  const moon = MAP.objectives?.find(o => o.epic163 === 'baron');
  const sun = MAP.objectives?.find(o => o.epic163 === 'dragon');
  if (!crossing || !moon || !sun) return null;

  const atlas = document.createElement('canvas');
  atlas.width = atlas.height = 1024;
  const c = atlas.getContext('2d'), pi = Math.PI, tau = pi * 2;
  const {cos,sin} = Math;
  let seed = 0x19ba278a;
  const random = () => ((seed = Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296;
  const pick = a => a[Math.floor(random()*a.length)];
  const polar = (r,t) => [r*cos(t),r*sin(t)];
  const brass='#b58a4b', bronze='#755434', gold='#e7bd76', light='#ffedbb';
  const stone='#ddd8c2', white='#f7eed4', jade='#2a6665', dark='#21494e';
  const pos=[], tex=[], indices=[], labels=[];
  function gradient(x1,y1,x2,y2,...colors) {
    const g=c.createLinearGradient(x1,y1,x2,y2);
    colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v));return g;
  }
  function gilding() {return gradient(-140,-185,130,190,'#a47541','#f6d99c','#c39351','#f7da96','#986335')}
  function paint(fill,stroke,width=1) {
    if(fill){c.fillStyle=fill;c.fill()}
    if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke()}
  }
  function poly(points,fill,stroke,width) {
    c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));
    if (fill) c.closePath();paint(fill,stroke,width);
  }
  function circle(r,fill,stroke,w=1,x=0,y=0) {
    c.beginPath();c.arc(x,y,r,0,tau);paint(fill,stroke,w);
  }
  function arc(r,a,b,col,w=1) {
    c.beginPath();c.arc(0,0,r,a,b);paint(null,col,w);
  }
  function sector(r,R,a,b,col,stroke,w=1) {
    c.beginPath();c.arc(0,0,R,a,b);c.arc(0,0,r,b,a,true);c.closePath();paint(col,stroke,w);
  }
  function rotate(t,fn) {c.save();c.rotate(t);fn();c.restore()}
  function wheel(n,fn,t=0) {for(let i=0;i<n;i++)rotate(t+tau*i/n,()=>fn(i))}
  function jewel(x,y,a,b,base,tip) {
    poly([[x-a,y],[x,y-b],[x+a,y],[x,y+b]],base,bronze,1.25);
    poly([[x-a+1.4,y],[x,y-b+1],[x+a-1.4,y],[x,y+b*.08]],tip);
    poly([[x-a+1.4,y],[x,y-b+1],[x,y]],'#fffcef99');
  }
  function star(x,y,r,fill=white,k=.25) {
    const p=[];for(let i=0;i<8;i++){const [a,b]=polar(i%2?r*k:r,i*pi/4);p.push([x+a,y+b])}
    poly(p,fill);
  }
  function surround(r) {
    const sh=c.createRadialGradient(1,3,r*.9,1,3,r+13);
    sh.addColorStop(0,'#152e32a0');sh.addColorStop(.49,'#152e3288');sh.addColorStop(1,'#152e3200');
    circle(r+14,sh,null,0,1,3);
    circle(r,'#71634c','#604d36',3);
    circle(r-3,gilding(),light,1.6);
    circle(r-9,stone,bronze,2.2);
  }
  function marble(r,R,n) {
    wheel(n,()=>{
      sector(r,R,.004,tau/n-.004,pick(['#d0d0be','#eae4d1','#d8dbcb','#e1e1ce','#ccd5c8','#e9e5cf']),'#9d987e',1.15);
      arc(R-1,.009,tau/n-.009,'#fffbe4',1.7);
      poly([[r+.1,.9],[R-.4,.9]],null,'#fffbe4',1.05);
    });
    c.save();c.beginPath();c.arc(0,0,R,0,tau);c.arc(0,0,r,tau,0,true);c.clip('evenodd');
    for(let j=0;j<125;j++){
      const a=random()*tau, len=8+random()*32;
      let [x,y]=polar(r+random()*(R-r),a);const q=[[x,y]];
      for(let i=0;i<6;i++){
        x+=len*.15+random()*4; y+=len*.08+random()*6-3.8;q.push([x,y])
      }
      poly(q,null,j%2?'#9d9b8260':'#ffffeeaa',.5+random()*.95);
    }
    c.restore();
  }
  function compass() {
    surround(229);marble(175,217,32);
    circle(176,jade,bronze,3.1);circle(171,'#d4dbc5',gilding(),5);
    // Twelve engraved brass leaves on the pale marble horizon.
    wheel(16,i=>{
      const q=i%2===0;
      arc(197,.034,pi/8-.034,'#92754b',1.7);
      arc(200,.062,pi/8-.062,'#fff2bc',1.5);
      if(q){
        poly([[161,0],[195,-15],[237,0],[195,15]],gilding(),bronze,2.15);
        poly([[170,0],[195,-10],[226,0],[195,10]],dark,'#f8d995',1.35);
        jewel(199,0,14,5.3,'#367b78','#a2e4c5');
      }else jewel(197,0,11,6.6,'#a17438','#ffedb7');
    },pi/8);
    circle(157,gradient(-110,-130,75,145,'#1f5059','#418179','#24555a'),bronze,2);
    circle(154,null,light,2.5);
    circle(133,null,'#c99c50',3.5);
    circle(129,null,'#d8e8c5',1.6);
    wheel(96,i=>poly([[i%4===0?134:141,0],[151,0]],null,i%4===0?gold:'#fff4c3',i%4===0?2.9:1.45));
    wheel(8,()=>{
      poly([[106,-37],[117,0],[106,37],[80,0]],'#458078','#b5ceab',1.2);
      poly([[98,-29],[106,0],[98,29],[61,0]],null,gold,1.5);
      jewel(110,0,12,5.3,brass,'#e5d79e');
      circle(3,light,null,0,87,0)
    },pi/8);
    // Faceted jade and ivory needles aligned to both cardinal and lane axes.
    wheel(8,i=>{
      const r=i%2?128:171, span=i%2?15:20;
      poly([[4,0],[44,-span-3],[r,0],[44,span+3]],bronze,'#173f44',2.8);
      poly([[5,0],[44,-span],[r-4,0]],i%2?'#f1c178':'#fff1bf');
      poly([[5,0],[44,span],[r-4,0]],i%2?'#bb8344':'#c49b59');
      poly([[41,0],[55,-span*.45],[r-26,0],[55,span*.45]],i%2?'#5e8a73':'#206461',bronze,1.4);
      poly([[55,-span*.45],[r-26,0],[55,0]],'#acdcc1');
    });
    circle(36,gilding(),bronze,3);circle(29,dark,light,2);circle(24,'#428d80','#9ecaaf',2);
    jewel(0,0,13.6,25,'#287269','#c0f3d3');star(-4,-7,7,'#fcffe6');
  }
  function backing(a,b,night) {
    // Low, inset half-ring following the rear of the pit. The open side
    // has no raised ornaments or decals beyond the facility's inner radius.
    sector(171,226,a,b,night?'#304d61':'#854b36',bronze,2.8);
    arc(226,a,b,light,2.1);arc(219,a,b,brass,3.2);arc(177,a,b,light,2.3);
    for(let i=0;i<=12;i++){
      const t=a+(b-a)*i/12;
      rotate(t,()=>{
        if(i<12){
          const z=(b-a)/12;
          sector(181,217,.013,z-.013,i%2?stone:white,bronze,1.35);
          arc(210,.024,z-.024,'#b88f50',1.65);arc(186,.024,z-.024,'#b88f50',1.65);
          rotate(z/2,()=>jewel(197,0,7.8,4.8,night?'#275a69':'#af6139',night?'#aad8de':'#ffe39c'));
        }
        if(i%3===0){
          poly([[162,0],[201,-15],[238,0],[201,15]],gilding(),bronze,2.4);
          jewel(202,0,22,9,night?'#285471':'#984628',night?'#8fcbd7':'#f3b259')
        }
      })
    }
  }
  function lunar() {
    surround(178);
    backing(-pi*.5,pi*.57,true);
    circle(166,gradient(-95,-152,95,152,'#203f5b','#356978','#274661'),gold,2.5);
    circle(152,null,'#c6e5dd',1.6);
    for(let i=0;i<95;i++){
      const [x,y]=polar(144*Math.sqrt(random()),random()*tau);circle(.55+random()*1.34,'#d8ece3ba',null,0,x,y);
    }
    wheel(32,i=>{arc(159,.016,.132,i%4?'#9ebdc2':light,2.1);if(i%4===0)star(153,0,8,light)});
    // Waxing moon built from two continuous arcs with a hollow blue interior.
    c.save();c.rotate(-.43);c.translate(-10,-12);
    c.beginPath();c.moveTo(53,-87);
    c.bezierCurveTo(-70,-141,-160,39,-29,93);
    c.bezierCurveTo(13,111,67,88,81,51);
    c.bezierCurveTo(-18,98,-76,-48,53,-87);c.closePath();
    paint(gradient(-83,-87,-14,96,'#eff5e3','#a1cfd0','#e9e6bd'),light,3.7);
    c.beginPath();c.moveTo(23,-88);c.bezierCurveTo(-68,-96,-120,31,-29,79);
    c.bezierCurveTo(-3,91,21,88,46,80);paint(null,'#548d9f',2.9);
    c.restore();
    star(41,-31,44,gold,.19);star(41,-31,36,'#ffefc6',.16);
    star(84,-76,10,white);star(102,19,13,'#b9f0ef');star(-112,-62,10,'#c8e7eb');
    for(let k=0;k<3;k++){
      const y=76+14*k, w=109-k*14;
      c.beginPath();c.moveTo(-w,y);c.bezierCurveTo(-40,y-30,24,y+28,w,y-11);
      c.bezierCurveTo(35,y+39,-32,y-12,-w,y);paint(k===1?'#78b5bc':'#437d94','#f5e3b4',1.75)
    }
    star(0,126,8,light);
  }
  function solar() {
    surround(180);
    backing(pi*.52,pi*1.53,false);
    circle(168,gradient(-155,-132,98,132,'#693f35','#9a5831','#79432e'),gold,3);
    circle(156,null,'#fdde97',1.5);
    // Twelve curved, individually bevelled plumes surround the amber disk.
    wheel(12,i=>{
      const r=i%2?136:157;
      c.beginPath();c.moveTo(61,-3);
      c.bezierCurveTo(96,-31,111,18,r,-3);
      c.bezierCurveTo(127,27,90,44,61,-3);c.closePath();
      paint(i%2?'#db8846':'#e5ac5d',light,2.45);
      c.beginPath();c.moveTo(69,-2);c.bezierCurveTo(88,-19,111,14,r-12,2);
      c.bezierCurveTo(119,17,89,23,69,-2);paint('#ffdf99');
      c.beginPath();c.moveTo(92,18);c.quadraticCurveTo(109,24,123,15);paint(null,'#9d582e',2.5);
      rotate(-pi/13,()=>{jewel(136,0,15,5,'#c47c3f','#ffe5aa');circle(2.5,'#fff3c6',null,0,108,0)});
    },-pi/2);
    circle(71,'#a35d32',bronze,2.5);circle(68,null,light,3.1);circle(59,null,'#ffd686',2);
    circle(54,gradient(-20,-48,38,39,'#fff6c6','#ffd989','#d77f37'),gold,2.3);
    wheel(8,i=>{
      const r=i%2?27:47;
      poly([[0,0],[12,-9],[r,0],[12,9]],i%2?'#df944f':'#ac592f');
      poly([[0,0],[12,-9],[r,0]],'#fff2c3')
    });
    circle(13,'#be703a','#ffefc0',2);circle(8,'#ffdf82');
  }
  function tile(k,name,point,radius,paintTile) {
    const col=k%2,row=k>>1,offset=pos.length/3;
    c.save();c.translate(col*512+256,row*512+256);c.lineJoin='round';c.lineCap='round';
    paintTile();c.restore();
    const x=point.x,z=point.z,r=radius,h=k===0?.089:.175;
    // CCW in world space, top-left in canvas space. Gutter protects mip levels.
    pos.push(x+r,h,z-r, x-r,h,z-r, x-r,h,z+r, x+r,h,z+r);
    const u=col*.5,v=1-row*.5;
    tex.push(u,v,u,v-.5,u+.5,v-.5,u+.5,v);
    indices.push(offset,offset+1,offset+2,offset,offset+2,offset+3);
    labels.push({name,x,z,radius});
  }
  tile(0,'meridian',crossing,10.8,compass);
  tile(1,'crescent',moon,8.85,lunar);
  tile(2,'sunburst',sun,9.08,solar);
  const texture=arenaTexture161(atlas);
  texture.name='Cloudcourt216 / astronomical inlays';
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  geo.setAttribute('uv',new THREE.Float32BufferAttribute(tex,2));
  geo.setIndex(indices);geo.computeVertexNormals();geo.computeBoundingSphere();
  const mat=new THREE.MeshBasicMaterial({map:texture,transparent:true,opacity:.965,
    depthTest:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:0,polygonOffsetUnits:-3});
  const mesh=new THREE.Mesh(geo,mat);
  mesh.name='Cloudcourt216 / jade compass, lunar and solar mosaics';
  mesh.renderOrder=-29;mesh.castShadow=false;mesh.receiveShadow=false;
  mesh.userData.arkOwned=true;mesh.userData.providesConcealment=false;
  mesh.raycast=()=>{};
  root.add(mesh);
  return root.userData.shrines216={inlays:labels,drawCalls:1,triangles:6,decorativeOnly:true,collisionChanged:false};
}

