// MAP-231. Low masonry follows the original eight wall footprints exactly.
// Architecture beyond the parapet is below the lane so the near side never blocks the camera.
function court231(root){
  const solid=arenaBatch161(),lamp=arenaBatch161(),colors=new Map();
  const ink='211e30',basalt='373345',stone='5d5466',steel='827582',gold='be8951',pale='f7d48b',bronze='835238',wine='68102a',red='b41f37';
  const tau=Math.PI*2;
  let seed=231;
  const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  function tint(color,v){
    if(!colors.has(color))colors.set(color,arenaColor161('#'+color));
    return colors.get(color).map(n=>n*v);
  }
  const quad=(a,b,d,e,col,k=1,l=solid)=>{const rgb=tint(col,k);l.tri(a,b,d,rgb);l.tri(a,d,e,rgb)};
  function box(x,z,y,w,d,h,col,l=solid){
    const p=[[x-w/2,y,z-d/2],[x-w/2,y,z+d/2],[x+w/2,y,z+d/2],[x+w/2,y,z-d/2]],q=p.map(([a,u,b])=>[a,u+h,b]);
    quad(...q,col,1,l);
    for(let i=0;i<4;i++){const j=(i+1)%4;quad(p[i],p[j],q[j],q[i],col,[.72,.87,.93,.77][i],l)}
  }
  function cut(x,z,y,w,d,h,col,l=solid,n=6){
    const a=Array.from({length:n},(_,i)=>[x+w*Math.cos(i*tau/n),y+h*.42,z+d*Math.sin(i*tau/n)]);
    for(let i=0;i<n;i++){
      const j=(i+1)%n;
      l.tri(a[i],[x,y+h,z],a[j],tint(col,.72+.3*Math.cos(2*i)));
      l.tri(a[i],a[j],[x,y,z],tint(col,.48+.16*Math.sin(i)));
    }
  }
  function votive(x,z,y){
    box(x,z,y,.43,.43,.1,gold);box(x,z,y+.1,.29,.29,.54,'ffe2ab',lamp);
    cut(x,z,y+.62,.14,.14,.47,'ff8837',lamp,5);cut(x,z,y+.59,.125,.125,.32,'fffbc1',lamp,5);
  }
  function pier(x,z,y){
    for(const [dy,d,h,col] of [[0,2.84,.32,bronze],[.32,2.41,.72,basalt],[1.04,2.75,.14,gold],[1.18,2.52,.14,stone],[1.32,1.79,.12,ink]]){
      box(x,z,y+dy,d,d,h,col);
    }
    cut(x,z,y+1.41,.83,.83,1.28,red,lamp,8);
    for(const a of [-1,1])for(const b of [-1,1]){
      box(x+a*.87,z+b*.87,y+1.31,.14,.14,.63,gold);
      cut(x+a*.87,z+b*.87,y+1.9,.19,.19,.7,pale,solid,4);
    }
  }
  function roses(x,z,y,n){
    for(let j=0;j<n;j++){
      const u=x+(rnd()-.5)*2,v=z+(rnd()-.5)*.95,r=.25+rnd()*.4;
      cut(u,v,y-.16,r,r,.71,j%2?'352b38':'352a42',solid,5);
      cut(u,v,y+.25,r*.8,r*.69,.55,j%3?'ae1837':'71132d',solid,6);
      cut(u-.12,v+.09,y+.48,r*.41,r*.44,.38,j%2?'d53445':'db5561',solid,5);
    }
  }
  for(const wall of MAP.walls23){
    const ps=wall.points.map(duelPoint220),xs=ps.map(v=>v[0]),zs=ps.map(v=>v[1]);
    const w=Math.max(...xs)-Math.min(...xs),d=Math.max(...zs)-Math.min(...zs);
    const x=Math.min(...xs)+w/2,z=Math.min(...zs)+d/2;
    const wing=wall.id.startsWith('duel-wing'),h=wing?wall.height:2.32;
    box(x,z,-5,w,d,5.38,ink);
    box(x,z,.38,w-.04,d-.04,.19,gold);box(x,z,.57,w-.2,d-.2,h-.88,basalt);
    box(x,z,h-.31,w,d,.23,stone);box(x,z,h-.08,w,d,.09,gold);
    box(x,z,h+.01,w-.33,d-.33,.14,ink);
    if(wing){
      // Wing tops are low sarcophagi. Every ornament stays on the physical blocker.
      box(x,z,h+.15,w-1,d-1,.12,stone);
      box(x,z,h+.27,w-2,d-1.27,.05,gold);
      box(x,z,h+.32,w-2.28,d-1.51,.08,basalt);
      box(x,z,h+.4,w-2.6,2.36,.04,wine);
      cut(x,z,h+.43,4.9,.68,.39,gold,solid,4);
      cut(x,z,h+.53,1.48,1.12,.65,'e73453',lamp,8);
      for(const a of [-1,1]){
        for(let j=-2;j<=2;j++){
          const u=x+j*2.65;
          box(u,z+a*(d/2-.12),.61,2.39,.2,1.74,stone);
          box(u,z+a*(d/2-.065),.77,2.12,.125,1.43,ink);
          box(u,z+a*(d/2-.048),1.36,1.64,.093,.12,gold);
          box(u,z+a*(d/2-.047),.86,.11,.094,1.17,gold);
        }
        for(let j=-1;j<=1;j++)roses(x+3*j,z+a*1.86,h+.41,6);
        for(const s of [-1,1])votive(x+a*5.57,z+s*1.46,h+.42);
      }
    }else if(w>d){
      for(let i=-6;i<=6;i++){
        const u=i*19;
        pier(u,z,h+.15);
        for(const a of [-1,1]){
          const v=z+a*1.49;
          box(u,v,1.04,2.65,.24,1.01,bronze);box(u,v,1.14,2.44,.26,.82,wine);
          box(u+a*5.43,z,h+.15,7.18,2.29,.17,stone);
          for(let j=0;j<4;j++)roses(u+a*(2.7+j*1.7),z,h+.32,5);
          votive(u+a*1.8,z,h+.39);
        }
      }
    }else{
      for(const s of [-1,1])for(let i=0;i<3;i++)pier(x,s*(5+i*9.35),h+.15);
    }
  }

  function spire(x,z,base,w,d,h,roof,trim){
    const a=[[x-w,base,z-d],[x+w,base,z-d],[x+w,base,z+d],[x-w,base,z+d]];
    const peak=[x,base+h,z];
    for(let i=0;i<4;i++){
      const p=a[i],q=a[(i+1)%4];
      solid.tri(q,p,peak,tint(roof,[.62,.89,1,.75][i]));
      const r=p.map((v,j)=>v+(q[j]-v)*.036);
      solid.tri([p[0],base+.02,p[2]],[r[0],base+.02,r[2]],[x,base+h+.035,z],tint(trim,.89));
    }
  }
  // A recessed channel with gilded piers and an outer gothic arcade.
  for(const s of [-1,1]){
    box(0,39*s,-6,256,16,.48,ink);
    for(let i=-7;i<=7;i++){
      const x=i*17,z=s*46.5;
      box(x,z,-6,16.96,5.37,6.35,basalt);
      box(x,z,.35,16.96,5.27,.25,bronze);
      box(x,z,.60,16.96,5,.17,ink);
      for(let j=0;j<3;j++){
        const a=x+5*j-5;
        box(a,z,-3,4.5,4.42,9.2,ink);box(a,z,6.2,4.52,4.47,.17,bronze);
        for(const f of [-1,1]){
          const front=z+f*2.24;
          for(const k of [-1,1]){
            box(a+1.62*k,front,.8,.18,.28,4.93,bronze);
            box(a+1.62*k,front,5.66,.31,.40,.27,gold);
          }
          if(f===s){
            box(a,front,1.07,1.98,.17,4.32,basalt);
            cut(a,front+f*.16,1.27,.66,.13,3.89,wine,lamp,4);
          }
        }
        box(a,z-.01*s,6.37,4.37,4.3,.23,basalt);
        box(a,z-2.28*s,.94,1.96,.2,4.29,wine);
        cut(a,z-2.45*s,1.35,.7,.13,3.53,'e5443b',lamp,4);
        spire(a,z,6.6,2.45,2.34,j===1?7.59:5.5,j===1?wine:basalt,bronze);
        cut(a,z,j===1?13.6:11.5,.55,.55,2.3,gold,solid,4);
      }
      const u=x+8.51;
      box(u,z,-4,2.44,6.65,12.64,stone);box(u,z,8.64,2.53,6.71,.23,gold);
      spire(u,z,8.87,1.58,3.53,5.62,ink,gold);
      for(let j=0;j<10;j++){
        const v=s*(32.41+rnd()*10);
        box(x+rnd()*15-7.5,v,-3.45,2.42*rnd()+.47,.08,.018,j%2?'851734':'b23242',lamp);
      }
    }
    // Caps continue behind the two portals, never into the playing lane.
    box(s*134,0,-9,17,93,4,basalt);
    for(let i=-3;i<=3;i++){
      if(Math.abs(i)<3)continue;
      const z=i*7.55;
      box(131*s,z,-5,6.2,6.2,11,basalt);box(131*s,z,6,6.39,6.39,.33,bronze);
      spire(131*s,z,6.32,3.46,3.46,9,basalt,gold);
    }
  }
  // Distant roofs, lower than the parapet.
  for(let i=0;i<170;i++){
    const s=i%2?1:-1,x=(rnd()-.5)*328,z=s*(56+rnd()*46);
    const w=3+rnd()*7,h=-13+rnd()*9;
    box(x,z,-22,w,w,h+22,'1c1422');
    box(x,z,h,w+.2,w+.2,.22,'372135');
    spire(x,z,h+.22,w*.58,w*.58,w*.96,i%2?'362032':'271d30','66353a');
    for(let k=-1;k<=1;k++)box(x+k*w*.23,z-s*w*.507,h-2.4,.19,.14,1.32,k===0?'b95132':'6d3035',lamp);
  }
  for(const x of [-58,0,58])for(const sign of [-1,1]){
    const z=sign*37.82;
    box(x,z,-4.64,6.8,11.9,4.41,ink);
    box(x,z,-.23,6.37,11.9,.22,bronze);
    box(x,z,-.01,5.99,11.9,.11,basalt);
    for(const k of [-1,1]){
      box(x+2.8*k,z,.1,.13,11.3,.09,gold);
      for(const j of [-1,1])votive(x+k*2.4,z+j*4.8,.1);
    }
  }
  solid.mesh(root,arenaLit162({vertexColors:true}),'王庭 / 蔷薇石棺与尖顶回廊');
  lamp.mesh(root,new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide}),'王庭 / 烛焰与玻璃');
  const sky=document.createElement('canvas');sky.width=1024;sky.height=512;
  const c=sky.getContext('2d');
  c.fillStyle='#150e1b';c.fillRect(0,0,1024,512);
  for(let i=0;i<140;i++){
    const x=rnd()*1024,z=rnd()*512,r=20+rnd()*82,g=c.createRadialGradient(x,z,0,x,z,r);
    g.addColorStop(0,rnd()<.5?'#5d19344a':'#261c375d');g.addColorStop(1,'#19082000');c.fillStyle=g;c.fillRect(x-r,z-r,r*2,r*2);
  }
  for(let i=0;i<1700;i++){c.fillStyle=i%2?'#dc363e94':'#f2965c6c';c.fillRect(rnd()*1024,rnd()*512,.3+rnd()*.7,.74)}
  // Wide expanse behind the map. Blood-red reflections sit outside both long walls.
  const plane=(cv,w,h,y,label)=>{
    const tex=new THREE.CanvasTexture(cv);tex.encoding=THREE.sRGBEncoding;
    const mesh=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map:tex}));
    mesh.rotation.x=-Math.PI/2;mesh.position.y=y;mesh.userData.arkOwned=true;mesh.name=label;root.add(mesh);
  };
  plane(sky,620,390,-21,'王庭 / 暮色');
  const cv=document.createElement('canvas');cv.width=2048;cv.height=1024;
  const ctx=cv.getContext('2d');
  ctx.fillStyle='#450b1f';ctx.fillRect(0,0,2048,1024);
  for(let i=0;i<9600;i++){
    const x=rnd()*2048,z=rnd()*1024;
    ctx.fillStyle=['#9818365e','#290d226e','#8f162b3f','#d1343944'][i%4];
    ctx.beginPath();ctx.ellipse(x,z,1+rnd()*26,.8+rnd()*2,.06,0,tau);ctx.fill();
  }
  for(const s of [-1,1]){
    const z=512+s*404;
    const fade=ctx.createLinearGradient(0,512+s*328,0,512+s*478);
    for(const [t,col] of [[0,'#14081bea'],[.32,'#280e1970'],[.53,'#540d1d27'],[.85,'#180912cd'],[1,'#110c1bfd']])fade.addColorStop(t,col);
    ctx.fillStyle=fade;ctx.fillRect(0,z-79,2048,158);
    for(let i=-7;i<=7;i++){
      const x=1024+i*128;
      const g=ctx.createRadialGradient(x,z,0,x,z,65);
      g.addColorStop(0,'#ff263d8b');g.addColorStop(1,'#ec182900');ctx.fillStyle=g;ctx.fillRect(x-64,z-64,128,128);
      for(let j=0;j<19;j++){
        ctx.fillStyle=j%3?'#ec4a3949':'#ff9c595e';ctx.fillRect(x-10+rnd()*13,z-37+rnd()*74,1+rnd()*18,1.2);
      }
    }
  }
  plane(cv,272,96,-3.49,'王庭 / 两岸血渠');
  return {walls:MAP.walls23.length,wingWalls:4,drawCalls:4};
}
