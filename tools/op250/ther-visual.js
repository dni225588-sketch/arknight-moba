// OP250-09. Native atlas, pose and accents all use the same visible-unit map.
const blade250=(()=>{
 const live=[],poses=new Map(),hits=new Map(),headings=new Map();
 let events={},draws={};
 const note=(list,k)=>list[k]=(list[k]||0)+1;
 function reset(){live.length=0;poses.clear();hits.clear();headings.clear();events={};draws={};}
 function sync(){
  if(S.snapshot.winner){reset();return;}
  for(const [id,e] of S.effects)if(e.owner250!=null&&!unit(e.owner250))disposeEffect(id);
  for(const set of [poses,S.casts,S.attacks,S.rawPose])for(const id of set.keys())if(!unit(id))set.delete(id);
  for(const [id,a] of headings)if(!unit(id)||a.until<=now())headings.delete(id);
  for(const [id,t] of hits)if(now()>t)hits.delete(id);
  for(let i=live.length-1;i>=0;i--)if(!unit(live[i].from))live.splice(i,1);
 }
 function side(u,fallback){
  const a=u?.theresisAim250||headings.get(u?.id);
  if(!a||a.until<now())return fallback;
  const right=cameraBasis().right,x=a.x*right.x+a.z*right.z;
  return Math.abs(x)<.001?u.face||fallback:(x<0?-1:1);
 }
 function pose(sk,u){
  // brushDraw10 restores the prior alpha after drawing. Do not overwrite it
  // with the tint's opaque alpha. A revealed actor is distinct from a hidden one.
  const brush=u.theresisBrush250,tint=isShade(u)?THERESIS_CLIENT_ASSETS.shade.material.color:[1,1,1,1];
  const alpha=brush?.inside?(brush.hidden?.46:.82):sk.color.a;
  sk.color.set(tint[0],tint[1],tint[2],tint[3]*alpha);
  // poseSkeleton159F solves at positive scale and reflects every solved bone.
  // A negative scale here would cancel that transform on left-facing casts.
  const dir=side(u,sk.mirror159F?-1:1);
  if(sk.mirror159F!==(dir<0)){sk.mirror159F=dir<0;sk.updateWorldTransform();}
  poses.set(u.id,{id:u.id,shade:isShade(u),alpha:sk.color.a,face:dir,inside:!!brush?.inside,hidden:!!brush?.hidden,at:now()});
 }
 function event(e){
  const u=unit(e.from),q=e.type==='theresisQ',spell=q||e.type==='theresisE',basic=e.type==='attack',contact=e.type==='hit'&&e.slot==null&&e.n>0&&e.attackLaunched188;
  if(!spell&&!basic&&!contact)return true;
  if(!u||S.snapshot.winner)return false;
  if(u.hero!=='theresis'&&!isShade(u))return true;
  blade250.source=u.id;
  const shade=isShade(u),origin=point(e.fromPoint)||u,target=unit(e.to??e.target);
  function push(kind,life,data={}){
   const at=e.time??now();if(now()>at+life)return;
   live.push({kind,at,life,from:u.id,x:origin.x,z:origin.z,shade,...data});
   if(live.length>96)live.shift();note(events,kind);
  }
  if(basic||contact){
   const dest=point(target)||point(e)||point(e.toPoint);
   if(!dest)return true;
   if(basic){
    const dx=dest.x-u.x,dz=dest.z-u.z,d=Math.hypot(dx,dz)||1;
    headings.set(u.id,{x:dx/d,z:dz/d,until:(e.time??now())+.36});
    push('attack',.38,{dx:dx/d,dz:dz/d,d:Math.min(10,d)});
   }else{
    const id=u.id+':'+(e.attack188Id??e.id)+':'+e.to;
    if(!hits.has(id)){hits.set(id,now()+1.4);push('impact',.33,{x:dest.x,z:dest.z});}
   }
  }
  if(q){
   const end=point(e.toPoint)||point(e.point),aim=e.theresisAim250||u.theresisAim250;
   const x=aim?.x??(end?end.x-origin.x:0),z=aim?.z??(end?end.z-origin.z:0),d=Math.hypot(x,z);
   if(e.phase==='cast'||e.phase==='launch'){
    if(aim)headings.set(u.id,aim);
    if(d>.001){
     const data={dx:x/d,dz:z/d,range:e.range||22,speed:e.speed||36,cast:e.castId};
     if(e.phase==='cast')push('cast',.46,data);
     else push('wave',data.range/data.speed+.08,data);
    }
   }else if(e.phase==='hit'){
    const dest=point(e)||point(target);if(dest)push('qHit',.43,{x:dest.x,z:dest.z});
   }else if(e.phase==='end'){
    for(const row of live)if(row.kind==='wave'&&row.from===u.id&&row.cast===e.castId)row.life=Math.min(row.life,e.time-row.at+.065);
   }
  }
  return true;
 }
 function paint(){
  if(!live.length||!LAN.active)return;
  const c=uctx;
  c.save();
  try{
   c.lineCap='round';c.lineJoin='round';
   for(let i=live.length-1;i>=0;i--){
    const row=live[i],{kind,shade,dx,dz,x,z}=row,age=now()-row.at,t=age/row.life;
    if(t>=1||!unit(row.from)){live.splice(i,1);continue;}
    if(t<0)continue;
    const attack=kind==='attack',cast=kind==='cast',wave=kind==='wave',travel=wave?Math.min(row.range,age*row.speed):0;
    const h=attack?2.75:cast?.35:wave?1.35:2.25;
    const start=worldToScreen(x,h,z),end=dx!=null?worldToScreen(x+dx,h,z+dz):start;
    const ax=end.x-start.x,ay=end.y-start.y,s=Math.max(1,Math.hypot(ax,ay)),size=Math.max(2,Math.min(30,pxPerWorld(x,z)));
    const ink=shade?'#241637':'#370a19',edge=shade?'#d087ff':'#ff254e',core=shade?'#ffecff':'#fff3cf';
    const alpha=(shade?.66:1)*Math.min(1,(1-t)*(attack?2.4:wave?6:3));
    c.save();
    c.translate(start.x+ax*travel,start.y+ay*travel);c.rotate(Math.atan2(ay,ax));
    function stroke(color,width,a=1){c.strokeStyle=color;c.lineWidth=Math.max(.7,width);c.globalAlpha=alpha*a;c.stroke();}
    function fill(color,a=1){c.fillStyle=color;c.globalAlpha=alpha*a;c.fill();}
    function line(x,y,xx,yy){c.beginPath();c.moveTo(x,y);c.lineTo(xx,yy);}
    if(attack){
     // A tapered sword arc covers the actual melee reach, with an offset
     // return edge. Damage sparks below are triggered only by real contact.
     const r=Math.max(size*2.7,s*row.d),b=size*3.7;
     c.rotate(-.32+.48*t);
     c.beginPath();c.moveTo(-size*.28,-b);
     c.bezierCurveTo(r*.75,-b*.86,r*1.4,b*.12,r*.68,b*.92);
     c.bezierCurveTo(r*1.05,b*.16,r*.46,-b*.6,-size*.28,-b);
     fill(ink,.92);stroke(ink,.34*size);
     c.beginPath();c.moveTo(-size*.28,-b);c.bezierCurveTo(r*.75,-b*.86,r*1.4,b*.12,r*.68,b*.92);
     stroke(edge,size*.45);stroke(core,size*.15);
     c.beginPath();c.moveTo(0,-b*.77);c.bezierCurveTo(r*.52,-b*.63,r*1.05,0,r*.68,b*.62);stroke(edge,size*.12,.85);
    }else if(cast){
     const r=s*row.range,w=size*1.6;
     const g=c.createLinearGradient(0,0,r,0);
     g.addColorStop(0,'#fd133628');g.addColorStop(.68,'#d607433e');g.addColorStop(1,'#ffce9c12');
     c.beginPath();c.rect(s,-w,r-s,2*w);fill(g,shade?.33:.95);
     for(const sign of [-1,1]){
      line(s*2,w*sign,r-s,w*sign);stroke(ink,.19*size,.66);stroke(edge,.09*size,.94);
      for(let j=0;j<3;j++){const p=r*(.28+j*.26+.12*t);line(p-s,sign*w*.63,p,0);stroke(core,.14*size,.9);}
     }
    }else if(wave){
     const r=Math.max(1,Math.min(6,travel+1))*s,b=size*(shade?1.7:2.25);
     const g=c.createLinearGradient(-r,0,s,0);
     g.addColorStop(0,'#51082800');g.addColorStop(.76,edge);g.addColorStop(1,core);
     c.beginPath();c.moveTo(-r,-b*.74);c.lineTo(s*.75,0);c.lineTo(-r,b*.74);c.lineTo(-r*.45,0);c.closePath();fill(g,.67);
     c.beginPath();c.moveTo(-s*1.22,-b);c.quadraticCurveTo(s*.28,-b*.64,s*.6,0);c.quadraticCurveTo(s*.28,b*.64,-s*1.22,b);
     stroke(ink,.62*size);stroke(edge,.44*size);stroke(core,.17*size);
     for(const sign of [-1,1]){line(-r,sign*b*.68,-s*.4,sign*b*.6);stroke(edge,.12*size,.84);}
    }else{
     const len=size*(kind==='qHit'?3.3:2.45),k=Math.sqrt(t);
     for(let j=0;j<8;j++){
      c.rotate(Math.PI/4);const d=len*(j%2?.59:1);
      line(d*k*.78,0,d*(.45+k*.7),0);stroke(ink,size*.36,.7);stroke(edge,size*.23);stroke(core,size*.1);
     }
     c.beginPath();c.arc(0,0,Math.max(.4,size*(1-k)*1.23),0,Math.PI*2);fill(core,.94);
    }
    c.restore();note(draws,shade?'shade-'+kind:kind);
   }
  }finally{c.restore();}
 }
 const status=()=>({active:live.length,events:{...events},draws:{...draws},poses:[...poses.values()].map(p=>({...p}))});
 window.__THERESIS250=Object.freeze({paint,status});
 return{source:null,event,reset,pose,sync,side};
})();
