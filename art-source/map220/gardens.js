// All tall planting lives in the parapet or in a real wing wall. No ornamental
// shrubs inside the lane that a player could mistake for a hiding place.
function duelGardens220(root){
  const b=arenaBatch161(),glass=arenaBatch161(),colors=new Map(),tau=Math.PI*2;
  const milk='d8d3bc',pearl='e5dac0',grey='96a4a0',steel='5c7379',ink='304f56',gold='ca994b',glint='f3d38c',brass='8b6338';
  const stats={walls:0,lamps:0,cypress:0,flowerbeds:0};
  let seed=1115;
  const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const rgb=(hex,m=1)=>{
    if(!colors.has(hex))colors.set(hex,arenaColor161('#'+hex));
    return colors.get(hex).map(n=>n*m);
  };
  function quad(a,d,e,f,col,batch=b){
    batch.tri(a,d,e,col);batch.tri(a,e,f,col);
  }
  function box(x,z,y,w,h,d,col){
    const l=x-w/2,r=x+w/2,n=z-d/2,s=z+d/2;
    const a=[[l,y,n],[l,y,s],[r,y,s],[r,y,n]],t=a.map(p=>[p[0],y+h,p[2]]);
    quad(...t,rgb(col));
    for(let i=0;i<4;i++){const j=(i+1)%4;quad(a[i],a[j],t[j],t[i],rgb(col,[.78,.88,.98,.86][i]))}
  }
  function body(x,z,rx,rz,n,rings,phase=0,batch=b){
    let lower;
    for(const [y,r,col] of rings){
      const upper=[];
      for(let i=0;i<n;i++){
        const a=phase+tau*i/n;
        upper.push([x+Math.cos(a)*rx*r,y,z+Math.sin(a)*rz*r]);
      }
      if(lower)for(let i=0;i<n;i++){
        const j=(i+1)%n;
        const v=rgb(col,.82+.18*Math.sin(i*14.12+x*2.65));
        if(r===0)batch.tri(lower[i],upper[i],lower[j],v);
        else quad(lower[i],upper[i],upper[j],lower[j],v,batch);
      }
      lower=upper;
    }
  }
  function cypress(x,z,y,h,r){
    const k=rnd(),leaf=k<.5?'296753':'22584e';
    body(x,z,r,r*.85,7,[[y,.45],[y+h*.18,1.02,'20473c'],[y+h*.53,.88,leaf],[y+h*.86,.46,k<.5?'48835a':'327264'],[y+h,0,'79a059']],k*tau);
    stats.cypress++;
  }
  function bud(x,z,y,r,shade){
    body(x,z,r,r*.9,5,[[y,.35],[y+r*.67,1,shade[0]],[y+1.28*r,0,shade[1]]],rnd()*tau);
  }
  const coral=['c34e41','ef8666'],butter=['dc9331','ffdd68'],pink=['c66a7d','ffd5be'],white=['b3b581','fff0c8'];
  function bloom(x,z,y,r,col){
    bud(x,z,y,r,['335546','73953d']);
    for(let i=0;i<6;i++){
      const u=x+Math.cos(i*2.4)*r*.6,v=z+Math.sin(i*2.4)*r*.5;
      bud(u,v,y+(.66+rnd()*.36)*r,r*(.18+rnd()*.28),col);
    }
  }
  // Rounded flowering crowns break the rhythm of the clipped cypresses.
  function tree(x,z,h,col){
    body(x,z,.43,.43,5,[[1.71,1.18],[h-.61,.69,'654533']]);
    const leaves=['24483b','487a51'];
    for(let k=0;k<9;k++){
      const a=k*2.38,r=k<6?1.19:.6;
      const u=x+r*Math.sin(a),v=z+r*.76*Math.cos(a);
      const y=h-1.74+k*.25;
      const c=k<2?leaves:col;
      const radius=.99+.28*rnd();
      body(u,v,radius,radius,6,[[y,.34],[y+.57,.95,c[0]],[y+1.22,.86,c[1]],[y+1.57,0,k>4?(x<0?'ffc6bb':'ffd373'):c[1]]],a);
    }
  }
  function beacon(x,z,y,r,high){
    const team=x<-1?'33979b':x>1?'be5942':'477979';
    const light=x<-1?'83fdf3':x>1?'ffba61':'fff1b7';
    const h=high?1.38:1;
    body(x,z,r,r,8,[[y,1.11],[y+.27,1.11,brass],[y+.55,.74,gold],[y+1.34*h,.63,milk],[y+1.51*h,.85,glint],
      [y+1.64*h,.73,brass],[y+2.44*h,.74,team],[y+2.53*h,.89,gold],[y+2.98*h,.4,team],[y+3.38*h,0,gold]],tau/16);
    body(x,z,r,r,8,[[y+1.85*h,.756],[y+2.25*h,.756,light]],tau/16,glass);
    body(x,z,r,r,5,[[y+3.18*h,.08],[y+3.59*h,.24,glint],[y+4.11*h,0,light]],0,glass);
    stats.lamps++;
  }
  for(const s of [-1,1]){
    const z=s*30.26;
    box(0,z,-.1,247,1.55,3.29,grey);
    box(0,z,1.4,247,.32,3.35,milk);
    box(0,z,1.72,247,.16,3.12,ink);
    for(const sign of [-1,1]){
      box(0,z+sign*1.48,1.72,220,.47,.27,pearl);
      box(0,z+sign*1.61,1.15,220,.12,.12,gold);
      box(0,z+sign*1.5,2.19,220,.085,.33,gold);
    }
    // Garden bays, pairs of cypresses and stained lanterns at the piers.
    for(let i=-4;i<=4;i++){
      const x=i*24;
      for(const dir of [-1,1]){
        const u=x+dir*10;
        cypress(u,z,1.8,7.5+rnd()*2.1,1.45);
        cypress(u-dir*2,z+s*.35,1.82,4.95+rnd(),1.14);
        if((3*i+dir*s+18)%4<2)tree(x+dir*4.65,z+.32*s,5.47+rnd(),x<0?pink:(i%2?coral:butter));
        for(let k=0;k<5;k++){
          const v=x+dir*(2.03+k*1.54)+.39*(rnd()-.5);
          const col=(i+s+k)%3===0?white:x<0?(k%2?pink:butter):(k%2?coral:butter);
          bloom(v,z-.42*s,1.94,1.02+rnd()*.35,col);
          bud(v,z+.58*s,2,.91,['284c39','5c904b']);
        }
      }
      box(x,z,.09,3.27,2.45,3.42,milk);box(x,z,2.54,3.55,.21,3.6,gold);
      box(x,z,2.75,3.22,.3,3.32,pearl);box(x,z,3.05,2.54,.13,2.66,steel);
      beacon(x,z,3.17,1.09,true);
      for(const a of [-1,1]){
        box(x+1.12*a,z,0, .37,2.53,3.56,grey);
        box(x+1.12*a,z,2.21,.46,.16,3.67,gold);
      }
      box(x,z+s*1.758,.34,1.38,1.79,.19,ink);
      box(x,z+s*1.877,.42,.89,1.51,.094,x<0?'388b93':'c56344');
      stats.flowerbeds++;
    }
  }
  // Four low, gilded planters exactly atop the corresponding collision polygons.
  for(const wall of MAP.walls23.filter(w=>w.id.startsWith('duel-wing'))){
    const points=wall.points.map(duelPoint220),xs=points.map(p=>p[0]),zs=points.map(p=>p[1]);
    const w=Math.max(...xs)-Math.min(...xs),d=Math.max(...zs)-Math.min(...zs);
    const x=Math.min(...xs)+w/2,z=Math.min(...zs)+d/2,H=wall.height;
    box(x,z,0,w,.44,d,steel);box(x,z,.42,w,.29,d,milk);
    box(x,z,.68,w-.42,H-.6,d-.4,grey);box(x,z,H-.54,w-.21,.51,d-.15,milk);
    box(x,z,H-.09,w,.13,d,gold);box(x,z,H+.04,w,.25,d,pearl);
    box(x,z,H+.29,w-.88,.055,d-1,ink);
    for(const n of [-1,1]){
      for(let i=-2;i<=2;i++){
        const u=x+i*2.59;
        box(u,z+n*(d/2-.15),.78,2.27,1.37,.11,steel);
        box(u,z+n*(d/2-.068),.9,1.98,1.19,.12,i===0?(x<0?'39838a':'a6583d'):'bdc3af');
        box(u,z+n*(d/2-.012),1.39,1.67,.11,.08,gold);
        box(u,z+n*(d/2-.012),1.09,.13,.84,.08,gold);
      }
      const end=x+n*(w/2-1.1);
      box(end,z,H+.32,1.96,.25,5.8,milk);
      for(const side of [-1,1])box(end,z+side*2.25,H+.57,1.46,.13,1.01,gold);
      beacon(end,z,H+.57,.76,false);
    }
    for(let i=-3;i<=3;i++)for(const side of [-1,1]){
      const u=x+i*1.37;
      bloom(u,z+side*1.51,H+.36,1.03,i%2===0?white:x<0?pink:butter);
      bud(u,z+side*.32,H+.36,1.08,['254d3a','638942']);
      if(side===1 && i%2===0)cypress(u,z,H+.34,i===0?3.38:2.49,.98);
    }
    stats.walls++;
  }
  // Darker tones sit below the white coping stones and under the leaves.
  for(let i=0;i<b.p.length;i+=3){
    const y=b.p[i+1],k=Math.min(1,.49+.09*y);
    b.c[i]*=k;b.c[i+1]*=k;b.c[i+2]*=Math.min(1,k+.064);
  }
  const m=b.mesh(root,arenaLit162({vertexColors:true}),'天律长廊 / 柏树与月桂花台');
  m.receiveShadow=true;m.castShadow=false;
  glass.mesh(root,new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide}),'天律长廊 / 圣灯');
  stats.triangles=(b.p.length+glass.p.length)/9;
  return stats;
}
