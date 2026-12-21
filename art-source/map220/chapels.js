// MAP-220 · Two terminal churches. The nave faces the lane and its cloisters
// return along the parapets. Everything is batched in the bridge's local frame.
function duelChapels220(root) {
  if (root.userData.duelChapels220) return root.userData.duelChapels220;
  const stats={chapels:0,domes:0,halos:0,arches:0,spires:0,triangles:0,drawCalls:0,
    decorativeOnly:true,collisionChanged:false};
  const {sin,cos,PI}=Math,tau=2*PI;
  const white='e1dbc8',cream='cbc9bb',cool='9ca8aa',steel='6e818c',rock='475a67',ink='21394b';
  const antique='946236',gold='d3a353',pale='f3d999',light='fff0ad';
  const stone=new THREE.MeshStandardMaterial({vertexColors:true,side:THREE.DoubleSide,roughness:.76,metalness:.09});
  const glass=new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide});
  stone.name='天律长廊 / 白岩与鎏金';stone.userData.cliff216=true;
  glass.name='天律长廊 / 日晷与珐琅彩窗';
  const colors=new Map();
  function rgb(c) {
    if (!colors.has(c)) colors.set(c,arenaColor161('#'+c));
    return colors.get(c);
  }
  for (const sign of [-1,1]) {
    const b=arenaBatch161(),g=arenaBatch161(),blue=sign<0;
    const [dark,roof,patina,bright,pane,accent]=blue?
      ['18475a','226879','398895','70abb0','82e7e5','33aecd']:
      ['692f37','a44738','be6243','de9065','ffd18a','fa824a'];
    // u runs across the facade, d starts at the back of the playable deck.
    const P=(u,h,d)=>[sign*(122.6+d),h,sign*u];
    let F=P;
    function tri(a,c,d,t,batch=b) {
      const color=rgb(t);
      if(batch===g){batch.tri(a,c,d,color);return}
      const i=batch.c.length;
      batch.tri(a,c,d,color);
      for(let j=0;j<9;j+=3){
        const u=batch.p[i+j],v=batch.p[i+j+1],w=batch.p[i+j+2];
        const k=Math.min(.94,.51+.049*v)*(.96+.04*cos(4*w+1.42*u));
        batch.c[i+j]*=k;batch.c[i+j+1]*=k;batch.c[i+j+2]*=Math.min(1,k+.084);
      }
    }
    function quad(a,c,d,e,t,batch=b) { tri(a,c,d,t,batch);tri(a,d,e,t,batch); }
    function box(x,z,w,l,lo,hi,c,top=c) {
      const a=x-w/2,k=x+w/2,j=z-l/2,f=z+l/2;
      const ring=y=>[F(a,y,j),F(k,y,j),F(k,y,f),F(a,y,f)];
      const low=ring(lo),high=ring(hi);
      for (let i=0;i<4;i++) {const n=(i+1)%4;quad(low[i],low[n],high[n],high[i],c);}
      quad(...high,top);
    }
    function turn(x,z,y,s,profile,n=8,phase=PI/n) {
      let prev;
      for(const [h,r,color] of profile){
        const ring=Array.from({length:n},(_,j)=>F(x+s*r*cos(tau*j/n+phase),y+s*h,z+s*r*sin(tau*j/n+phase)));
        if(prev) for(let j=0;j<n;j++){
          const k=(j+1)%n,c=Array.isArray(color)?color[j%color.length]:color;
          if(r) quad(prev[j],prev[k],ring[k],ring[j],c);
          else tri(prev[j],prev[k],ring[j],c);
        }
        prev=ring;
      }
    }
    function finial(x,z,y,s) {
      turn(x,z,y,s,[[0,.78],[.24,.87,antique],[.39,.72,pale],[1.16,.62,[cream,pane]],
        [1.36,.81,gold],[1.58,.65,white],[2.45,.31,patina],[2.75,.28,gold],[3.86,0,pale]],6);
    }
    function halo(x,z,y,r) {
      // Suspended compass rose, open at the centre to show the lantern beneath.
      turn(x,z,y,r,[[-.043,1],[0,1,antique],[.02,.934,gold],[-.043,.934,pale]],48,0);
      const mark=(a,d,t,h)=>F(x+r*(cos(a)*d-sin(a)*t),y+h,z+r*(sin(a)*d+cos(a)*t));
      for(let j=0;j<48;j++) {
        const a=tau*j/48,k=tau*(j+1)/48;
        for (const [ri,ro] of [[.948,.972],[1.11,1.131]]) {
          if(ri>1 && j%6===0)continue;
          quad(mark(a,ri,0,.108),mark(a,ro,0,.108),mark(k,ro,0,.108),mark(k,ri,0,.108),light,g);
        }
        if(j%3===0){
          const span=j%6===0?.089:.044,h=.152;
          quad(mark(a,.84,0,h),mark(a,.97,-span,h),mark(a,j%12===0?1.39:j%6===0?1.24:1.12,0,h),
            mark(a,.97,span,h),j%6===0?light:gold,g);
        }
      }
      stats.halos++;
    }
    function dome(x,z,y,s,hero=false) {
      const n=hero?24:12;
      const layers=[[0,1.02],[.054,1.035,white],[.097,.95,antique],[.424,.95,[cream,cool]],
        [.475,1,white],[.516,1.005,gold],[.57,.951,dark],[.735,.936,[dark,roof]],
        [.98,.85,[roof,patina]],[1.19,.70,[roof,patina]],[1.365,.49,[patina,bright]],
        [1.478,.22,[roof,patina]],[1.525,.207,gold],[1.53,0,antique]];
      turn(x,z,y,s,layers,n,0);
      for(let i=0;i<n;i++){
        const a=tau*(i+.5)/n;
        function point(angle,r,w,h){return F(x+s*(r*cos(angle)-w*sin(angle)),y+s*h,z+s*(r*sin(angle)+w*cos(angle)));}
        const at=(w,h,d=.95)=>point(a,d,w,h),r=hero?.066:.097;
        quad(at(-r,.134),at(r,.134),at(r,.335),at(-r,.335),ink);
        tri(at(-r,.335),at(r,.335),at(0,.402),ink);
        quad(at(-r*.62,.16,.954),at(r*.62,.16,.954),at(r*.62,.316,.954),at(-r*.62,.316,.954),i%3===0?pane:accent,g);
        if(hero && i%2)continue;
        const rib=(j,t)=>point(tau*i/n,layers[j][1]+.008,t*.013,layers[j][0]+.009);
        for(let j=6;j<11;j++) quad(rib(j,-1),rib(j,1),rib(j+1,1),rib(j+1,-1),j<8?gold:pale);
      }
      finial(x,z,y+s*1.528,s*.184);
      if(hero) halo(x,z,y+s*2.04,s*.68);
      stats.domes++;
    }
    function lancet(x,z,y,r,h) {
      // Enamel panes and spandrels share a recessed sill.
      const p=(u,v,d=0)=>F(x+u*r,y+v*h,z-d);
      const cut=[[0,1],[.55,1],[.74,.75],[.905,.37],[1,0]];
      for(let i=1;i<cut.length;i++){
        const [v,w]=cut[i-1],[t,m]=cut[i];
        quad(p(-w,v),p(w,v),p(m,t),p(-m,t),ink);
        for(const k of [-1,1]) {
          const at=(a,l)=>p(k*a*.77,l*.9+.04,.028);
          quad(at(.056*w,v),at(w,v),at(m,t),at(.056*m,t),i===2?pane:i%2===0?accent:roof,g);
          quad(p(k*w,v),p(k*m,t),p(k*m*1.12,t*1.03,.11),p(k*w*1.12,v*1.03,.11),gold);
        }
      }
      quad(p(-.76,.29,.045),p(.76,.29,.045),p(.76,.32,.045),p(-.76,.32,.045),pale);
      quad(p(-.38,.493,.05),p(0,.356,.05),p(.38,.493,.05),p(0,.645,.05),light,g);
    }
    function arch(x,z,w,y) {
      const r=w/2-.37,spring=y-r-.42;
      const p=(a,rad,l)=>F(x+cos(a)*rad,spring+sin(a)*rad,z+l);
      for(let i=0;i<8;i++){
        const a=PI*i/8,k=PI*(i+1)/8,o=r+.31;
        quad(p(a,r,-.32),p(k,r,-.32),p(k,o,-.32),p(a,o,-.32),i%2?white:cream);
        quad(p(a,o,-.32),p(k,o,-.32),F(x+cos(k)*o,y,z-.32),F(x+cos(a)*o,y,z-.32),cool);
        quad(p(a,r,-.32),p(k,r,-.32),p(k,r,.39),p(a,r,.39),steel);
      }
      for(const k of [-1,1]) {
        const u=x+k*(w/2-.198);
        box(u,z,.403,.72,.38,spring+.11,cream);
        box(u,z,.493,.89,spring-.16,spring+.08,white);
        box(u,z,.498,.85,.48,.946,cool);
      }
      box(x,z,.38,.88,y-.845,y+.037,gold);
      stats.arches++;
    }
    function cloister(start,end,z,depth,n,h) {
      const w=end-start,x=(start+end)*.5,center=z+depth*.5,pitch=w/n;
      box(x,center,w,depth,-21,-.23,rock,steel);
      box(x,center,w,depth,-.23,.56,cream,white);
      box(x,z+depth*.72,w,depth*.53,.56,h,cool);
      for(let j=0;j<n;j++){
        const u=start+(j+.5)*pitch;
        arch(u,z+.55,pitch,h);
        lancet(u,z+depth*.45,.82,pitch*.285,h-1.54);
      }
      box(x,center,w,depth,h,h+.26,white);
      box(x,center,w,depth-.23,h+.26,h+.36,antique);
      box(x,center,w,depth-.59,h+.36,h+.54,cream);
      // Copper roof, folded at its ridge and ribbed at each bay.
      const strip=(u,m,dir,t,dy)=>quad(F(u,h+.55+dy,center+dir*(depth*.5-.68)),
        F(u+m,h+.55+dy,center+dir*(depth*.5-.68)),F(u+m,h+1.47+dy,center),F(u,h+1.47+dy,center),t);
      for(let i=0;i<n;i++){
        const u=start+i*pitch;
        for(const k of [-1,1]){
          strip(u,pitch,k,k<0?patina:roof,0);
          strip(u,.142,k,gold,.042);
          for(let m=1;m<=4;m++)strip(u+pitch*m/5,.057,k,dark,.035);
        }
      }
      box(x,center,w,.26,h+1.37,h+1.55,gold,pale);
    }
    function steeple(x,z,y,s) {
      turn(x,z,y,s,[[0,1],[.29,1.076,white],[.493,.94,steel],[1.84,.914,[cream,white]],
        [1.97,.943,gold],[2.137,1.035,cream],[2.27,.946,cool],[3.78,.84,[cream,roof]],
        [3.92,1,gold],[4.08,.985,white],[4.34,.83,dark],[6.22,.264,[patina,roof]],
        [6.59,.173,gold],[7.26,0,pale]]);
      stats.spires++;
    }
    function rosette(z,y,r) {
      const at=(a,v,d)=>F(cos(a)*v*r,y+sin(a)*v*r,z-d);
      for(let i=0;i<24;i++){
        const a=tau*i/24,k=tau*(i+1)/24;
        for(const [ri,ro,c,d] of [[0,.219,pale,.04],[.219,.77,ink,.023],[.77,.885,gold,.035],[.885,1,cream,.084]]){
          quad(at(a,ri,d),at(k,ri,d),at(k,ro,d),at(a,ro,d),c);
        }
        if(i%2===0) {
          const m=k+tau/24;
          quad(at(k,.157,.065),at(a,.477,.065),at(k,.771,.065),at(m,.477,.065),i%4===0?pane:accent,g);
        }
      }
    }
    // Rounded drum over the central sanctuary, with the stairs behind the
    // collision boundary. Its flanking galleries turn down both bridge edges.
    turn(0,8.6,0,1,[[-24,7.67],[-2.1,7.67,rock],[.02,7.8,steel],[.53,7.66,white],
      [7.97,7.16,[cream,cool]],[8.21,7.63,white],[8.47,7.61,antique],[8.69,7.64,cream],[8.69,0,white]],16);
    box(0,6.65,16.53,10.53,-21,.57,steel);
    box(0,6.08,16.04,8.93,.57,8.14,cream);
    box(0,6.13,16.53,9.62,8.14,8.57,white);
    for(let j=0;j<4;j++)box(0,.265+j*.387,15.77-j*.22,.403,-.71,.15+j*.141,j%2?cream:cool,white);
    lancet(0,1.512,.61,1.369,3.31);
    rosette(1.555,5.803,2.05);
    for(const k of [-1,1]) {
      for(const w of [3.41,5.52]){
        lancet(k*w,1.582,.85,.788,6.04);
        box(k*(w-.997),1.204,.44,.888,.605,7.906,white);
        box(k*(w-.997),1.204,.628,.978,6.842,7.095,gold);
      }
      for(const d of [2.4,10.94]){
        const v=k*7.68;
        turn(v,d,0,1,[[.16,1.87],[.81,2.046,white],[5.72,1.687,[cream,cool]],
          [6.06,1.82,gold],[6.31,1.798,white],[6.31,0,cool]]);
        steeple(v,d,6.317,d>5?1.446:1.229);
      }
      cloister(k<0?-23.31:7.68,k<0?-7.68:23.31,.537,10.693,4,5.66);
      const v=k*24.45;
      turn(v,5.58,0,1,[[-24,5.07],[-1.8,5.07,rock],[.46,5.322,steel],[.74,5.34,white],
        [1.08,4.97,cool],[6.14,4.86,[cream,cool]],[6.52,5.04,white],[6.746,5.04,antique],
        [7.012,5.05,cream],[7.012,0,white]],12);
      dome(v,5.58,7.023,4.61);
      F=(u,h,d)=>P(k*(27.104+d),h,u);
      cloister(-11.844,4.938,.012,4.56,4,4.23);
      F=P;
      turn(k*29.41,-11.045,0,1,[[-20,2.455],[.31,2.455,rock],[.71,2.52,white],[.71,0,cool]]);
      steeple(k*29.41,-11.045,.72,1.889);
    }
    dome(0,8.61,8.72,6.963,true);
    for(const [batch,mat,label] of [[b,stone,'圣殿'],[g,glass,'光轮与彩釉']]){
      const mesh=batch.mesh(root,mat,'天律长廊 / '+(blue?'青铜':'赤陶')+label);
      mesh.receiveShadow=mesh.castShadow=mat===stone;
      mesh.raycast=()=>{};mesh.userData.providesConcealment=false;
      stats.triangles+=batch.p.length/9;stats.drawCalls++;
    }
    stats.chapels++;
  }
  root.userData.duelChapels220=stats;
  return stats;
}

