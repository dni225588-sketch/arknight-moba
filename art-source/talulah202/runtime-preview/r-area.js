'use strict';
// Match the input adapter's clamped aim point before constructing the rectangle.
function talulahRAim202(origin,point,bounds){
 const hx=bounds?.halfX??bounds?.half,hz=bounds?.halfZ??bounds?.half;
 if(![origin?.x,origin?.z,point?.x,point?.z,hx,hz].every(Number.isFinite)||hx<=0||hz<=0)return null;
 return{x:Math.max(-hx,Math.min(hx,point.x))-origin.x,z:Math.max(-hz,Math.min(hz,point.z))-origin.z};
}
// The input preview uses the same finite forward rectangle as authoritative R.
// Clip its corners to the map so a wide telegraph never paints outside play.
function talulahRArea202(origin, direction, width, length, bounds){
 const hx=bounds?.halfX??bounds?.half,hz=bounds?.halfZ??bounds?.half;
 if(![origin?.x,origin?.z,direction?.x,direction?.z,width,length,hx,hz].every(Number.isFinite)||width<=0||length<=0||hx<=0||hz<=0||Math.abs(origin.x)>hx||Math.abs(origin.z)>hz)return null;
 const magnitude=Math.hypot(direction.x,direction.z);if(magnitude<=1e-7)return null;
 const dx=direction.x/magnitude,dz=direction.z/magnitude,depth=length,half=width/2;
 let polygon=[[0,-half],[depth,-half],[depth,half],[0,half]].map(([a,b])=>({x:origin.x+dx*a-dz*b,z:origin.z+dz*a+dx*b}));
 for(const [axis,edge,minimum]of [['x',-hx,true],['x',hx,false],['z',-hz,true],['z',hz,false]]){
  const inside=p=>minimum?p[axis]>=edge:p[axis]<=edge,result=[];
  for(let i=0;i<polygon.length;i++){
   const a=polygon[i],b=polygon[(i+1)%polygon.length],ia=inside(a),ib=inside(b);
   if(ia)result.push(a);
   if(ia!==ib){const t=(edge-a[axis])/(b[axis]-a[axis]),p={x:a.x+(b.x-a.x)*t,z:a.z+(b.z-a.z)*t};p[axis]=edge;result.push(p);}
  }polygon=result;
 }
 return{origin:{x:origin.x,z:origin.z},dir:{x:dx,z:dz},width,length:depth,polygon};
}
if(typeof module!=='undefined'&&module.exports)module.exports={talulahRArea202,talulahRAim202};
