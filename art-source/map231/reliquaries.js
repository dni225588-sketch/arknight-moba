// MAP-231-01 · isolated landmarks outside the 1v1 deck. All values in lane space.
function reliquaries231(root) {
  if(root.userData.reliquaries231)return root.userData.reliquaries231;
  const shell=arenaBatch161(), crystal=arenaBatch161(), colors=new Map();
  const {sin,cos,PI}=Math,tau=2*PI;
  const ink='151425', basalt='29273a', slate='474252', bronze='87532d', brass='c0874c', gilt='e4ae63', gold='ffdf9b';
  const wine='5f0b27', velvet='96152f', red='cc1236', ruby='f22044', flare='ff7063';
  const stats={chalices:0,gates:0,pennants:0,drawCalls:0,triangles:0,decorativeOnly:true,collisionChanged:false};
  function rgb(hex){
    if(!colors.has(hex))colors.set(hex,arenaColor161('#'+hex));
    return colors.get(hex);
  }
  function tri(a,b,c,col,m=shell){m.tri(a,b,c,rgb(col))}
  function quad(a,b,c,d,col,m=shell){tri(a,b,c,col,m);tri(a,c,d,col,m)}
  const hue=(col,i)=>Array.isArray(col)?col[i%col.length]:col;
  // Cut profiles use a point at either end, with no coincident cap triangles.
  function lathe(P,n,profile,mat=shell,phase=PI/n){
    let prev,pr;
    for(const [y,r,col] of profile){
      const ring=Array.from({length:n},(_,i)=>P(r*cos(tau*i/n+phase),y,r*sin(tau*i/n+phase)));
      if(prev)for(let i=0;i<n;i++){
        const k=(i+1)%n, tone=hue(col,i);
        if(!r)tri(prev[i],ring[i],prev[k],tone,mat);
        else if(!pr)tri(prev[i],ring[i],ring[k],tone,mat);
        else quad(prev[i],ring[i],ring[k],prev[k],tone,mat);
      }
      prev=ring;pr=r;
    }
  }
  function box(P,x,y,d,w,h,l,t,top=t){
    const loop=v=>[[1,1],[1,-1],[-1,-1],[-1,1]].map(([i,j])=>P(x+i*w/2,v,d+j*l/2));
    const a=loop(y),b=loop(y+h);
    quad(...b,top);
    for(let i=0;i<4;i++){const k=(i+1)%4;quad(a[i],a[k],b[k],b[i],hue(t,i))}
  }
  // Each rib has its own gilded crest and shaded side facets.
  function rib(P,steps,color,edge){
    let prev;
    for(const [x,y,w,d] of steps){
      const cross=[P(x-w,y,0),P(x,y,d),P(x+w,y,0),P(x,y,-d)];
      if(prev)for(let j=0;j<4;j++){
        const k=(j+1)%4;
        quad(prev[j],cross[j],cross[k],prev[k],j%2?color:edge);
      }
      prev=cross;
    }
  }
  function jewel(P){
    lathe(P,8,[[0,0],[1.97,1.17,[wine,red,ruby,velvet]],[2.74,.91,[ruby,flare,red,ruby]],
      [4.25,0,[red,ruby,flare,red]]],crystal,0);
    // Fine reflected highlights in the faces of the long ruby.
    for(let i=0;i<4;i++){
      const a=i*PI/2, pt=(r,y,s)=>P(r*cos(a)-s*sin(a),y,r*sin(a)+s*cos(a));
      tri(pt(1.184,1.96,0),pt(.929,2.74,0),pt(.604,2.75,.67),'ffae84',crystal);
    }
  }
  for(const x of [-58,0,58])for(const z of [-34.5,34.5]){
    const scale=x===0?1.18:1, P=(u,y,v)=>[x+scale*u,scale*y,z+scale*v];
    lathe(P,8,[[-10,2.77],[-1,2.77,ink],[0,3,slate],[.24,3,bronze],[.4,2.82,gilt],[.57,2.82,ink],
      [.87,2.37,slate],[1.15,2.34,basalt],[1.25,2.42,brass],[1.46,1.84,bronze],
      [1.9,1.58,[basalt,wine]],[2.33,1.86,[slate,basalt]],[2.54,2.22,brass],
      [2.92,2.45,ink],[3.10,2.53,gilt],[3.20,2.27,gold],[2.87,1.82,wine],[2.87,0,red]]);
    lathe(P,12,[[2.901,0],[2.901,1.80,ruby],[2.942,1.85,flare]],crystal);
    jewel((u,y,v)=>P(u,3.43+y,v));
    for(let i=0;i<8;i++){
      const a=i*PI/4, F=(u,y,v)=>P(u*cos(a)-v*sin(a),y,u*sin(a)+v*cos(a));
      if(i%2){
        rib(F,[[2.23,2.7,.18,.3],[2.5,3.26,.14,.34],[2.62,4.14,.18,.15],[2.58,5.39,.015,.01]],bronze,gilt);
      }else{
        rib(F,[[2.09,2.46,.33,.43],[2.38,3.43,.25,.34],[2.13,5.86,.19,.23],
          [1.56,7.23,.15,.22],[.32,8.32,.09,.10],[.07,8.48,.02,.015]],basalt,brass);
        rib(F,[[2.51,3.18,.075,.09],[2.32,5.86,.064,.067],[1.71,7.23,.068,.055],
          [.39,8.35,.035,.037]],brass,gold);
      }
    }
    lathe(P,6,[[7.92,0],[8.39,.48,gilt],[8.66,.29,bronze],[9.35,0,gold]]);
    stats.chalices++;
  }
  // A folded banner on each side of both entries. Embroidery follows the folds.
  function banner(P,side){
    const F=(u,v,delta=0)=>P(side*(12.19+u*2.11),11.89-v*8.58, -1.27-.21*cos(5.85*u+v)-.5*v*v-delta);
    const tip=u=>1+.25*(1-Math.abs(u));
    for(let j=0;j<12;j++){
      const a=j/6-1,b=(j+1)/6-1;
      for(let k=0;k<4;k++){
        const y=k/4,h=(k+1)/4;
        quad(F(a,y*tip(a)),F(b,y*tip(b)),F(b,h*tip(b)),F(a,h*tip(a)),[wine,velvet,red,velvet,wine,velvet][j%6]);
      }
      for(const y of [.99,.943])quad(F(a,y*tip(a),.035),F(b,y*tip(b),.035),F(b,(y-.018)*tip(b),.035),F(a,(y-.018)*tip(a),.035),gilt);
      quad(F(a,.06,.04),F(b,.06,.04),F(b,.084,.04),F(a,.084,.04),gold);
    }
    for(const k of [-1,1]){
      for(const j of [0,.25,.5,.75])quad(F(k*.93,j,.061),F(k*.97,j,.061),F(k*.97,j+.25,.061),F(k*.93,j+.25,.061),brass);
      // Split crown around the drop. The reverse is also embroidered.
      for(const d of [-.35,.35]){
        const A=(w,h)=>F(w*k,h,d);
        quad(A(0,.91),A(.62,.49),A(.72,.30),A(.37,.56),gilt);
        tri(A(.35,.57),A(.37,.25),A(.21,.43),gold);
        tri(A(0,.69),A(.18,.50),A(0,.22),k>0?brass:gold);
      }
    }
    stats.pennants++;
  }
  for(const side of [-1,1]){
    const P=(u,y,d)=>[side*(130+d),y,side*u];
    box(P,0,-18,0,32,18.42,7.9,ink,basalt);
    for(let i=0;i<3;i++)box(P,0,.42+i*.22,0,28-i*.44,.22,7.45-i*.82,i===2?brass:ink,slate);
    for(const k of [-1,1]){
      for(const [x,scale] of [[7.71,1],[15.27,.77]]){
        const F=(u,y,v)=>P(k*(x+u*scale),y*scale,v*scale);
        lathe(F,8,[[.41,2.18],[1.31,2.35,slate],[1.52,2.26,gilt],[2.65,1.72,basalt],[2.97,1.86,bronze],
          [3.13,1.76,gilt],[3.54,1.49,ink],[10.4,1.36,[basalt,slate]],[10.77,1.65,bronze],
          [10.97,1.74,gilt],[11.82,1.74,ink],[12.02,1.8,gold],[12.18,1.57,bronze],[13.7,1.34,[wine,velvet]],
          [13.99,1.58,brass],[14.26,1.47,ink],[17.83,.24,[basalt,brass]],[18.1,.34,gilt],[19.27,0,gold]]);
        for(const j of [-1,1])for(const d of [-1,1]){
          box(F,j*.83,3.13,d*1.16,.18,7.59,.23,brass);
          const Q=(u,h,v)=>F(j*1.17+u,h,d*1.17+v);
          lathe(Q,5,[[11.64,.32],[12.14,.35,brass],[12.92,.22,ink],[14.45,0,gold]]);
        }
      }
      box(P,k*11.37,11.86,-1.06,8.42,.29,.33,bronze,gold);
      banner(P,k);
      // Both jambs and the pitched ridge have a return, visible when seen from above.
      const arch=[[6.73,1.05],[6.73,6.87],[6.33,8.96],[5.12,11.51],[3.2,13.96],[0,16.93]];
      for(let j=1;j<arch.length;j++){
        const E=(i,r,d)=>P(k*arch[i][0]*(1+r*.26),arch[i][1]+r*(i<=1?0:1.94),d);
        quad(E(j-1,1,-1.31),E(j,1,-1.31),E(j,1,1.31),E(j-1,1,1.31),slate);
        quad(E(j-1,0,-1.31),E(j,0,-1.31),E(j,0,1.31),E(j-1,0,1.31),bronze);
        for(const d of [-1,1])for(const [lo,hi,t] of [[0,.1,gold],[.1,.24,bronze],[.24,.68,ink],[.68,.8,brass],[.8,.9,basalt],[.9,1,gilt]])
          quad(E(j-1,lo,d*1.31),E(j,lo,d*1.31),E(j,hi,d*1.31),E(j-1,hi,d*1.31),t);
      }
    }
    // Hanging royal coronet visible through the open arch, not a gameplay target.
    lathe(P,8,[[7,0],[8.44,2.36,bronze],[8.72,2.41,gold],[9.56,2.54,wine],[9.78,2.6,gilt],[9.78,1.99,ink]]);
    for(let i=0;i<8;i++){
      const a=i*PI/4, F=(u,y,v)=>P(u*cos(a)-v*sin(a),y,u*sin(a)+v*cos(a));
      rib(F,[[2.26,8.36,.16,.66],[2.43,9.51,.33,.8],[2.88,10.33,.24,.45],[3.46,i%2?11.41:12.55,.02,.02]],bronze,gold);
      quad(F(2.77,8.64,0),F(2.81,9.53,-.43),F(3.1,10.41,0),F(2.81,9.53,.43),ruby,crystal);
    }
    jewel((u,y,v)=>P(u*1.36,9.01+y*1.42,v*1.36));
    lathe(P,6,[[14.81,0],[15.47,.36,gold],[15.73,.105,bronze],[17.8,.105,brass],[18.97,.76,gilt],[20.46,0,gold]]);
    stats.gates++;
  }
  const metal=arenaLit162({vertexColors:true}),glass=new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide});
  for(const [batch,mat,label] of [[shell,metal,'鎏金棺盏与王座门'],[crystal,glass,'悬血晶']]){
    const mesh=batch.mesh(root,mat,'猩红长廊 / '+label);
    mesh.raycast=()=>{};
    mesh.userData.providesConcealment=false;
    mesh.castShadow=false;
    mesh.receiveShadow=mat===metal;
    stats.triangles+=batch.p.length/9;
    stats.drawCalls++;
  }
  root.userData.reliquaries231=stats;
  return stats;
}
